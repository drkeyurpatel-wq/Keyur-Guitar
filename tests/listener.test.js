// The real listener (js/audio/listener.js + mic.js + context.js) against a fake Web Audio and a fake
// microphone that plays a Float32Array: lifecycle, the events it emits, and what it says about a recording.
import test from 'node:test';
import assert from 'node:assert/strict';

import { midiToFreq } from '../js/core/music.js';
import { pluckedString, mixChord, mixInto, noise } from './helpers/signal.js';

const SR = 48000;
const world = { t: 0, signal: new Float32Array(1), timers: [], tracks: [], pendingMic: null, micDelay: false };

class FakeAudioContext {
  constructor() {
    this.sampleRate = SR;
    this.state = 'running';
    this.baseLatency = 0;
    this.outputLatency = 0;
  }
  get currentTime() {
    return world.t;
  }
  resume() {
    return Promise.resolve();
  }
  createMediaStreamSource() {
    return { connect() {}, disconnect() {} };
  }
  createAnalyser() {
    return {
      fftSize: 0,
      smoothingTimeConstant: 0,
      getFloatTimeDomainData(out) {
        const end = Math.round(world.t * SR);
        for (let i = 0; i < out.length; i++) {
          const idx = end - out.length + i;
          out[i] = idx >= 0 && idx < world.signal.length ? world.signal[idx] : 0;
        }
      },
    };
  }
}
globalThis.AudioContext = FakeAudioContext;

function makeStream() {
  const track = { readyState: 'live', stop() { this.readyState = 'ended'; }, getSettings: () => ({}), addEventListener() {} };
  world.tracks.push(track);
  return { getTracks: () => [track], getAudioTracks: () => [track] };
}
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: {
    mediaDevices: {
      // With micDelay the permission prompt "stays open" until the test calls world.pendingMic().
      getUserMedia: () =>
        world.micDelay
          ? new Promise((resolve) => {
              world.pendingMic = () => resolve(makeStream());
            })
          : Promise.resolve(makeStream()),
    },
  },
});
// The listener polls with setInterval: the test runs those polls by hand, in step with the fake clock.
const realSetInterval = globalThis.setInterval;
const realClearInterval = globalThis.clearInterval;
globalThis.setInterval = (fn) => {
  const handle = { fn };
  world.timers.push(handle);
  return handle;
};
globalThis.clearInterval = (handle) => {
  const i = world.timers.indexOf(handle);
  if (i >= 0) world.timers.splice(i, 1);
};
test.after(() => {
  globalThis.setInterval = realSetInterval;
  globalThis.clearInterval = realClearInterval;
});

const { createListener } = await import('../js/audio/listener.js');

const settle = () => new Promise((resolve) => setImmediate(resolve));
/** Advance the fake clock to `until`, polling every 20 ms as the browser would. */
function play(until, each = null) {
  while (world.t < until - 1e-9) {
    world.t = Math.round((world.t + 0.02) * 1000) / 1000;
    for (const timer of [...world.timers]) timer.fn();
    if (each) each(world.t);
  }
}
function newRecording(seconds, room = 0.0005) {
  world.t = 0;
  world.signal = noise(seconds, SR, room, 3);
  return world.signal;
}

