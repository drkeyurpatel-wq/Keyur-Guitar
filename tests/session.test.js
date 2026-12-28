// The session against a fake listener, a fake synth and a fake clock: no audio, no timers.
import test from 'node:test';
import assert from 'node:assert/strict';

import { expandChart } from '../js/core/chart.js';
import { createSession } from '../js/game/session.js';

const START_LEAD = 0.15; // session.js: time between start() and the first count-in beat

const melody = {
  id: 's-melody',
  title: 'Session melody',
  bpm: 120,
  kind: 'notes',
  notes: [[1, 0, 1], [1, 0, 1], [1, 1, 1], [1, 3, 1], [2, 0, 1], [2, 1, 1], [2, 3, 1], [3, 0, 1]],
};

const strums = {
  id: 's-strums',
  title: 'Session strums',
  bpm: 120,
  kind: 'chords',
  bars: ['G', 'C', 'G', 'D'],
  pattern: 'DDDD',
};

const eighths = {
  id: 's-eighths',
  title: 'Session eighths',
  bpm: 100,
  kind: 'chords',
  bars: ['Em', 'Am'],
  pattern: 'D-DUxUDU',
};

function makeWorld() {
  const clock = { t: 0 };
  const handlers = new Map();
  const listener = {
    ringing: null, // the chord that is sounding, as analyzeChord will report it
    analyses: 0,
    on(evt, fn) {
      if (!handlers.has(evt)) handlers.set(evt, new Set());
      handlers.get(evt).add(fn);
      return () => handlers.get(evt).delete(fn);
    },
    emit(evt, payload) {
      for (const fn of [...(handlers.get(evt) || [])]) fn(payload);
    },
    subscribers(evt) {
      return (handlers.get(evt) || new Set()).size;
    },
    now: () => clock.t,
    analyzeChord(expected) {
      listener.analyses++;
      if (listener.verdict) return listener.verdict(expected);
      const strings = [{ string: 2, present: listener.quiet !== 2, level: 0.5, confident: true }];
      if (!listener.ringing) return { score: 0, matched: false, best: { name: null, score: 0 }, strings: [], rms: 0, heard: false, reason: 'too-quiet' };
      if (listener.ringing === expected) return { score: 0.86, matched: true, best: { name: expected, score: 0.86 }, strings, rms: 0.1, heard: true, reason: null };
      return { score: 0.3, matched: false, best: { name: listener.ringing, score: 0.8 }, strings, rms: 0.1, heard: true, reason: null };
    },
  };
  const synth = {
    clicks: [],
    strums: [],
    notes: [],
    stopped: 0,
    click(when, accent) {
      synth.clicks.push({ when, accent, at: clock.t });
    },
    strum(chord, dir, when, opts) {
      synth.strums.push({ chord, dir, when, opts, at: clock.t });
    },
    note(string, fret, when, dur) {
      synth.notes.push({ string, fret, when, dur, at: clock.t });
    },
    stopAll() {
      synth.stopped++;
    },
    preload() {},
  };
  return { clock, listener, synth };
}

function makeSession(world, chart, options = {}) {
  const session = createSession({
    chart,
    listener: world.listener,
    synth: world.synth,
    clock: () => world.clock.t,
    autoTick: false,
    ...options,
  });
  const log = { judges: [], heard: [], countins: [], notices: [], waits: [], stuck: [], states: [], end: null };
  session.on('judge', (j) => log.judges.push(j));
  session.on('heard', (h) => log.heard.push(h));
  session.on('countin', (c) => log.countins.push(c.n));
  session.on('notice', (n) => log.notices.push(n.kind));
  session.on('wait', (w) => log.waits.push(w.i));
  session.on('stuck', (s) => log.stuck.push(s.i));
  session.on('state', (s) => log.states.push(s.state));
  session.on('end', (summary) => {
    log.end = summary;
  });
  return { session, log };
}

/** Advance the fake clock in 10 ms steps, delivering scripted listener events when their time comes. */
function run(world, session, script = [], { until = 60, stopWhen = null } = {}) {
  const queue = [...script].sort((a, b) => a.at - b.at);
  let q = 0;
  while (world.clock.t < until && session.state !== 'ended' && session.state !== 'stopped') {
    world.clock.t = Math.round((world.clock.t + 0.01) * 1000) / 1000;
    while (q < queue.length && queue[q].at <= world.clock.t + 1e-9) queue[q++].fn();
    session.update();
    if (stopWhen && stopWhen()) break;
  }
  return queue.length - q;
}

/** When event `e` should sound on the fake clock for a session started at clock 0. */
function timeOf(chart, e, speed = 1) {
  const c = expandChart(chart);
  const spb = 60 / (c.bpm * speed);
  return START_LEAD + (c.beatsPerBar + e.t) * spb;
}

/** Listener events for one plucked note: an onset, then pitch readings every 20 ms. */
function pluck(world, at, midi, { clarity = 0.95, onset = true, seconds = 0.3 } = {}) {
  const out = [];
  if (onset) out.push({ at: at + 0.02, fn: () => world.listener.emit('onset', { time: at, strength: 0.8 }) });
  for (let k = 0; at + 0.04 + k * 0.02 <= at + seconds; k++) {
    const time = at + 0.04 + k * 0.02;
    out.push({
      at: time,
      fn: () => world.listener.emit('pitch', { time, freq: 440, midi, nearestMidi: midi, cents: 0, clarity, rms: 0.1, stable: k > 0 }),
    });
  }
  return out;
}

/** Listener events for one strum: the chord starts ringing, then the onset is reported. */
function strum(world, at, chord) {
  return [
    {
      at: at + 0.02,
      fn: () => {
        world.listener.ringing = chord;
        world.listener.emit('onset', { time: at, strength: 0.9 });
      },
    },
  ];
}

function playNotes(world, chart, { offset = 0, shift = 0, speed = 1, clarity } = {}) {
  return expandChart(chart).events.flatMap((e) => pluck(world, timeOf(chart, e, speed) + offset, e.midi + shift, { clarity }));
}

function playStrums(world, chart, { offset = 0, chordFor = (e) => e.chord, speed = 1 } = {}) {
  return expandChart(chart).events.flatMap((e) => strum(world, timeOf(chart, e, speed) + offset, e.muted ? null : chordFor(e)));
}

