import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createOnsetDetector } from '../js/audio/onset.js';
import { pluckedString, mixChord, mixInto, noise, addNoise, highpass, silence } from './helpers/signal.js';

const SR = 44100;
const HOP = 512; // what the listener feeds at 44.1/48 kHz (≈ 11 ms)

/** Run a whole recording through a fresh detector, hop by hop. Returns the onset times in seconds. */
function detect(buf, { hop = HOP, sampleRate = SR, options = undefined, strengths = null } = {}) {
  const detector = createOnsetDetector(options);
  const times = [];
  for (let i = 0; i + hop <= buf.length; i += hop) {
    const r = detector.process(buf.subarray(i, i + hop), sampleRate, i / sampleRate);
    assert.equal(typeof r.onset, 'boolean');
    assert.ok(r.strength >= 0 && r.strength <= 1);
    if (r.onset) {
      times.push(r.time);
      if (strengths) strengths.push(r.strength);
    }
  }
  return times;
}

/** Every true onset is reported exactly once (within toleranceMs) and nothing else is. */
function assertOnePerEvent(label, detected, truth, toleranceMs = 30) {
  const describe = `${label}: expected ${truth.length} onsets at [${truth.map((t) => t.toFixed(2)).join(', ')}], got ${detected.length} at [${detected
    .map((t) => t.toFixed(2))
    .join(', ')}]`;
  assert.equal(detected.length, truth.length, describe);
  truth.forEach((t, i) => {
    const error = (detected[i] - t) * 1000;
    assert.ok(Math.abs(error) <= toleranceMs, `${describe} — onset ${i} is ${error.toFixed(0)} ms off`);
  });
}

const strumCache = new Map();
function strumSound(chord, dir, spreadMs, gain) {
  const key = `${chord}|${dir}|${spreadMs}|${gain}`;
  if (!strumCache.has(key)) {
    strumCache.set(
      key,
      mixChord(chord, {
        sampleRate: SR,
        seconds: 1.2,
        dir,
        spreadMs,
        gain,
        omitStrings: dir === 'U' ? [6, 5] : [], // up-strums catch the thin strings
      })
    );
  }
  return strumCache.get(key);
}

/**
 * A strummed pattern over a chord progression. Each new strum damps what was ringing to about a third
 * (the pick stops the strings before it re-plucks them), then adds its own sound on top.
 */
function strumTrack({ bpm, bars, pattern, spreadMs = 12, upGain = 0.5, chords = ['G', 'C', 'D', 'Em'] }) {
  const slot = ((60 / bpm) * 4) / pattern.length;
  const buf = new Float32Array(Math.round((0.5 + bars * pattern.length * slot + 1.5) * SR));
  const truth = [];
  for (let bar = 0; bar < bars; bar++) {
    for (let s = 0; s < pattern.length; s++) {
      const stroke = pattern[s];
      if (stroke === '-') continue;
      const time = 0.5 + (bar * pattern.length + s) * slot;
      const offset = Math.round(time * SR);
      for (let i = offset; i < buf.length; i++) buf[i] *= 0.35;
      mixInto(buf, strumSound(chords[bar % chords.length], stroke, spreadMs, stroke === 'U' ? 0.3 * upGain : 0.3), offset);
      truth.push(time);
    }
  }
  return { buf, truth };
}

test('onset: one onset per strum — quarter-note down-strums', () => {
  const { buf, truth } = strumTrack({ bpm: 80, bars: 8, pattern: 'D-D-D-D-' });
  assertOnePerEvent('80 bpm quarters', detect(buf), truth);
});

test('onset: one onset per strum — "D-DU-UDU" with lighter up-strums over ringing chords', () => {
  const { buf, truth } = strumTrack({ bpm: 100, bars: 8, pattern: 'D-DU-UDU' });
  assertOnePerEvent('100 bpm D-DU-UDU', detect(buf), truth);
});

test('onset: one onset per strum — constant eighths at 140 bpm', () => {
  const { buf, truth } = strumTrack({ bpm: 140, bars: 8, pattern: 'DUDUDUDU', spreadMs: 8, upGain: 0.6 });
  assertOnePerEvent('140 bpm eighths', detect(buf), truth);
});