test('listener: stop() while the microphone is still starting cancels the start (the mic does not stay on)', async () => {
  world.micDelay = true;
  const listener = createListener();
  const starting = listener.start(); // the permission prompt is showing…
  await settle();
  assert.equal(listener.running, false);
  listener.stop(); // …the learner leaves the page
  world.pendingMic(); // …and only then answers the prompt
  await starting;
  await settle();
  assert.equal(listener.running, false, 'the cancelled start did not go live');
  assert.equal(world.timers.length, 0, 'no analysis loop is running');
  assert.deepEqual(world.tracks.map((t) => t.readyState), ['ended'], 'the microphone was released');

  // The same listener can be started again afterwards, and a normal stop releases it too.
  const again = listener.start();
  await settle();
  world.pendingMic();
  await again;
  assert.equal(listener.running, true);
  assert.equal(world.tracks[1].readyState, 'live');
  listener.stop();
  assert.equal(listener.running, false);
  assert.equal(world.tracks[1].readyState, 'ended');
  assert.equal(world.timers.length, 0);

  // stop() then start() again before the first prompt was answered: one live microphone, not two.
  const first = listener.start();
  await settle();
  const answerFirst = world.pendingMic;
  listener.stop();
  const second = listener.start();
  await settle();
  answerFirst();
  await first;
  await settle();
  if (world.pendingMic !== answerFirst) world.pendingMic();
  await second;
  assert.equal(listener.running, true);
  assert.equal(world.tracks.filter((t) => t.readyState === 'live').length, 1);
  listener.stop();
  assert.equal(world.tracks.filter((t) => t.readyState === 'live').length, 0);
  world.micDelay = false;
});

test('listener: a slow strum is one onset followed by "strum-more" once it is told chords are being played', async () => {
  const signal = newRecording(4);
  // Two G chords dragged across the strings at 70 ms per string (350 ms each), at 1.0 s and 2.5 s.
  for (const at of [1.0, 2.5]) mixInto(signal, mixChord('G', { sampleRate: SR, seconds: 1.4, spreadMs: 70 }), Math.round(at * SR));
  const listener = createListener();
  await listener.start();
  const onsets = [];
  const more = [];
  listener.on('onset', (o) => onsets.push(o.time));
  listener.on('strum-more', (m) => more.push(m.time));
  listener.configure({ strumGapMs: 110, strumMaxMs: 500 });
  play(3.8);
  assert.equal(onsets.length, 2, `onsets at ${onsets.map((t) => t.toFixed(2))}`);
  assert.ok(Math.abs(onsets[0] - 1.0) < 0.04 && Math.abs(onsets[1] - 2.5) < 0.04);
  assert.ok(more.filter((t) => t > 1 && t < 1.45).length >= 3, 'the later strings were reported as part of the same strum');
  assert.ok(Math.max(...more.filter((t) => t < 2)) > 1.3, 'right up to the last string');

  // The chord is judged from what rang after the last string — a G, with its sevenths as rivals.
  const verdict = listener.analyzeChord('G', { candidates: ['G', 'C', 'D', 'Em'] });
  assert.equal(verdict.heard, true);
  assert.equal(verdict.matched, true);
  assert.equal(verdict.best.name, 'G');
  assert.equal(listener.analyzeChord('Em', { candidates: ['G', 'C', 'D', 'Em'] }).matched, false);
  assert.ok(listener.roomNoise() > 0 && listener.roomNoise() < 0.003, `room noise ${listener.roomNoise()}`);
  listener.stop();
  assert.equal(listener.roomNoise(), null);

  // Without that hint (a melody), the same strum is several attacks: strings 70 ms apart could be notes.
  newRecording(2.2).set(mixChord('G', { sampleRate: SR, seconds: 1.2, spreadMs: 70 }), Math.round(1.0 * SR));
  const plain = createListener();
  await plain.start();
  const split = [];
  plain.on('onset', (o) => split.push(o.time));
  play(2);
  assert.ok(split.length >= 3, `default gap: ${split.length} onsets`);
  plain.stop();
});