const resultsOf = (log) => log.judges.map((j) => j.result);

// ------------------------------------------------------------------------------------------ tempo mode

test('tempo: perfect single-note play is all perfect, in order, with three stars', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo' });
  session.start();
  assert.equal(session.state, 'countin');
  run(world, session, playNotes(world, melody));
  assert.equal(session.state, 'ended');
  assert.deepEqual(resultsOf(log), new Array(8).fill('perfect'));
  assert.deepEqual(log.judges.map((j) => j.i), [0, 1, 2, 3, 4, 5, 6, 7]);
  for (const j of log.judges) assert.ok(Math.abs(j.delta) < 0.02, `delta ${j.delta}`);
  assert.equal(log.end.accuracy, 1);
  assert.equal(log.end.stars, 3);
  assert.equal(log.end.hits, 8);
  assert.equal(log.end.mode, 'tempo');
  assert.equal(log.judges[7].stats.streak, 8);
  assert.equal(log.judges[7].stats.score, 800);
  assert.deepEqual(log.countins, [1, 2, 3, 4, 0]);
  assert.equal(log.heard.length, 0);
  assert.equal(world.listener.subscribers('onset'), 0, 'listener handlers are removed at the end');
});

test('tempo: the count-in clicks, then the metronome clicks once per beat with bar accents', () => {
  const world = makeWorld();
  const { session } = makeSession(world, melody, { mode: 'tempo', metronome: true });
  session.start();
  run(world, session, []);
  assert.equal(world.synth.clicks.length, 4 + 8);
  assert.deepEqual(world.synth.clicks.map((c) => c.accent), [true, false, false, false, true, false, false, false, true, false, false, false]);
  for (let k = 1; k < world.synth.clicks.length; k++) {
    assert.ok(Math.abs(world.synth.clicks[k].when - world.synth.clicks[k - 1].when - 0.5) < 1e-6);
  }
  assert.ok(Math.abs(world.synth.clicks[0].when - START_LEAD) < 1e-6);
  for (const c of world.synth.clicks) assert.ok(c.when >= c.at - 1e-9, 'never scheduled in the past');

  const quiet = makeWorld();
  const s2 = makeSession(quiet, melody, { mode: 'tempo', metronome: false });
  s2.session.start();
  run(quiet, s2.session, []);
  assert.equal(quiet.synth.clicks.length, 4, 'count-in only');
});

test('tempo: consistently late play is judged late/good and reported as dragging', () => {
  for (const [offset, expected] of [[0.12, 'good'], [0.2, 'late']]) {
    const world = makeWorld();
    const { session, log } = makeSession(world, melody, { mode: 'tempo' });
    session.start();
    run(world, session, playNotes(world, melody, { offset }));
    assert.deepEqual(resultsOf(log), new Array(8).fill(expected), `offset ${offset}`);
    assert.equal(log.end.tendency, 'dragging');
    assert.ok(Math.abs(log.end.timingBias - offset) < 0.02);
    assert.ok(log.end.stars < 3);
    assert.match(log.end.tips.join(' '), /late/i);
  }
});

test('tempo: early play is reported as rushing; far too early or too late is a miss', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo' });
  session.start();
  run(world, session, playNotes(world, melody, { offset: -0.11 }));
  assert.deepEqual(resultsOf(log), new Array(8).fill('good'));
  assert.equal(log.end.tendency, 'rushing');

  // A different melody, so a late note cannot be mistaken for the next (identical) one.
  const scale = { ...melody, id: 's-scale', notes: [[3, 0, 1], [3, 2, 1], [2, 0, 1], [2, 1, 1], [2, 3, 1], [1, 0, 1], [1, 1, 1], [1, 3, 1]] };
  const w2 = makeWorld();
  const s2 = makeSession(w2, scale, { mode: 'tempo' });
  s2.session.start();
  run(w2, s2.session, playNotes(w2, scale, { offset: 0.32, seconds: 0.15 }));
  // 320 ms late is outside every window. (Each note also lands 180 ms before the next beat, where it is
  // the wrong pitch — so it is reported as a miss or as a wrong note, never as a hit.)
  assert.equal(s2.log.judges.length, 8);
  assert.equal(s2.log.judges[0].result, 'miss');
  for (const j of s2.log.judges) assert.ok(j.result === 'miss' || j.result === 'wrong', j.result);
  assert.equal(s2.log.end.hits, 0);
});

test('tempo: wrong notes are never hits — they are "wrong", with a hint that names both notes', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo' });
  session.start();
  run(world, session, playNotes(world, melody, { shift: 2 }));
  assert.equal(session.state, 'ended');
  const results = resultsOf(log);
  assert.equal(results.filter((r) => ['perfect', 'good', 'early', 'late'].includes(r)).length, 0);
  assert.ok(results.filter((r) => r === 'wrong').length >= 7, results.join(','));
  assert.equal(log.end.hits, 0);
  assert.equal(log.end.accuracy, 0);
  assert.equal(log.end.stars, 0);
  assert.ok(log.heard.length >= 7);
  assert.match(log.heard[0].text, /I heard F#, you want E/);
  assert.equal(log.heard[0].heardMidi, 66);
});

test('tempo: silence is all misses, with nothing scored', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo' });
  session.start();
  // each miss is announced shortly after its window closes, not saved up for the end
  const announcedAt = [];
  session.on('judge', () => announcedAt.push(world.clock.t));
  run(world, session, []);
  expandChart(melody).events.forEach((e, k) => {
    const lateness = announcedAt[k] - timeOf(melody, e);
    assert.ok(lateness > 0.25 && lateness < 0.5, `miss ${k} announced ${lateness}s after its beat`);
  });
  assert.equal(session.state, 'ended');
  assert.deepEqual(resultsOf(log), new Array(8).fill('miss'));
  assert.equal(log.end.score, 0);
  assert.equal(log.end.accuracy, 0);
  assert.match(log.end.tips.join(' '), /microphone/i);
});

