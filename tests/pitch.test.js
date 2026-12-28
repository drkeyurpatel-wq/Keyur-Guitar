import { test } from 'node:test';
import assert from 'node:assert/strict';

import { detectPitch } from '../js/audio/pitch.js';
import { renderPluck } from '../js/audio/synth.js';
import { midiToFreq, midiToName } from '../js/core/music.js';
import { pluckedString, sine, noise, addNoise, highpass, mix, silence } from './helpers/signal.js';

const LOW = 40; // E2, the open 6th string
const HIGH = 76; // E5, 12th fret of the 1st string
const WINDOW = 4096;

const cents = (freq, midi) => 1200 * Math.log2(freq / midiToFreq(midi));

/** Run detectPitch on a window taken 30 ms into the note (past the pick noise). */
function detectNote(signal, sampleRate, skipSeconds = 0.03, window = WINDOW, options = undefined) {
  const start = Math.round(skipSeconds * sampleRate);
  return detectPitch(signal.subarray(start, start + window), sampleRate, options);
}

/**
 * For every note E2..E5 at both common sample rates: build the note, detect it, and check the error.
 * Any error over 50 cents would be a wrong note (octave errors are 1200 cents), so the tolerance doubles
 * as the "no octave errors" assertion.
 */
function checkAllNotes(label, build, { tolerance = 2, expectedDetune = 0, minClarity = 0.9, window = WINDOW, skip = 0.03 } = {}) {
  for (const sampleRate of [44100, 48000]) {
    for (let midi = LOW; midi <= HIGH; midi++) {
      const signal = build(midi, sampleRate);
      const result = detectNote(signal, sampleRate, skip, window);
      const where = `${label}: ${midiToName(midi)} at ${sampleRate} Hz`;
      assert.ok(result, `${where} — no pitch detected`);
      const error = cents(result.freq, midi) - expectedDetune;
      assert.ok(
        Math.abs(error) <= tolerance,
        `${where} — off by ${error.toFixed(2)} cents (detected ${result.freq.toFixed(2)} Hz, clarity ${result.clarity.toFixed(2)})`
      );
      assert.ok(result.clarity >= minClarity, `${where} — clarity ${result.clarity.toFixed(2)} below ${minClarity}`);
      assert.ok(result.rms > 0, `${where} — rms missing`);
    }
  }
}

test('pitch: every note E2–E5, harmonic-rich decaying pluck, within 2 cents', () => {
  checkAllNotes('clean pluck', (midi, sr) => pluckedString(midi, 0.2, sr));
});

test('pitch: missing fundamental (small microphone) still gives the right octave', () => {
  checkAllNotes('no fundamental', (midi, sr) => pluckedString(midi, 0.2, sr, { fundamentalGain: 0 }));
});

test('pitch: fundamental missing and 2nd harmonic nearly gone', () => {
  checkAllNotes('no 1st, weak 2nd', (midi, sr) => pluckedString(midi, 0.2, sr, { partialGains: [0, 0.1] }));
});

test('pitch: a 2nd harmonic ten times stronger than the fundamental does not cause an octave-up error', () => {
  checkAllNotes('strong 2nd', (midi, sr) => pluckedString(midi, 0.2, sr, { partialGains: [0.3, 3] }));
});

test('pitch: a dominant 3rd harmonic does not turn the note into its fifth', () => {
  checkAllNotes('strong 3rd', (midi, sr) => pluckedString(midi, 0.2, sr, { partialGains: [0.4, 1, 3] }));
});

test('pitch: very bright tone plucked near the bridge', () => {
  checkAllNotes('bright', (midi, sr) => pluckedString(midi, 0.2, sr, { rolloff: 0.5, pluckPos: 0.06 }));
});

test('pitch: detuned notes are measured to within 2 cents of the true detune', () => {
  for (const detune of [23, -37, 8, -4]) {
    checkAllNotes(`detuned ${detune} cents`, (midi, sr) => pluckedString(midi, 0.2, sr, { detuneCents: detune }), {
      expectedDetune: detune,
    });
  }
});

test('pitch: background noise at 15 dB SNR — still within 3 cents, no octave errors', () => {
  checkAllNotes('noise 15 dB', (midi, sr) => addNoise(pluckedString(midi, 0.2, sr), 15, 100 + midi), {
    tolerance: 3,
    minClarity: 0.85,
  });
});