test('onset: sixteenth-note strumming at 90 bpm (167 ms apart)', () => {
  const { buf, truth } = strumTrack({ bpm: 90, bars: 4, pattern: 'D-DUDUDUD-DUDUDU', spreadMs: 6, upGain: 0.7 });
  assertOnePerEvent('90 bpm sixteenths', detect(buf), truth);
});

test('onset: a slow, dragged beginner strum (40 ms between strings, 200 ms in all) is still ONE onset', () => {
  const { buf, truth } = strumTrack({ bpm: 70, bars: 8, pattern: 'D-D-D-D-', spreadMs: 40 });
  assertOnePerEvent('slow strums', detect(buf), truth);
});

test('onset: very quiet playing (5% level) and a phone-microphone recording', () => {
  const { buf, truth } = strumTrack({ bpm: 100, bars: 4, pattern: 'D-DU-UDU' });
  assertOnePerEvent('quiet', detect(buf.map((v) => v * 0.05)), truth);
  const downs = strumTrack({ bpm: 80, bars: 6, pattern: 'D-D-D-D-' });
  assertOnePerEvent('phone mic + noise', detect(addNoise(highpass(downs.buf, SR, 220), 25)), downs.truth);
});

test('onset: down-strums in a noisy room (20 dB SNR) — nothing invented, at most a rare miss', () => {
  const { buf, truth } = strumTrack({ bpm: 80, bars: 8, pattern: 'D-D-D-D-' });
  const detected = detect(addNoise(buf, 20));
  for (const d of detected) {
    assert.ok(truth.some((t) => Math.abs(t - d) < 0.06), `invented an onset at ${d.toFixed(2)} s`);
  }
  assert.ok(detected.length >= truth.length - 3, `found only ${detected.length} of ${truth.length}`);
});

test('onset: re-strums over a ringing chord are heard in a noisy room (20 dB SNR), eighth-note patterns included', () => {
  // The core Bollywood / pop pattern, the up-strums lighter, every strum on top of the last one's ring.
  const patterns = [
    { label: 'D-DU-UDU at 84 bpm', bpm: 84, bars: 8, pattern: 'D-DU-UDU' },
    { label: 'DUDUDUDU at 100 bpm', bpm: 100, bars: 8, pattern: 'DUDUDUDU', upGain: 0.6 },
  ];
  for (const p of patterns) {
    const { buf, truth } = strumTrack(p);
    for (const [room, noisy] of [['white noise', addNoise(buf, 20)], ['white noise, other seed', addNoise(buf, 20, 5)]]) {
      const detected = detect(noisy);
      const found = truth.filter((t) => detected.some((d) => Math.abs(d - t) <= 0.04)).length;
      const invented = detected.filter((d) => !truth.some((t) => Math.abs(d - t) <= 0.06)).length;
      assert.ok(found >= truth.length * 0.95, `${p.label}, ${room}: found only ${found} of ${truth.length} strums`);
      assert.ok(invented <= 1, `${p.label}, ${room}: invented ${invented} onsets`);
    }
  }
});

test('onset: soft attacks (thumb, a light pick: almost no click) over a ringing chord are heard', () => {
  const soft = (chord, dir, gain) =>
    mixChord(chord, { sampleRate: SR, seconds: 1.2, dir, spreadMs: 12, gain, omitStrings: dir === 'U' ? [6, 5] : [], pluck: { pickNoise: 0.08 } });
  for (const { bpm, pattern } of [{ bpm: 84, pattern: 'D-DU-UDU' }, { bpm: 100, pattern: 'DUDUDUDU' }]) {
    const slot = ((60 / bpm) * 4) / pattern.length;
    const bars = 8;
    const buf = new Float32Array(Math.round((0.5 + bars * pattern.length * slot + 1.5) * SR));
    const truth = [];
    for (let bar = 0; bar < bars; bar++) {
      for (let s = 0; s < pattern.length; s++) {
        if (pattern[s] === '-') continue;
        const time = 0.5 + (bar * pattern.length + s) * slot;
        const offset = Math.round(time * SR);
        for (let i = offset; i < buf.length; i++) buf[i] *= 0.35;
        mixInto(buf, soft(['G', 'C', 'D', 'Em'][bar % 4], pattern[s], pattern[s] === 'U' ? 0.18 : 0.3), offset);
        truth.push(time);
      }
    }
    assertOnePerEvent(`soft ${pattern}`, detect(buf), truth);
    const detected = detect(addNoise(buf, 25));
    const found = truth.filter((t) => detected.some((d) => Math.abs(d - t) <= 0.04)).length;
    assert.ok(found >= truth.length * 0.95, `soft ${pattern} at 25 dB SNR: found only ${found} of ${truth.length}`);
  }
});