test('tempo: an unclear pitch may be an octave out, a clear one may not', () => {
  const unclear = makeWorld();
  const a = makeSession(unclear, melody, { mode: 'tempo' });
  a.session.start();
  run(unclear, a.session, playNotes(unclear, melody, { shift: -12, clarity: 0.84 }));
  assert.deepEqual(resultsOf(a.log), new Array(8).fill('perfect'));

  const clear = makeWorld();
  const b = makeSession(clear, melody, { mode: 'tempo' });
  b.session.start();
  run(clear, b.session, playNotes(clear, melody, { shift: -12, clarity: 0.97 }));
  assert.equal(b.log.end.hits, 0);

  const noisy = makeWorld();
  const c = makeSession(noisy, melody, { mode: 'tempo' });
  c.session.start();
  run(noisy, c.session, playNotes(noisy, melody, { clarity: 0.5 }));
  assert.equal(c.log.end.hits, 0, 'readings below the clarity floor are ignored');
});

test('tempo: a held note does not score the next, identical note', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo' });
  session.start();
  // Only the first E is plucked; it rings (pitch readings continue) through the second E's beat.
  const first = expandChart(melody).events[0];
  run(world, session, pluck(world, timeOf(melody, first), first.midi, { seconds: 1.4 }));
  assert.equal(log.judges.find((j) => j.i === 0).result, 'perfect');
  assert.equal(log.judges.find((j) => j.i === 1).result, 'miss');
});

test('tempo: a soft note with no detectable attack is still found from its pitch', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo' });
  session.start();
  const events = expandChart(melody).events;
  const script = events.flatMap((e) => pluck(world, timeOf(melody, e), e.midi, { onset: e.i !== 3 }));
  run(world, session, script);
  const third = log.judges.find((j) => j.i === 3);
  assert.ok(['perfect', 'good'].includes(third.result), third.result);
  assert.equal(log.end.hits, 8);
});

test('tempo: strums in time with the right chord are perfect; the chord is analysed after it has rung', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'tempo' });
  session.start();
  run(world, session, playStrums(world, strums));
  assert.deepEqual(resultsOf(log), new Array(16).fill('perfect'));
  assert.equal(world.listener.analyses, 16);
  assert.equal(log.end.stars, 3);
  assert.deepEqual(log.end.weakChords, []);
});

test('tempo: the wrong chord in time is "wrong", names what it sounded like, and is not a hit', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'tempo' });
  world.listener.quiet = 2;
  session.start();
  run(world, session, playStrums(world, strums, { chordFor: (e) => (e.chord === 'C' ? 'Am' : e.chord) }));
  const byChord = (name) => log.judges.filter((j) => j.event.chord === name).map((j) => j.result);
  assert.deepEqual(byChord('C'), ['wrong', 'wrong', 'wrong', 'wrong']);
  assert.deepEqual(byChord('G'), new Array(8).fill('perfect'));
  const wrong = log.judges.find((j) => j.result === 'wrong');
  assert.equal(wrong.detail.heard, 'Am');
  assert.deepEqual(wrong.detail.quietStrings, [2]);
  assert.ok(Math.abs(wrong.delta) < 0.02);
  assert.equal(log.end.hits, 12);
  assert.deepEqual(log.end.weakChords, ['C']);
  assert.deepEqual(log.end.weakChanges[0], ['G', 'C']);
  assert.match(log.heard[0].text, /closer to Am than C/);
});

test('tempo: chord verdicts — forgiving when the wanted chord fits best, strict when another clearly wins', () => {
  const verdict = (score, bestName, bestScore) => (expected) => ({
    score,
    matched: false,
    best: { name: bestName === 'same' ? expected : bestName, score: bestScore },
    strings: [],
    rms: 0.1,
    heard: true,
    reason: null,
  });
  const cases = [
    [verdict(0.5, 'same', 0.5), 16, 'the wanted chord is the best fit, held down by the last chord still ringing'],
    [verdict(0.66, 'Am', 0.75), 16, 'a close relative edges it out by a little'],
    [verdict(0.66, 'Am', 0.95), 0, 'another chord fits clearly better'],
    [verdict(0.3, 'same', 0.3), 0, 'nothing fits: not a chord'],
  ];
  for (const [fn, hits, why] of cases) {
    const world = makeWorld();
    world.listener.verdict = fn;
    const { session, log } = makeSession(world, strums, { mode: 'tempo' });
    session.start();
    run(world, session, playStrums(world, strums));
    assert.equal(log.end.hits, hits, why);
  }
});

test('tempo: a stray sound just before a strum does not steal the strum or push it onto the next beat', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'tempo' });
  session.start();
  const events = expandChart(strums).events;
  const script = playStrums(world, strums);
  // a knock 170 ms before the 6th strum
  const at = timeOf(strums, events[5]) - 0.17;
  script.push({ at: at + 0.02, fn: () => world.listener.emit('onset', { time: at, strength: 0.3 }) });
  run(world, session, script);
  assert.deepEqual(resultsOf(log), new Array(16).fill('perfect'));
});

test('tempo: an attack with nothing ringing after it (a knock, a click) is not a strum', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'tempo' });
  session.start();
  run(world, session, playStrums(world, strums, { chordFor: () => null }));
  assert.deepEqual(resultsOf(log), new Array(16).fill('miss'));
  assert.equal(log.end.hits, 0);
});

test('tempo: eighth-note pattern with up-strums and a muted strum; muted strums need no chord', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, eighths, { mode: 'tempo' });
  session.start();
  const analysesBefore = world.listener.analyses;
  run(world, session, playStrums(world, eighths));
  const chart = expandChart(eighths);
  assert.equal(log.judges.length, chart.events.length);
  assert.deepEqual(resultsOf(log), new Array(chart.events.length).fill('perfect'));
  const mutedCount = chart.events.filter((e) => e.muted).length;
  assert.equal(mutedCount, 2);
  assert.equal(world.listener.analyses - analysesBefore, chart.events.length - mutedCount);
});

test('tempo: speed 50% stretches the clock; judging follows the slower beat', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo', speed: 0.5 });
  session.start();
  run(world, session, playNotes(world, melody, { speed: 0.5 }));
  assert.deepEqual(resultsOf(log), new Array(8).fill('perfect'));
  assert.ok(world.clock.t > START_LEAD + 12 * 1.0, `took ${world.clock.t}s`);
  assert.equal(log.end.speed, 0.5);
  assert.equal(log.end.stars, 2, 'the third star needs (nearly) full speed');
  assert.ok(Math.abs(world.synth.clicks[1].when - world.synth.clicks[0].when - 1) < 1e-6);
});

