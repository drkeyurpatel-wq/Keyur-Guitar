// Synthetic guitar-like test signals (pure, deterministic). Used by the audio and game unit tests and by
// end-to-end tests that feed a WAV file to the browser as a fake microphone.
//
// The plucked-string model is additive (not the app's Karplus-Strong synth) on purpose: every partial's
// frequency, level and decay is known exactly, so tests can assert accuracy in cents and can deliberately
// build the nasty cases a real microphone produces (missing fundamental, loud harmonics, detuning, noise).

import { midiToFreq, chordNotes } from '../../js/core/music.js';

/** Small deterministic PRNG (mulberry32) so every test run sees the same "random" phases and noise. */
export function rng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function silence(seconds, sampleRate = 44100) {
  return new Float32Array(Math.round(seconds * sampleRate));
}

/** A plain sine wave. */
export function sine(freq, seconds, sampleRate = 44100, gain = 1, phase = 0) {
  const n = Math.round(seconds * sampleRate);
  const out = new Float32Array(n);
  const w = (2 * Math.PI * freq) / sampleRate;
  for (let i = 0; i < n; i++) out[i] = gain * Math.sin(w * i + phase);
  return out;
}

/** White noise, uniform in [-gain, gain]. */
export function noise(seconds, sampleRate = 44100, gain = 1, seed = 7) {
  const n = Math.round(seconds * sampleRate);
  const out = new Float32Array(n);
  const r = rng(seed);
  for (let i = 0; i < n; i++) out[i] = gain * (r() * 2 - 1);
  return out;
}

export function rms(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return buf.length ? Math.sqrt(s / buf.length) : 0;
}

/** Add `src` into `target` starting at `offsetSamples` (clipped to the target length). Returns target. */
export function mixInto(target, src, offsetSamples = 0, gain = 1) {
  const start = Math.max(0, Math.round(offsetSamples));
  const n = Math.min(src.length, target.length - start);
  for (let i = 0; i < n; i++) target[start + i] += gain * src[i];
  return target;
}

/** Sum buffers of possibly different lengths into a new buffer as long as the longest. */
export function mix(...bufs) {
  const out = new Float32Array(bufs.reduce((m, b) => Math.max(m, b.length), 0));
  for (const b of bufs) mixInto(out, b, 0, 1);
  return out;
}

export function concat(...bufs) {
  const out = new Float32Array(bufs.reduce((m, b) => m + b.length, 0));
  let o = 0;
  for (const b of bufs) {
    out.set(b, o);
    o += b.length;
  }
  return out;
}

/** Return a copy with white noise added at the given signal-to-noise ratio (dB, relative to the buffer RMS). */
export function addNoise(buf, snrDb = 30, seed = 11) {
  const level = rms(buf) / Math.pow(10, snrDb / 20);
  const out = new Float32Array(buf);
  const r = rng(seed);
  const g = level * Math.sqrt(3); // uniform noise in [-g, g] has RMS g/sqrt(3)
  for (let i = 0; i < out.length; i++) out[i] += g * (r() * 2 - 1);
  return out;
}

/**
 * Second-order Butterworth high-pass: a rough model of a phone/laptop microphone that barely picks up the
 * fundamentals of the low strings (cutoff 150–250 Hz is typical).
 */