test('onset: a slow beginner strum (60–90 ms between strings) is ONE onset when the caller allows a wider gap', () => {
  for (const spreadMs of [60, 75, 90]) {
    const { buf, truth } = strumTrack({ bpm: 60, bars: 6, pattern: 'D-D-D-D-', spreadMs });
    const detector = createOnsetDetector({ strumGapMs: 110, strumMaxMs: 500 });
    const onsets = [];
    const more = [];
    for (let i = 0; i + HOP <= buf.length; i += HOP) {
      const r = detector.process(buf.subarray(i, i + HOP), SR, i / SR);
      if (r.onset) onsets.push(r.time);
      if (r.more) more.push(r.moreTime);
    }
    assertOnePerEvent(`${spreadMs} ms per string`, onsets, truth);
    // The later strings are reported as "more of the same strum", so the chord is analysed after the last one.
    const strings = [6, 5, 4, 6]; // G, C, D, Em: one chord per bar, four strums per bar
    truth.forEach((t, k) => {
      const lastString = ((strings[Math.floor(k / 4) % 4] - 1) * spreadMs) / 1000;
      const mine = more.filter((m) => m > t && m < t + lastString + 0.08);
      assert.ok(mine.length >= 2, `${spreadMs} ms: the strings of the strum at ${t.toFixed(2)} s were followed (${mine.length} reports)`);
      assert.ok(Math.max(...mine) >= t + lastString - 0.05, `${spreadMs} ms: followed to the last string`);
    });
    // The default gap is tuned for melodies and brisk strums: there the same strum falls apart (which is
    // why the session widens it for chord charts).
    assert.ok(detect(buf).length > truth.length, 'default gap splits a strum this slow');
  }
  // configure() changes it on a running detector.
  const { buf, truth } = strumTrack({ bpm: 60, bars: 4, pattern: 'D-D-D-D-', spreadMs: 70 });
  const detector = createOnsetDetector();
  detector.configure({ strumGapMs: 110, strumMaxMs: 500 });
  const onsets = [];
  for (let i = 0; i + HOP <= buf.length; i += HOP) {
    const r = detector.process(buf.subarray(i, i + HOP), SR, i / SR);
    if (r.onset) onsets.push(r.time);
  }
  assertOnePerEvent('configured later', onsets, truth);
});

test('onset: strumming one chord for two minutes does not wear the detector down', () => {
  // The noise floor must not creep up to the level of the music (it once could, at 2 dB a second).
  const { buf, truth } = strumTrack({ bpm: 84, bars: 42, pattern: 'D-DU-UDU', chords: ['G'] });
  const detected = detect(buf);
  const late = truth.filter((t) => t > 90);
  const found = late.filter((t) => detected.some((d) => Math.abs(d - t) <= 0.04)).length;
  assert.equal(found, late.length, `after 90 s: found ${found} of ${late.length}`);
});