test('tempo: output latency shifts what "on the beat" means', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo', outputLatency: 0.1 });
  session.start();
  // The player hears each click 100 ms after it is scheduled and plays with what they hear.
  run(world, session, playNotes(world, melody, { offset: 0.1 }));
  assert.deepEqual(resultsOf(log), new Array(8).fill('perfect'));
  assert.ok(Math.abs(log.end.timingBias) < 0.02);
  assert.ok(Math.abs(world.synth.clicks[0].when - START_LEAD) < 1e-6, 'sound is still scheduled on the clock');
});

// ------------------------------------------------------------------------------------------ own sound

test('guide sound: never plays in a judged run unless the player is on headphones', () => {
  const speakers = makeWorld();
  const a = makeSession(speakers, strums, { mode: 'tempo', guide: true, headphones: false });
  a.session.start();
  assert.equal(a.session.audible.guide, false);
  run(speakers, a.session, playStrums(speakers, strums));
  assert.equal(speakers.synth.strums.length, 0);
  assert.equal(a.log.end.hits, 16);

  const phones = makeWorld();
  const b = makeSession(phones, strums, { mode: 'tempo', guide: true, headphones: true });
  b.session.start();
  assert.equal(b.session.audible.guide, true);
  run(phones, b.session, []);
  assert.equal(phones.synth.strums.length, 16);
  assert.equal(b.log.end.hits, 0, 'the guide playing does not score anything by itself');
});

test('bleed: when the mic hears the count-in clicks, metronome and guide are muted and nothing is scored', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'tempo', guide: true, headphones: true, metronome: true });
  session.start();
  // The microphone "hears" every click the synth schedules, 30 ms after it sounds.
  let seen = 0;
  const feedback = () => {
    while (seen < world.synth.clicks.length && world.synth.clicks[seen].when + 0.03 <= world.clock.t) {
      world.listener.emit('onset', { time: world.synth.clicks[seen].when + 0.01, strength: 0.4 });
      seen++;
    }
    return false;
  };
  run(world, session, [], { stopWhen: feedback });
  assert.deepEqual(log.notices, ['bleed']);
  assert.equal(world.synth.clicks.length, 4, 'only the count-in clicks were played');
  assert.equal(world.synth.strums.length, 0, 'the guide was muted too');
  assert.equal(session.audible.metronome, false);
  assert.equal(session.audible.bleed, true);
  assert.equal(log.end.hits, 0);
});

test('bleed: a player who taps or strums along with the count-in is not the speaker', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'tempo', guide: true, headphones: true, metronome: true });
  session.start();
  // A human: near every click, but 35 ms late, 20 ms early, 5 ms late, 50 ms late.
  const offsets = [0.035, -0.02, 0.005, 0.05];
  const script = offsets.map((d, k) => ({ at: START_LEAD + k * 0.5 + d + 0.02, fn: () => world.listener.emit('onset', { time: START_LEAD + k * 0.5 + d, strength: 0.6 }) }));
  run(world, session, script);
  assert.deepEqual(log.notices, []);
  assert.equal(session.audible.bleed, false);
  assert.equal(world.synth.clicks.length, 4 + 16, 'the metronome kept clicking');
  assert.equal(world.synth.strums.length, 16, 'and the guide kept playing (headphones)');
});

test('bleed: a late speaker (Bluetooth, 200 ms) is still recognised, and keepSound() undoes it', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'tempo', metronome: true });
  session.start();
  let seen = 0;
  let undone = false;
  const feedback = () => {
    while (seen < world.synth.clicks.length && world.synth.clicks[seen].when + 0.22 <= world.clock.t) {
      world.listener.emit('onset', { time: world.synth.clicks[seen].when + 0.2 + (seen % 2) * 0.004, strength: 0.4 });
      seen++;
    }
    if (!undone && session.beat >= 4) {
      undone = true;
      assert.equal(session.audible.metronome, false);
      session.keepSound();
      assert.equal(session.audible.metronome, true);
    }
    return false;
  };
  run(world, session, [], { stopWhen: feedback });
  assert.deepEqual(log.notices, ['bleed']);
  assert.ok(world.synth.clicks.length > 4 + 8, `the click came back: ${world.synth.clicks.length}`);
  assert.ok(world.synth.clicks.every((c) => c.when >= c.at - 0.031), 'nothing was scheduled in the past');
});

test('noise: a loud room is reported once, after the count-in', () => {
  const world = makeWorld();
  world.listener.roomNoise = () => 0.03;
  const { session, log } = makeSession(world, strums, { mode: 'tempo' });
  session.start();
  run(world, session, [], { until: 5 });
  assert.deepEqual(log.notices, ['noisy']);
  const quiet = makeWorld();
  quiet.listener.roomNoise = () => 0.004;
  const b = makeSession(quiet, strums, { mode: 'tempo' });
  b.session.start();
  run(quiet, b.session, [], { until: 5 });
  assert.deepEqual(b.log.notices, []);
});

test('bleed: a player who is silent during the count-in keeps the metronome', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'tempo', metronome: true });
  session.start();
  run(world, session, playStrums(world, strums));
  assert.deepEqual(log.notices, []);
  assert.equal(world.synth.clicks.length, 4 + 16);
});

// ------------------------------------------------------------------------------------------ listen mode

test('listen: the synth plays every event on the beat, nothing is judged', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'listen' });
  session.start();
  assert.equal(world.listener.subscribers('onset'), 0, 'the microphone is not used');
  run(world, session, playNotes(world, melody));
  assert.equal(session.state, 'ended');
  assert.equal(log.judges.length, 0);
  assert.deepEqual(log.end, { mode: 'listen', listened: true, speed: 1 });
  assert.equal(world.synth.notes.length, 8);
  const events = expandChart(melody).events;
  world.synth.notes.forEach((n, k) => {
    assert.equal(n.string, events[k].string);
    assert.equal(n.fret, events[k].fret);
    assert.ok(Math.abs(n.when - timeOf(melody, events[k])) < 1e-6);
    assert.ok(n.when >= n.at - 1e-9);
  });

  const w2 = makeWorld();
  const s2 = makeSession(w2, eighths, { mode: 'listen' });
  s2.session.start();
  run(w2, s2.session, []);
  const chart = expandChart(eighths);
  assert.equal(w2.synth.strums.length, chart.events.length);
  assert.deepEqual(w2.synth.strums.map((s) => s.dir), chart.events.map((e) => e.dir));
  assert.deepEqual(w2.synth.strums.map((s) => !!s.opts.muted), chart.events.map((e) => e.muted));
});