test('pitch: heavy noise at 8 dB SNR — still the right note', () => {
  checkAllNotes('noise 8 dB', (midi, sr) => addNoise(pluckedString(midi, 0.2, sr), 8, 300 + midi), {
    tolerance: 15,
    minClarity: 0.6,
  });
});

test('pitch: a note that has been ringing for over a second (quiet, mostly fundamental)', () => {
  checkAllNotes('late decay', (midi, sr) => pluckedString(midi, 1.45, sr), { skip: 1.3 });
});

test('pitch: phone-microphone model (lows rolled off below 250 Hz, stiff strings, room noise)', () => {
  // Stiff strings really do sound slightly sharp, so the tolerance is wider; the point is the right note.
  checkAllNotes(
    'phone mic',
    (midi, sr) => addNoise(highpass(pluckedString(midi, 0.2, sr, { inharmonicity: 0.00006 }), sr, 250), 25, 500 + midi),
    { tolerance: 8 }
  );
});

test('pitch: a short 2048-sample window is enough even for the low E', () => {
  checkAllNotes('short window', (midi, sr) => pluckedString(midi, 0.2, sr, { fundamentalGain: 0.2 }), { window: 2048 });
});

test('pitch: the previous note still ringing quietly underneath does not confuse the new one', () => {
  for (const [oldMidi, newMidi] of [
    [40, 45],
    [45, 50],
    [55, 59],
    [64, 67],
    [52, 40],
    [59, 57],
  ]) {
    const sr = 44100;
    const signal = mix(pluckedString(oldMidi, 0.25, sr, { gain: 0.08, pickNoise: 0 }), pluckedString(newMidi, 0.25, sr, { gain: 0.5 }));
    const result = detectNote(signal, sr);
    assert.ok(result, `${midiToName(newMidi)} over ${midiToName(oldMidi)} — no pitch`);
    assert.ok(Math.abs(cents(result.freq, newMidi)) < 10, `${midiToName(newMidi)} over ${midiToName(oldMidi)} — got ${result.freq.toFixed(1)} Hz`);
  }
});

test('pitch: pure sines across the range', () => {
  for (const freq of [82.41, 110, 196, 329.63, 440, 659.26, 987.77]) {
    const result = detectPitch(sine(freq, 0.12, 44100, 0.3), 44100);
    assert.ok(result, `no result for ${freq} Hz`);
    assert.ok(Math.abs(1200 * Math.log2(result.freq / freq)) < 1, `${freq} Hz detected as ${result.freq}`);
    assert.ok(result.clarity > 0.98);
    assert.ok(Math.abs(result.rms - 0.3 / Math.SQRT2) < 0.01, 'rms of a sine is amplitude / √2');
  }
});

test('pitch: silence, near-silence and noise give no pitch', () => {
  assert.equal(detectPitch(silence(0.1), 44100), null);
  assert.equal(detectPitch(sine(220, 0.1, 44100, 0.0001), 44100), null, 'far below the level gate');
  for (let seed = 1; seed <= 20; seed++) {
    const result = detectPitch(noise(0.1, 44100, 0.2, seed).subarray(0, WINDOW), 44100);
    assert.equal(result, null, `white noise (seed ${seed}) reported ${result && result.freq.toFixed(1)} Hz, clarity ${result && result.clarity.toFixed(2)}`);
  }
});

test('pitch: respects minFreq / maxFreq and never throws on odd input', () => {
  const low = pluckedString(40, 0.2, 44100);
  assert.equal(detectNote(low, 44100, 0.03, WINDOW, { minFreq: 100 }), null, 'E2 (82 Hz) is below minFreq 100');
  const high = sine(1500, 0.1, 44100, 0.3);
  assert.equal(detectPitch(high, 44100), null, '1500 Hz is above the default 1200 Hz ceiling');
  assert.ok(detectPitch(high, 44100, { maxFreq: 2000 }));
  assert.equal(detectPitch(new Float32Array(0), 44100), null);
  assert.equal(detectPitch(new Float32Array(16), 44100), null);
  assert.equal(detectPitch(null, 44100), null);
  assert.equal(detectPitch(sine(220, 0.1), 0), null);
  // A buffer that is not a power of two long works too.
  const odd = detectPitch(pluckedString(57, 0.2, 44100).subarray(1000, 1000 + 3000), 44100);
  assert.ok(odd && Math.abs(cents(odd.freq, 57)) < 2);
});