test('onset: a chord left to ring for five seconds fires once and never again', () => {
  const detune = { 6: -12, 5: 9, 4: -7, 3: 11, 2: -9, 1: 8 }; // slightly out of tune → strings beat against each other
  for (const chord of ['Em', 'E', 'G', 'C', 'D', 'Am', 'A', 'F_barre']) {
    const variants = {
      clean: mixChord(chord, { sampleRate: SR, seconds: 5 }),
      beating: mixChord(chord, { sampleRate: SR, seconds: 5, detuneCents: detune }),
      stiff: mixChord(chord, { sampleRate: SR, seconds: 5, pluck: { inharmonicity: 0.0001 } }),
    };
    for (const [label, sound] of Object.entries(variants)) {
      const buf = silence(6, SR);
      mixInto(buf, sound, Math.round(0.5 * SR));
      assertOnePerEvent(`${chord} ringing (${label})`, detect(buf), [0.5]);
      assertOnePerEvent(`${chord} ringing (${label}, phone mic)`, detect(highpass(buf, SR, 220)), [0.5]);
      assertOnePerEvent(`${chord} ringing (${label}, noisy)`, detect(addNoise(buf, 15)), [0.5]);
    }
  }
});

test('onset: single notes left to ring fire once (low E to high E)', () => {
  for (const midi of [40, 45, 50, 55, 59, 64, 76]) {
    const buf = silence(4, SR);
    mixInto(buf, pluckedString(midi, 3.4, SR, { inharmonicity: 0.0001 }), Math.round(0.5 * SR));
    assertOnePerEvent(`note ${midi}`, detect(buf), [0.5]);
    assertOnePerEvent(`note ${midi} noisy`, detect(addNoise(buf, 20)), [0.5]);
  }
});

test('onset: a melody of single notes, each one over the tail of the last', () => {
  const buf = silence(9, SR);
  const truth = [];
  let time = 0.4;
  for (let midi = 40; midi <= 76; midi += 3) {
    const offset = Math.round(time * SR);
    for (let i = offset; i < buf.length; i++) buf[i] *= 0.5;
    mixInto(buf, pluckedString(midi, 1.5, SR, { gain: 0.3 }), offset);
    truth.push(time);
    time += midi % 2 ? 0.25 : 0.5;
  }
  assertOnePerEvent('melody', detect(buf), truth);
  assertOnePerEvent('melody (noisy)', detect(addNoise(buf, 20)), truth);
  assertOnePerEvent('melody (phone mic)', detect(highpass(buf, SR, 220)), truth);
});

test('onset: soft fingerstyle notes with no pick click, all left ringing together', () => {
  const buf = silence(8, SR);
  const truth = [];
  let time = 0.4;
  for (let midi = 40; midi <= 76; midi += 3) {
    mixInto(buf, pluckedString(midi, 1.5, SR, { gain: 0.15, pickNoise: 0, attackMs: 6, rolloff: 1.6 }), Math.round(time * SR));
    truth.push(time);
    time += 0.5;
  }
  assertOnePerEvent('fingerstyle', detect(buf), truth);
});

test('onset: silence, steady noise and a rise in background noise are not onsets', () => {
  assert.deepEqual(detect(silence(3, SR)), []);
  assert.deepEqual(detect(noise(5, SR, 0.02)), []);
  const hum = noise(5, SR, 0.01);
  for (let i = 2 * SR; i < hum.length; i++) hum[i] *= 1.5; // the fridge switches on
  assert.deepEqual(detect(hum), []);
  // Far too quiet to be playing: below the level gate even though it is a clean attack.
  const whisper = silence(2, SR);
  mixInto(whisper, pluckedString(52, 1, SR, { gain: 0.001 }), SR / 2);
  assert.deepEqual(detect(whisper), []);
});

test('onset: timing and count do not depend on the chunk size or sample rate', () => {
  const { buf, truth } = strumTrack({ bpm: 100, bars: 4, pattern: 'D-DU-UDU' });
  for (const hop of [256, 384, 512, 1024, 2048, 4096]) {
    assertOnePerEvent(`hop ${hop}`, detect(buf, { hop }), truth, 30);
  }
  // 48 kHz: same recording generated at the other common rate.
  const sr = 48000;
  const track = silence(5, sr);
  const times = [0.5, 1.25, 2.0, 2.75, 3.5];
  for (const t of times) {
    const offset = Math.round(t * sr);
    for (let i = offset; i < track.length; i++) track[i] *= 0.35;
    mixInto(track, mixChord('Am', { sampleRate: sr, seconds: 1.2 }), offset);
  }
  assertOnePerEvent('48 kHz', detect(track, { sampleRate: sr }), times);
});