// ------------------------------------------------------------------------------------------ wait mode

test('wait: the clock stops at the first note and stays there until it is played', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'wait', guide: false });
  session.start();
  run(world, session, [], { until: 12 });
  assert.equal(session.state, 'waiting');
  assert.equal(session.waiting, true);
  assert.equal(session.beat, 0);
  assert.equal(session.target.i, 0);
  assert.deepEqual(log.waits, [0]);
  assert.deepEqual(log.stuck, [0], 'after a few seconds it offers help');
  assert.equal(log.judges.length, 0);
  assert.equal(world.synth.clicks.length, 4, 'no metronome while waiting');
  assert.equal(world.synth.notes.length, 0, 'guide off: no demonstration');

  // now play it: the clock moves on and stops at the next note
  const events = expandChart(melody).events;
  run(world, session, pluck(world, world.clock.t + 0.05, events[0].midi), { until: world.clock.t + 3 });
  assert.equal(log.judges.length, 1);
  assert.equal(log.judges[0].result, 'perfect', 'right at the first attempt is full credit, however long it took');
  assert.equal(log.judges[0].detail.attempts, 0);
  assert.ok(log.judges[0].detail.waited > 4, 'the wait is kept as detail');
  assert.equal(log.judges[0].delta, undefined);
  assert.equal(session.waiting, true);
  assert.equal(session.beat, 1);
  assert.equal(session.target.i, 1);
});

test('wait: a wrong note gives a hint and the clock keeps waiting; the right one moves on', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'wait', guide: false });
  session.start();
  run(world, session, [], { until: 3 });
  assert.equal(session.waiting, true);
  const events = expandChart(melody).events;
  const t0 = world.clock.t;
  run(world, session, pluck(world, t0 + 0.1, events[0].midi + 3), { until: t0 + 1 });
  assert.equal(log.judges.length, 0);
  assert.equal(session.beat, 0);
  assert.equal(log.heard.length, 1);
  assert.match(log.heard[0].text, /I heard G, you want E/);
  run(world, session, pluck(world, world.clock.t + 0.1, events[0].midi), { until: world.clock.t + 0.4 });
  assert.equal(log.judges.length, 1);
  assert.equal(log.judges[0].result, 'good', 'one wrong attempt first: reduced credit');
  assert.equal(log.judges[0].detail.attempts, 1);
  assert.equal(session.state, 'playing');
});

test('wait: played steadily in time the clock never stops and every step is perfect', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'wait', guide: false });
  session.start();
  run(world, session, playNotes(world, melody));
  assert.equal(session.state, 'ended');
  assert.deepEqual(resultsOf(log), new Array(8).fill('perfect'));
  assert.equal(log.end.mode, 'wait');
  assert.equal(log.end.accuracy, 1);
  assert.equal(log.end.stars, 2, 'wait mode is capped at two stars');
  assert.equal(log.end.tendency, null);
  assert.equal(log.heard.length, 0);
});

test('wait: a player at half the tempo still gets everything; nothing is ever missed', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'wait', guide: false });
  session.start();
  const events = expandChart(melody).events;
  const script = events.flatMap((e) => pluck(world, START_LEAD + 2 + e.t * 1.0, e.midi)); // 1 s per note instead of 0.5 s
  run(world, session, script);
  assert.equal(session.state, 'ended');
  assert.equal(log.judges.length, 8);
  assert.equal(log.end.counts.miss, 0);
  assert.equal(log.end.hits, 8);
  assert.ok(log.end.accuracy >= 0.85);
});

test('wait: strums — every strum is listened to, not only the first of each chord', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'wait', guide: false });
  session.start();
  run(world, session, playStrums(world, strums));
  assert.equal(session.state, 'ended');
  assert.equal(log.judges.length, 16);
  assert.equal(log.end.hits, 16);
  assert.equal(world.listener.analyses, 16, 'one chord check per strum');
  assert.equal(log.end.firstTime, 16);
  assert.deepEqual(log.end.checks, { chord: 16, timingOnly: 0 });
});

test('wait: after the chord was accepted, taps, a voice or another chord do not pass as more strums of it', () => {
  // The first strum of the bar is a real G; then the "player" only taps the table (an attack, nothing rings).
  const taps = makeWorld();
  const a = makeSession(taps, strums, { mode: 'wait', guide: false });
  a.session.start();
  const first = timeOf(strums, expandChart(strums).events[0]);
  const script = strum(taps, first, 'G');
  for (let k = 1; k <= 12; k++) script.push(...strum(taps, first + k * 0.5, null));
  run(taps, a.session, script, { until: first + 8 });
  assert.equal(a.log.judges.length, 1, 'only the real strum counted');
  assert.equal(a.session.waiting, true);
  assert.equal(a.session.target.i, 1);

  // Same, but the following strums are a different chord: held, with a hint, never accepted.
  const other = makeWorld();
  const b = makeSession(other, strums, { mode: 'wait', guide: false });
  b.session.start();
  const script2 = strum(other, first, 'G');
  for (let k = 1; k <= 6; k++) script2.push(...strum(other, first + k * 0.5, 'D'));
  run(other, b.session, script2, { until: first + 5 });
  assert.equal(b.log.judges.length, 1);
  assert.match(b.log.heard[0].text, /closer to D than G/);
  // A trusted strum may be thinner than a first strum (an up-strum catches fewer strings)…
  const thin = makeWorld();
  thin.listener.verdict = (expected) => ({ score: 0.44, matched: false, best: { name: 'Em', score: 0.55 }, strings: [], rms: 0.1, heard: true, reason: null });
  const c = makeSession(thin, strums, { mode: 'wait', guide: false });
  c.session.start();
  run(thin, c.session, playStrums(thin, strums), { until: first + 3 });
  assert.equal(c.log.judges.length, 0, '…but not on the first strum of a chord');
});