test('pitch: the threshold option rejects unclear sounds', () => {
  const twoNotes = mix(pluckedString(45, 0.2, 44100), pluckedString(52.5, 0.2, 44100)); // a clash, not one pitch
  const strict = detectNote(twoNotes, 44100, 0.03, WINDOW, { threshold: 0.97 });
  assert.equal(strict, null);
});

test("pitch: the app's own synth is in tune (Karplus-Strong loop tuned to within 1 cent)", () => {
  for (const sampleRate of [44100, 48000]) {
    for (let midi = LOW; midi <= 84; midi++) {
      const samples = renderPluck(midi, sampleRate, { seconds: 0.3 });
      const result = detectPitch(samples.subarray(2000, 2000 + WINDOW), sampleRate);
      assert.ok(result, `synth ${midiToName(midi)} — no pitch`);
      const error = cents(result.freq, midi);
      assert.ok(Math.abs(error) < 1, `synth ${midiToName(midi)} at ${sampleRate} Hz is ${error.toFixed(2)} cents off`);
    }
  }
  // A different reference pitch moves the synth with it.
  const sharp = detectPitch(renderPluck(69, 44100, { seconds: 0.3, a4: 446 }).subarray(2000, 2000 + WINDOW), 44100);
  assert.ok(Math.abs(sharp.freq - 446) < 0.3);
  // Rendered audio is normalised and finite.
  const note = renderPluck(52, 44100);
  let peak = 0;
  for (const v of note) {
    assert.ok(Number.isFinite(v));
    peak = Math.max(peak, Math.abs(v));
  }
  assert.ok(peak > 0.5 && peak <= 0.9001);
  assert.ok(renderPluck(52, 44100, { muted: true }).length < note.length / 4, 'a muted chuck is short');
});

test('pitch: fast enough for a phone (reports ms per analysis frame)', (t) => {
  const sr = 48000;
  const signal = pluckedString(45, 0.5, sr);
  const run = (window, rounds) => {
    for (let i = 0; i < 30; i++) detectPitch(signal.subarray(i, i + window), sr); // warm up
    const start = performance.now();
    for (let i = 0; i < rounds; i++) detectPitch(signal.subarray(1000 + i, 1000 + i + window), sr);
    return (performance.now() - start) / rounds;
  };
  const long = run(4096, 300);
  const short = run(2048, 300);
  t.diagnostic(`detectPitch: ${long.toFixed(3)} ms per 4096-sample frame, ${short.toFixed(3)} ms per 2048-sample frame`);
  // The listener analyses one frame every 20 ms. Even a phone ten times slower than this machine must fit.
  assert.ok(long < 6, `4096-sample frame took ${long.toFixed(2)} ms`);
});

test('pitch: with minFreq 50 a slack low E (down to five semitones flat and more) is still measured', () => {
  // The tuner listens with { minFreq: 50 } through the long (4096-sample) window; the default floor of
  // 70 Hz would report nothing below C#2 and leave a detuned 6th string with no "tune up" at all.
  for (const sampleRate of [44100, 48000]) {
    for (const freq of [73.4, 69.3, 65.4, 61.7, 55.0, 51.9]) {
      const midi = 69 + 12 * Math.log2(freq / 440);
      const note = pluckedString(midi, 1, sampleRate, { gain: 0.3 });
      const found = detectNote(note, sampleRate, 0.2, WINDOW, { minFreq: 50 });
      assert.ok(found, `${freq} Hz at ${sampleRate}: nothing detected`);
      assert.ok(Math.abs(1200 * Math.log2(found.freq / freq)) < 5, `${freq} Hz at ${sampleRate}: got ${found.freq.toFixed(2)}`);
      assert.ok(found.clarity > 0.9);
      if (freq < 69) assert.equal(detectNote(note, sampleRate, 0.2), null, 'the default floor stays at 70 Hz for playing');
    }
    // A lower floor must not drag ordinary notes down an octave.
    for (let midi = LOW; midi <= HIGH; midi += 5) {
      const found = detectNote(pluckedString(midi, 0.6, sampleRate), sampleRate, 0.03, WINDOW, { minFreq: 50 });
      assert.ok(found && Math.abs(cents(found.freq, midi)) < 3, `${midiToName(midi)} with minFreq 50: ${found && found.freq}`);
    }
  }
});