test('listener.attackRise: a new note under a louder ringing string is found by the jump of its own partials', async () => {
  const G3 = 55;
  const G4 = 67;
  const freqs = [midiToFreq(G4), 2 * midiToFreq(G4), midiToFreq(G4) / 2, midiToFreq(G4) / 3];

  // An open G string rings; 0.8 s later the G an octave above is plucked half as hard.
  let signal = newRecording(3);
  mixInto(signal, pluckedString(G3, 2.5, SR, { gain: 0.4 }), Math.round(0.5 * SR));
  mixInto(signal, pluckedString(G4, 1.5, SR, { gain: 0.2 }), Math.round(1.3 * SR));
  const listener = createListener();
  await listener.start();
  const onsets = [];
  const pitches = [];
  listener.on('onset', (o) => onsets.push(o.time));
  listener.on('pitch', (p) => pitches.push(p));
  play(1.3 + 0.12);
  assert.equal(onsets.length, 2);
  const octave = listener.attackRise(freqs, onsets[1]);
  assert.ok(octave[0] >= 3.5, `the G4 fundamental jumped: ${octave[0].toFixed(1)} dB`);
  assert.ok(octave[2] < 3 && octave[3] < 3, `nothing below it did: ${octave[2].toFixed(1)}, ${octave[3].toFixed(1)} dB`);
  // …although the pitch detector, at that moment, still reports the old open string.
  assert.equal(pitches[pitches.length - 1].nearestMidi, G3);
  assert.equal(listener.attackRise(freqs, world.t - 0.02), null, 'too soon after an attack there is nothing to compare yet');
  assert.equal(listener.attackRise(freqs, world.t - 30), null, 'nor for sound that has long gone');
  listener.stop();
  assert.equal(listener.attackRise(freqs, onsets[1]), null);

  // The open G string plucked again instead (the wrong octave): its own fundamental jumps too.
  signal = newRecording(3);
  mixInto(signal, pluckedString(G3, 2.5, SR, { gain: 0.3 }), Math.round(0.5 * SR));
  for (let i = Math.round(1.3 * SR); i < signal.length; i++) signal[i] *= 0.3;
  mixInto(signal, pluckedString(G3, 1.5, SR, { gain: 0.4 }), Math.round(1.3 * SR));
  const second = createListener();
  await second.start();
  const again = [];
  second.on('onset', (o) => again.push(o.time));
  play(1.3 + 0.12);
  const same = second.attackRise(freqs, again[again.length - 1]);
  assert.ok(same[2] >= 3, `the octave below jumped as well: ${same[2].toFixed(1)} dB — a lower note, not G4`);
  second.stop();
});

test('listener: options — the tuner hears a slack low E; a correct G7 is accepted, plain G is not G7', async () => {
  // 61.7 Hz: the low E string five semitones flat.
  let signal = newRecording(2);
  mixInto(signal, pluckedString(69 + 12 * Math.log2(61.7 / 440), 1.4, SR, { gain: 0.3 }), Math.round(0.3 * SR));
  const tuner = createListener({ minFreq: 50 });
  await tuner.start();
  const heard = [];
  tuner.on('pitch', (p) => heard.push(p.freq));
  play(1.2);
  assert.ok(heard.length > 10 && heard.every((f) => Math.abs(f - 61.7) < 1), `tuner heard ${heard.length} readings`);
  tuner.stop();
  newRecording(2).set(signal);
  const player = createListener();
  await player.start();
  const none = [];
  player.on('pitch', (p) => none.push(p.freq));
  play(1.2);
  assert.equal(none.length, 0, 'the playing floor stays at 70 Hz');
  player.stop();

  for (const [played, expected, want] of [['G7', 'G7', true], ['G', 'G7', false], ['E7', 'E', false], ['E', 'E', true]]) {
    signal = newRecording(2);
    mixInto(signal, mixChord(played, { sampleRate: SR, seconds: 1.2, spreadMs: 14 }), Math.round(0.6 * SR));
    const listener = createListener();
    await listener.start();
    play(0.6 + 0.07 + 0.2);
    // candidates as a song would pass them: its own chords and the common ones (sevenths are added as rivals)
    const verdict = listener.analyzeChord(expected, { candidates: ['G', 'C', 'D', 'Em', 'Am', 'E', 'A', 'Dm', expected] });
    assert.equal(verdict.matched, want, `${played} played, ${expected} expected: best ${verdict.best.name}, score ${verdict.score.toFixed(2)}`);
    if (!want) assert.equal(verdict.best.name, played);
    listener.stop();
  }
});