test('wait: a slow but correct player gets full marks ("take all the time you need")', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'wait', guide: false, passAccuracy: 0.7 });
  session.start();
  const events = expandChart(melody).events;
  const script = events.flatMap((e, k) => pluck(world, START_LEAD + 2 + 6 + k * 6, e.midi)); // six seconds to find each note
  run(world, session, script, { until: 120 });
  assert.equal(session.state, 'ended');
  assert.deepEqual(resultsOf(log), new Array(8).fill('perfect'));
  assert.equal(log.end.accuracy, 1);
  assert.equal(log.end.passed, true);
  assert.equal(log.end.firstTime, 8);
  assert.ok(log.judges.every((j) => j.detail.waited > 4));
});

test('slow strums: strings that arrive one by one are one strum, analysed after the last string', () => {
  for (const mode of ['tempo', 'wait']) {
    const world = makeWorld();
    const quarter = { ...strums, bpm: 60 };
    // Half a chord sounds like something else: the listener only reports the full chord once the last
    // string has arrived (0.3 s after the first).
    let complete = Infinity;
    world.listener.verdict = (expected) =>
      world.clock.t >= complete
        ? { score: 0.86, matched: true, best: { name: expected, score: 0.86 }, strings: [], rms: 0.1, heard: true, reason: null }
        : { score: 0.3, matched: false, best: { name: 'Em', score: 0.8 }, strings: [], rms: 0.1, heard: true, reason: null };
    const { session, log } = makeSession(world, quarter, { mode, guide: false });
    session.start();
    const script = [];
    for (const e of expandChart(quarter).events) {
      const at = timeOf(quarter, e);
      // six strings, 60 ms apart; the detector reports the 3rd and 5th as attacks of their own
      script.push({ at: at + 0.02, fn: () => { complete = at + 0.3; world.listener.emit('onset', { time: at, strength: 0.9 }); } });
      script.push({ at: at + 0.11, fn: () => world.listener.emit('onset', { time: at + 0.09, strength: 0.4 }) });
      script.push({ at: at + 0.2, fn: () => world.listener.emit('strum-more', { time: at + 0.18 }) });
      script.push({ at: at + 0.29, fn: () => world.listener.emit('onset', { time: at + 0.27, strength: 0.4 }) });
    }
    run(world, session, script);
    assert.equal(session.state, 'ended', mode);
    assert.deepEqual(resultsOf(log), new Array(16).fill('perfect'), `${mode}: timing from the first string, chord from the whole strum`);
    assert.equal(world.listener.analyses, 16, `${mode}: one analysis per strum`);
    assert.equal(log.heard.length, 0, `${mode}: no "that sounded like…" for a correct slow strum`);
  }
});

test('the listener is told how far apart the strings of one strum may be, from the chart', () => {
  const seen = [];
  const world = makeWorld();
  world.listener.configure = (o) => seen.push(o);
  const slow = makeSession(world, { ...strums, bpm: 60 }, { mode: 'tempo' });
  slow.session.start();
  assert.equal(seen[0].strumGapMs, 110);
  assert.equal(seen[0].strumMaxMs, 500);
  slow.session.stop();
  assert.deepEqual(seen[1], { strumGapMs: 45, strumMaxMs: 250 }, 'and it is put back afterwards');
  const fast = makeSession(world, { ...eighths, bpm: 140, pattern: 'DUDUDUDUDUDUDUDU' }, { mode: 'tempo' }); // 107 ms apart
  fast.session.start();
  assert.ok(seen[2].strumGapMs < 60 && seen[2].strumMaxMs <= 250, JSON.stringify(seen[2]));
  fast.session.stop();
  const tune = makeSession(world, melody, { mode: 'tempo' });
  tune.session.start();
  assert.equal(seen[4].strumGapMs, 45, 'melodies keep the short gap');
  tune.session.stop();
});

test('wait: the wrong chord holds the clock and explains; the right chord releases it', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, strums, { mode: 'wait', guide: false });
  session.start();
  run(world, session, [], { until: 3 });
  const t0 = world.clock.t;
  run(world, session, strum(world, t0 + 0.1, 'Em'), { until: t0 + 1 });
  assert.equal(log.judges.length, 0);
  assert.equal(session.waiting, true);
  assert.match(log.heard[0].text, /closer to Em than G/);
  run(world, session, strum(world, world.clock.t + 0.1, 'G'), { until: world.clock.t + 0.6 });
  assert.equal(log.judges.length, 1);
  assert.equal(log.judges[0].detail.attempts, 1);
  assert.equal(session.target.i, 1, 'moved on to the next strum');
});

test('wait: skip() counts the step as a miss and moves on; hear() demonstrates it', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'wait', guide: false });
  session.start();
  run(world, session, [], { until: 3 });
  session.hear();
  assert.equal(world.synth.notes.length, 1);
  assert.equal(world.synth.notes[0].string, 1);
  session.skip();
  assert.equal(log.judges[0].result, 'miss');
  assert.equal(log.judges[0].detail.skipped, true);
  run(world, session, [], { until: world.clock.t + 2 });
  assert.equal(session.target.i, 1);
  assert.equal(session.waiting, true);
});