export function highpass(buf, sampleRate, cutoffHz = 200) {
  const w0 = (2 * Math.PI * cutoffHz) / sampleRate;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * Math.SQRT1_2);
  const a0 = 1 + alpha;
  const b0 = (1 + cos) / 2 / a0;
  const b1 = -(1 + cos) / a0;
  const b2 = (1 + cos) / 2 / a0;
  const a1 = (-2 * cos) / a0;
  const a2 = (1 - alpha) / a0;
  const out = new Float32Array(buf.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

/**
 * A harmonic-rich, decaying plucked string.
 *
 * pluckedString(midi, seconds, sampleRate, options)
 *   gain            peak-ish level of the note (default 0.5)
 *   detuneCents     shift the whole note by this many cents (default 0)
 *   a4              reference pitch (default 440)
 *   pluckPos        where the string is plucked, 0..0.5 of its length; shapes the harmonics (default 0.17)
 *   rolloff         partial k has level 1/k^rolloff before the pluck-position comb (default 1.15)
 *   fundamentalGain multiplies partial 1 (0 = completely missing fundamental)       (default 1)
 *   partialGains    optional array multiplying partials 1,2,3… (overrides fundamentalGain for index 0)
 *   inharmonicity   stiffness coefficient B; partial k sits at k·f0·sqrt(1 + B·k²)   (default 0: exactly harmonic)
 *   decay           seconds for the fundamental to fall by 60 dB (default: 5 s at E2 shrinking to ~2.5 s at E5)
 *   attackMs        fade-in time, avoids a click (default 1.5)
 *   pickNoise       level of a 12 ms burst of bright noise at the attack, relative to gain (default 0.25)
 *   maxPartials     cap on the number of partials (default 24)
 *   seed            seed for the random partial phases and pick noise (default derived from midi)
 */
export function pluckedString(midi, seconds = 1.5, sampleRate = 44100, options = {}) {
  const {
    gain = 0.5,
    detuneCents = 0,
    a4 = 440,
    pluckPos = 0.17,
    rolloff = 1.15,
    fundamentalGain = 1,
    partialGains = null,
    inharmonicity = 0,
    decay = Math.max(1.6, 5 - (midi - 40) * 0.07),
    attackMs = 1.5,
    pickNoise = 0.25,
    maxPartials = 24,
    seed = 1000 + Math.round(midi * 17),
  } = options;

  const n = Math.round(seconds * sampleRate);
  const out = new Float32Array(n);
  const f0 = midiToFreq(midi, a4) * Math.pow(2, detuneCents / 1200);
  const rand = rng(seed);
  const nyquistLimit = Math.min(sampleRate * 0.45, 9000);
  const tau1 = decay / 6.908; // 60 dB = ln(1000) time constants

  const amps = [];
  const freqs = [];
  const taus = [];
  const phases = [];
  let norm = 0;
  for (let k = 1; k <= maxPartials; k++) {
    const f = k * f0 * Math.sqrt(1 + inharmonicity * k * k);
    if (f > nyquistLimit) break;
    let a = Math.abs(Math.sin(Math.PI * k * pluckPos)) / Math.pow(k, rolloff);
    if (partialGains && partialGains[k - 1] !== undefined) a *= partialGains[k - 1];
    else if (k === 1) a *= fundamentalGain;
    amps.push(a);
    freqs.push(f);
    taus.push(tau1 / (1 + 0.35 * (k - 1))); // higher partials die away faster
    phases.push(rand() * 2 * Math.PI);
    norm += a;
  }
  const scale = norm > 0 ? gain / Math.max(1, norm * 0.6) : 0;
  const attack = Math.max(1, Math.round((attackMs / 1000) * sampleRate));

  for (let p = 0; p < amps.length; p++) {
    if (amps[p] === 0) continue;
    const w = (2 * Math.PI * freqs[p]) / sampleRate;
    const a = amps[p] * scale;
    const d = Math.exp(-1 / (taus[p] * sampleRate));
    // a·dⁿ·sin(w·n + phase) generated by its two-term recurrence (exact, and ~10× faster than Math.sin).
    const c1 = 2 * d * Math.cos(w);
    const c2 = d * d;
    let y2 = (a / d / d) * Math.sin(phases[p] - 2 * w); // sample -2
    let y1 = (a / d) * Math.sin(phases[p] - w); // sample -1
    for (let i = 0; i < n; i++) {
      const y = c1 * y1 - c2 * y2;
      out[i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  for (let i = 0; i < Math.min(attack, n); i++) out[i] *= i / attack;

  if (pickNoise > 0) {
    const burst = Math.min(n, Math.round(0.012 * sampleRate));
    let prev = 0;
    for (let i = 0; i < burst; i++) {
      const white = rand() * 2 - 1;
      const bright = white - prev; // first difference = high-passed noise, like a pick scraping the string
      prev = white;
      const env = Math.sin((Math.PI * i) / burst);
      out[i] += pickNoise * gain * 0.5 * env * bright;
    }
  }
  return out;
}

/**
 * A strummed chord: one plucked string per played string of the chord shape.
 *
 * mixChord(name, options)
 *   seconds (1.5), sampleRate (44100), capo (0)
 *   dir          'D' strums string 6 → 1, 'U' strums 1 → 6 (default 'D')
 *   spreadMs     delay between neighbouring strings (default 14)
 *   omitStrings  string numbers (1..6) that are muted / not sounding (default [])
 *   stringGains  { [string]: gainMultiplier } for uneven strums
 *   detuneCents  number (whole guitar) or { [string]: cents }
 *   gain         per-string level (default 0.3)
 *   startMs      silence before the first string (default 0)
 *   pluck        extra options passed to pluckedString for every string
 */
export function mixChord(name, options = {}) {
  const {
    seconds = 1.5,
    sampleRate = 44100,
    capo = 0,
    dir = 'D',
    spreadMs = 14,
    omitStrings = [],
    stringGains = {},
    detuneCents = 0,
    gain = 0.3,
    startMs = 0,
    pluck = {},
  } = options;
  const notes = chordNotes(name, capo);
  if (!notes || notes.length === 0) throw new Error(`mixChord: unknown chord "${name}"`);
  const ordered = [...notes].sort((a, b) => (dir === 'U' ? a.string - b.string : b.string - a.string));
  const out = new Float32Array(Math.round(seconds * sampleRate));
  let slot = 0;
  for (const note of ordered) {
    const offset = Math.round(((startMs + slot * spreadMs) / 1000) * sampleRate);
    slot++;
    if (omitStrings.includes(note.string)) continue;
    const cents = typeof detuneCents === 'number' ? detuneCents : detuneCents[note.string] || 0;
    const g = gain * (stringGains[note.string] ?? 1);
    const len = Math.max(0, (out.length - offset) / sampleRate);
    if (len <= 0) continue;
    const s = pluckedString(note.midi, len, sampleRate, {
      gain: g,
      detuneCents: cents,
      pluckPos: 0.13 + 0.015 * note.string,
      seed: 500 + note.string * 31 + note.midi,
      ...pluck,
    });
    mixInto(out, s, offset);
  }
  return out;
}

/** Encode mono float samples (-1..1) as a 16-bit PCM WAV file. */
export function toWav(float32, sampleRate = 44100) {
  const n = float32.length;
  const bytes = new Uint8Array(44 + n * 2);
  const view = new DataView(bytes.buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + n * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(44 + i * 2, Math.round(s < 0 ? s * 32768 : s * 32767), true);
  }
  return bytes;
}