/** A loud E chord at 0.5 s, then one soft note on the high e string at 1.0 s while the chord still rings. */
function softNoteOverChord(noteGain) {
  const buf = silence(3, SR);
  mixInto(buf, mixChord('E', { sampleRate: SR, seconds: 2.4, gain: 0.3 }), Math.round(0.5 * SR));
  mixInto(buf, pluckedString(64, 1, SR, { gain: noteGain, pickNoise: 0.1 }), Math.round(1.0 * SR));
  return buf;
}

test('onset: strength reflects how hard the attack was', () => {
  const strengths = [];
  const times = detect(softNoteOverChord(0.2), { strengths });
  assertOnePerEvent('hard chord then soft note', times, [0.5, 1.0]);
  assert.ok(strengths[0] > 0.8, `hard attack from silence: ${strengths[0]}`);
  assert.ok(strengths[1] < 0.5, `soft note over a ringing chord: ${strengths[1]}`);
});

test('onset: sensitivity option, minIntervalMs and reset()', () => {
  // A very soft touch on top of a loud ringing chord: only a keen detector reports it.
  const faint = softNoteOverChord(0.1);
  assert.equal(detect(faint).length, 1, 'default sensitivity ignores a barely audible touch');
  assert.equal(detect(faint, { options: { sensitivity: 2.5 } }).length, 2, 'high sensitivity catches it');
  // A soft but clear note: caught by default, ignored by a dull detector.
  const soft = softNoteOverChord(0.2);
  assert.equal(detect(soft).length, 2);
  assert.equal(detect(soft, { options: { sensitivity: 0.5 } }).length, 1, 'low sensitivity ignores it');

  // minIntervalMs: two separate plucks 100 ms apart are two onsets by default, one with a 150 ms hold-off.
  const pair = silence(2, SR);
  mixInto(pair, pluckedString(52, 1, SR, { gain: 0.3 }), Math.round(0.5 * SR));
  mixInto(pair, pluckedString(59, 1, SR, { gain: 0.3 }), Math.round(0.6 * SR));
  assert.equal(detect(pair).length, 2);
  assert.equal(detect(pair, { options: { minIntervalMs: 150 } }).length, 1);

  // reset() forgets the past: the same recording gives the same answer twice.
  const detector = createOnsetDetector();
  const run = () => {
    const out = [];
    for (let i = 0; i + HOP <= pair.length; i += HOP) {
      if (detector.process(pair.subarray(i, i + HOP), SR, i / SR).onset) out.push(i);
    }
    return out;
  };
  const first = run();
  detector.reset();
  assert.deepEqual(run(), first);
});

test('onset: odd input never throws', () => {
  const detector = createOnsetDetector();
  assert.deepEqual(detector.process(new Float32Array(0), SR, 0), { onset: false, strength: 0, time: 0 });
  assert.equal(detector.process(null, SR, 1).onset, false);
  assert.equal(detector.process(new Float32Array(512), 0, 1).onset, false);
  assert.equal(detector.process(new Float32Array(512), SR).onset, false);
  assert.equal(createOnsetDetector({ sensitivity: 0 }).process(new Float32Array(512), SR, 0).onset, false);
});

test('onset: fast enough for a phone (reports ms per chunk)', (t) => {
  const { buf } = strumTrack({ bpm: 100, bars: 2, pattern: 'D-DU-UDU' });
  const detector = createOnsetDetector();
  const chunks = Math.floor(buf.length / HOP);
  const start = performance.now();
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < chunks; i++) detector.process(buf.subarray(i * HOP, (i + 1) * HOP), SR, (round * chunks + i) * (HOP / SR));
  }
  const ms = (performance.now() - start) / (5 * chunks);
  t.diagnostic(`onset detector: ${(ms * 1000).toFixed(1)} µs per ${HOP}-sample chunk`);
  assert.ok(ms < 0.5);
});