test('wait + guide on speakers: the demonstration is played, and the session is deaf while it sounds', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'wait', guide: true, headphones: false });
  session.start();
  run(world, session, [], { stopWhen: () => world.synth.notes.length > 0 });
  assert.equal(session.waiting, true);
  const demoAt = world.clock.t;
  const events = expandChart(melody).events;
  // The microphone hears the demonstration itself: that must not count.
  run(world, session, pluck(world, demoAt + 0.03, events[0].midi, { seconds: 0.4 }), { until: demoAt + 0.6 });
  assert.equal(log.judges.length, 0, 'the app did not score its own sound');
  // After the demonstration has finished, the player plays it.
  run(world, session, pluck(world, demoAt + 1.2, events[0].midi), { until: demoAt + 1.6 });
  assert.equal(log.judges.length, 1);
  assert.ok(['perfect', 'good'].includes(log.judges[0].result), log.judges[0].result);

  // The tail of the demonstration, still echoing round the room after the deaf time: the same pitch with no
  // attack is the app's own sound. With a real attack it is the player.
  const w3 = makeWorld();
  const s3 = makeSession(w3, melody, { mode: 'wait', guide: true, headphones: false });
  s3.session.start();
  run(w3, s3.session, [], { stopWhen: () => w3.synth.notes.length > 0 });
  const at3 = w3.clock.t;
  run(w3, s3.session, pluck(w3, at3 + 1.3, events[0].midi, { onset: false, seconds: 0.5 }), { until: at3 + 1.9 });
  assert.equal(s3.log.judges.length, 0, 'an echo of the demonstration is not the player');
  run(w3, s3.session, pluck(w3, at3 + 2.0, events[0].midi), { until: at3 + 2.4 });
  assert.equal(s3.log.judges.length, 1);

  // On headphones the same early sound is the player's own and counts.
  const w2 = makeWorld();
  const s2 = makeSession(w2, melody, { mode: 'wait', guide: true, headphones: true });
  s2.session.start();
  run(w2, s2.session, [], { stopWhen: () => w2.synth.notes.length > 0 });
  const at2 = w2.clock.t;
  run(w2, s2.session, pluck(w2, at2 + 0.03, events[0].midi), { until: at2 + 0.5 });
  assert.equal(s2.log.judges.length, 1);
});

// ------------------------------------------------------------------------------------------ lifecycle

test('pause and resume: the beat holds while paused, a new count-in follows, the run completes', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo' });
  session.start();
  const events = expandChart(melody).events;
  const firstHalf = events.slice(0, 4).flatMap((e) => pluck(world, timeOf(melody, e), e.midi));
  run(world, session, firstHalf, { stopWhen: () => session.beat >= 4.2 });
  session.pause();
  assert.equal(session.state, 'paused');
  assert.equal(world.synth.stopped, 1);
  const held = session.beat;
  world.clock.t += 30;
  session.update();
  assert.equal(session.beat, held);
  assert.equal(log.judges.length, 4);

  const resumeAt = world.clock.t;
  session.resume();
  assert.equal(session.state, 'countin');
  assert.ok(session.beat < 0.01 && session.beat > -0.5, `rewound to the count-in before beat 4: ${session.beat}`);
  // beat 4 now sounds one bar after the resume
  const rest = events.slice(4).flatMap((e) => pluck(world, resumeAt + START_LEAD + (4 + e.t - 4) * 0.5, e.midi));
  run(world, session, rest);
  assert.equal(session.state, 'ended');
  assert.deepEqual(resultsOf(log), new Array(8).fill('perfect'));
  assert.deepEqual(log.countins, [1, 2, 3, 4, 0, 1, 2, 3, 4, 0]);
});

test('resume: the count-in goes back to the bar line, so "1" is the accented click', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo' });
  session.start();
  const events = expandChart(melody).events;
  run(world, session, events.slice(0, 6).flatMap((e) => pluck(world, timeOf(melody, e), e.midi)), { stopWhen: () => session.beat >= 5.3 });
  session.pause();
  const before = world.synth.clicks.length;
  const resumeAt = world.clock.t;
  session.resume();
  run(world, session, [], { until: resumeAt + 1.9 });
  const countIn = world.synth.clicks.slice(before, before + 4);
  assert.deepEqual(countIn.map((c) => c.accent), [true, false, false, false], 'a whole bar, accent on the first click');
  assert.ok(session.beat > 3 && session.beat < 4, `counting in to the bar line (beat 4), not to beat 5: ${session.beat}`);
  run(world, session, [], { until: resumeAt + START_LEAD + 2.05 });
  assert.ok(session.beat >= 4 && session.beat < 4.2, `the bar starts where the count-in ends: ${session.beat}`);
  // the two notes of that bar that were already played stay judged; the rest is still to come
  assert.equal(log.judges.length, 6);
});

test('stop: ends quietly with no result and removes its listeners', () => {
  const world = makeWorld();
  const { session, log } = makeSession(world, melody, { mode: 'tempo' });
  session.start();
  run(world, session, [], { until: 1 });
  assert.equal(world.listener.subscribers('onset'), 1);
  session.stop();
  assert.equal(session.state, 'stopped');
  assert.equal(log.end, null);
  assert.equal(world.listener.subscribers('onset'), 0);
  assert.equal(world.listener.subscribers('pitch'), 0);
  world.listener.emit('onset', { time: world.clock.t, strength: 1 });
  session.update();
  session.resume();
  session.start();
  assert.equal(session.state, 'stopped');
  assert.equal(log.judges.length, 0);
});

test('mixed charts: a bass note then strums (bass-strum) are each judged their own way', () => {
  const chart = {
    id: 's-bass-strum',
    title: 'Bass strum',
    bpm: 60,
    kind: 'events',
    events: [
      { t: 0, dur: 1, type: 'note', string: 6, fret: 0 },
      { t: 1, dur: 1, type: 'strum', chord: 'Em', dir: 'D' },
      { t: 2, dur: 1, type: 'note', string: 5, fret: 2 },
      { t: 3, dur: 1, type: 'strum', chord: 'Em', dir: 'D' },
    ],
  };
  const world = makeWorld();
  const { session, log } = makeSession(world, chart, { mode: 'tempo' });
  session.start();
  const script = expandChart(chart).events.flatMap((e) =>
    e.type === 'note' ? pluck(world, timeOf(chart, e), e.midi) : strum(world, timeOf(chart, e), e.chord)
  );
  run(world, session, script);
  assert.deepEqual(resultsOf(log), ['perfect', 'perfect', 'perfect', 'perfect']);
});

test('a session with no listener or synth still runs to the end (everything missed)', () => {
  const clock = { t: 0 };
  const session = createSession({ chart: melody, mode: 'tempo', clock: () => clock.t, autoTick: false });
  let summary = null;
  session.on('end', (s) => {
    summary = s;
  });
  session.start();
  while (session.state !== 'ended' && clock.t < 30) {
    clock.t += 0.01;
    session.update();
  }
  assert.equal(summary.counts.miss, 8);
});

// ------------------------------------------------------------------------------- notes over ringing strings

// An open G (string 3), then the G an octave above on string 1: the leap in "Happy Birthday".
const leap = { id: 's-leap', title: 'Leap', bpm: 75, kind: 'notes', notes: [[3, 0, 1], [1, 3, 2]] };

/** The second note is plucked, but the pitch detector keeps reporting the open string that still rings. */
function leapScript(world, chart, { rise }) {
  const [low, high] = expandChart(chart).events;
  const t0 = timeOf(chart, low);
  const t1 = timeOf(chart, high);
  world.listener.attackRise = (freqs, time) => (Math.abs(time - t1) < 0.01 ? rise(freqs) : null);
  return [
    ...pluck(world, t0, low.midi, { seconds: t1 - t0 - 0.05 }),
    { at: t1 + 0.02, fn: () => world.listener.emit('onset', { time: t1, strength: 0.4 }) },
    ...pluck(world, t1, low.midi, { onset: false, seconds: 0.5, clarity: 0.95 }),
  ];
}

test('a note plucked while an open string an octave below still rings is credited from its attack', () => {
  for (const mode of ['tempo', 'wait']) {
    const world = makeWorld();
    const { session, log } = makeSession(world, leap, { mode, guide: false });
    session.start();
    // the wanted G4 jumped 7 dB (and its octave 4 dB); nothing an octave, a twelfth or two octaves below did
    run(world, session, leapScript(world, leap, { rise: (freqs) => freqs.map((_, k) => (k === 0 ? 7 : k === 1 ? 4 : -1)) }), { until: 12 });
    assert.deepEqual(resultsOf(log), ['perfect', 'perfect'], mode);
    assert.equal(log.judges[1].detail.byAttack, true);
    assert.equal(log.heard.length, 0, `${mode}: no "I heard G" for the string that was simply still ringing`);
  }
});

test('…but not when a lower note was played (its harmonics merely include the wanted pitch), nor on a guess', () => {
  // The open G string plucked again: the octave below the wanted note jumps too.
  const again = makeWorld();
  const a = makeSession(again, leap, { mode: 'tempo' });
  a.session.start();
  run(again, a.session, leapScript(again, leap, { rise: (freqs) => freqs.map(() => 7) }));
  assert.deepEqual(resultsOf(a.log), ['perfect', 'miss']);
  // Hardly any jump at the wanted pitch: not credited.
  const faint = makeWorld();
  const b = makeSession(faint, leap, { mode: 'tempo' });
  b.session.start();
  run(faint, b.session, leapScript(faint, leap, { rise: (freqs) => freqs.map((_, k) => (k === 0 ? 2 : 0)) }));
  assert.deepEqual(resultsOf(b.log), ['perfect', 'miss']);
  // A clearly different note is still simply wrong, whatever the attack looked like.
  const other = makeWorld();
  const c = makeSession(other, leap, { mode: 'tempo' });
  c.session.start();
  const [low, high] = expandChart(leap).events;
  other.listener.attackRise = (freqs) => freqs.map((_, k) => (k === 0 ? 9 : -1));
  run(other, c.session, [...pluck(other, timeOf(leap, low), low.midi), ...pluck(other, timeOf(leap, high), high.midi - 2)]);
  assert.deepEqual(resultsOf(c.log), ['perfect', 'wrong']);
  // Nothing was ringing before (first note of the piece): the pitch readings are the only judge.
  const first = makeWorld();
  const d = makeSession(first, leap, { mode: 'tempo' });
  d.session.start();
  first.listener.attackRise = (freqs) => freqs.map((_, k) => (k === 0 ? 9 : -1));
  const t0 = timeOf(leap, low);
  run(first, d.session, [{ at: t0 + 0.02, fn: () => first.listener.emit('onset', { time: t0, strength: 0.5 }) }], { until: t0 + 1 });
  assert.equal(d.log.judges.filter((j) => j.result !== 'miss').length, 0);
});

test('wait: an open string played two notes ago and still ringing is not reported as a wrong note', () => {
  // G (open 3rd string), A, then D: while the D is awaited the detector still hears the open G now and then.
  const chart = { id: 's-ring', title: 'Ring', bpm: 60, kind: 'notes', notes: [[3, 0, 1], [3, 2, 1], [2, 3, 1]] };
  const [g, a, d] = expandChart(chart).events;
  const world = makeWorld();
  const { session, log } = makeSession(world, chart, { mode: 'wait', guide: false });
  session.start();
  const tg = timeOf(chart, g);
  const script = [
    ...pluck(world, tg, g.midi),
    ...pluck(world, tg + 1, a.midi),
    // the D is plucked softly: an attack, then the old open G wins the pitch detector for a while
    { at: tg + 2.02, fn: () => world.listener.emit('onset', { time: tg + 2, strength: 0.3 }) },
    ...pluck(world, tg + 2, g.midi, { onset: false, seconds: 0.3 }),
  ];
  run(world, session, script, { until: tg + 3 });
  assert.equal(log.judges.length, 2);
  assert.deepEqual(log.heard.map((h) => h.short), [], 'no "I heard G, you want D"');
  assert.equal(session.waiting, true);
  // A second attack that cannot be identified either: now the session says what may be in the way.
  run(world, session, [{ at: tg + 3.02, fn: () => world.listener.emit('onset', { time: tg + 3, strength: 0.3 }) }], { until: tg + 4 });
  assert.equal(log.heard.length, 1);
  assert.match(log.heard[0].text, /another string may still be ringing/);
  assert.match(log.heard[0].text, /Rest your hand on the strings/);
  assert.equal(log.judges.length, 2, 'unidentified attacks are not wrong attempts');
  run(world, session, pluck(world, tg + 4.2, d.midi), { until: tg + 5 });
  assert.equal(log.judges[2].result, 'perfect');
  assert.equal(log.judges[2].detail.attempts, 0);
});

test('tempo: strums that all arrive 300 ms late (a slow Bluetooth speaker) are reported as device delay, not as silence', () => {
  const world = makeWorld();
  const slow = { ...strums, bpm: 80 };
  const { session, log } = makeSession(world, slow, { mode: 'tempo' });
  session.start();
  run(world, session, playStrums(world, slow, { offset: 0.3 }));
  assert.equal(log.end.hits, 0, 'too late for any timing window');
  assert.ok(log.end.deviceDelay && log.end.deviceDelay.outside);
  assert.ok(Math.abs(log.end.deviceDelay.ms - 300) <= 10, `measured ${log.end.deviceDelay.ms} ms`);
  assert.match(log.end.tips[0], /I heard you play/);
});
