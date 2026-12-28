// Chord analysis from a short recording (pure: no DOM, no WebAudio, runs in node).
//
//   computeChroma   → how much of each of the 12 pitch classes is sounding
//   scoreChord      → how well a chroma matches one chord (0..1)
//   rankChords      → candidates ordered best-first
//   stringPresence  → a per-string HINT about which strings of a known shape are ringing
//
// What is reliable and what is not:
//   * Telling open chords apart (Em / G / E / Am / C / D …) from ~0.2 s or more of a ringing strum works well.
//   * It needs time: bass notes a semitone apart are only ~5 Hz apart, so pass at least 8192 samples
//     (≈0.19 s at 44.1 kHz); 16384 is better. Shorter buffers still return a result, just a blurrier one.
//   * stringPresence is a hint, never a verdict. A string whose every partial is doubled by a lower string
//     (the middle E of an Em chord, for instance) can only be judged from loudness, and a real guitar, room
//     and phone microphone colour the loudness of each partial. Use wording like "the B string sounds
//     quiet — check the finger next to it isn't touching it", never "you muted the B string".

const TWO_PI = 2 * Math.PI;

// ----------------------------------------------------------------------------------------------- FFT

const fftTables = new Map();

function tablesFor(n) {
  let t = fftTables.get(n);
  if (t) return t;
  if (n < 2 || (n & (n - 1)) !== 0) throw new Error(`fft: size must be a power of two, got ${n}`);
  const bits = Math.round(Math.log2(n));
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) r |= ((i >>> b) & 1) << (bits - 1 - b);
    rev[i] = r;
  }
  const cos = new Float64Array(n / 2);
  const sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    cos[i] = Math.cos((TWO_PI * i) / n);
    sin[i] = Math.sin((TWO_PI * i) / n);
  }
  t = { rev, cos, sin };
  fftTables.set(n, t);
  return t;
}

/**
 * In-place radix-2 FFT of the complex signal (re, im). Arrays must have the same power-of-two length.
 * Pass inverse = true for the inverse transform (scaled by 1/n).
 */
export function fft(re, im, inverse = false) {
  const n = re.length;
  const { rev, cos, sin } = tablesFor(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  const sign = inverse ? 1 : -1;
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = n / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0, ti = 0; k < half; k++, ti += step) {
        const wr = cos[ti];
        const wi = sign * sin[ti];
        const a = start + k;
        const b = a + half;
        const xr = re[b] * wr - im[b] * wi;
        const xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

export function nextPow2(n) {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

const hannCache = new Map();
function hann(n) {
  let w = hannCache.get(n);
  if (!w) {
    w = new Float64Array(n);
    for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((TWO_PI * i) / (n - 1));
    if (hannCache.size > 8) hannCache.clear();
    hannCache.set(n, w);
  }
  return w;
}

/**
 * Hann-windowed magnitude spectrum. Returns { mags, binHz, size, lobeBins } where mags has size/2 entries,
 * magnitudes are scaled so a full-scale sine reads ≈ 1, and lobeBins is the half-width of a spectral
 * peak in bins (2 for a Hann window, more when a short buffer was zero-padded).
 */
export function magnitudeSpectrum(buf, sampleRate, minSize = 8192) {
  const len = buf.length;
  const size = Math.max(nextPow2(len), minSize);
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  let mean = 0;
  for (let i = 0; i < len; i++) mean += buf[i];
  mean = len ? mean / len : 0;
  const w = hann(len);
  for (let i = 0; i < len; i++) re[i] = (buf[i] - mean) * w[i];
  fft(re, im);
  const half = size >> 1;
  const mags = new Float64Array(half);
  const norm = len ? 4 / len : 0;
  for (let i = 0; i < half; i++) mags[i] = Math.hypot(re[i], im[i]) * norm;
  return { mags, binHz: sampleRate / size, size, lobeBins: (2 * size) / Math.max(1, len) };
}

// --------------------------------------------------------------------------------------- spectral peaks

/** Local maxima of the spectrum between minFreq and maxFreq, refined by parabolic interpolation. */
function findPeaks(spec, minFreq, maxFreq, relFloor) {
  const { mags, binHz } = spec;
  const lo = Math.max(2, Math.floor(minFreq / binHz));
  const hi = Math.min(mags.length - 2, Math.ceil(maxFreq / binHz));
  let top = 0;
  for (let i = lo; i <= hi; i++) if (mags[i] > top) top = mags[i];
  const peaks = [];
  if (top <= 0) return peaks;
  const floor = top * relFloor;
  for (let i = lo; i <= hi; i++) {
    const m = mags[i];
    if (m < floor || m < mags[i - 1] || m <= mags[i + 1]) continue;
    const a = Math.log(mags[i - 1] + 1e-12);
    const b = Math.log(m + 1e-12);
    const c = Math.log(mags[i + 1] + 1e-12);
    const denom = a - 2 * b + c;
    const shift = denom < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom)) : 0;
    peaks.push({ freq: (i + shift) * binHz, mag: Math.exp(b - 0.25 * (a - c) * shift) });
  }
  return peaks;
}

/** Strongest peak magnitude within ±cents of freq (peaks sorted by frequency), or 0. */
function peakNear(peaks, freq, cents, below) {
  const ratio = Math.pow(2, cents / 1200);
  const lo = freq / ratio;
  const hi = freq * ratio;
  let best = 0;
  for (let i = 0; i < below; i++) {
    const p = peaks[i];
    if (p.freq < lo) continue;
    if (p.freq > hi) break;
    if (p.mag > best) best = p.mag;
  }
  return best;
}

// A plucked string's 3rd, 5th and 7th harmonics land on *other* pitch classes (the fifth, the major third
// and the flat seventh). Left alone they make E minor look like E major (5th harmonics of three E strings
// spell G#) and E minor look like Em7 (7th harmonics spell D). A peak that sits where harmonic k of a
// lower, sounding note would be is discounted by `direct` × that note's level. Small microphones lose the
// fundamentals of the low strings, so for some harmonics the note's 2nd harmonic (at 2f/k) also counts as
// evidence, with the gentler `viaOctave` factor — gentler because that spot is also where a perfectly
// ordinary chord tone sits (a fifth above another chord tone).
const HARMONIC_DISCOUNT = [
  { k: 3, direct: 0.8, viaOctave: 0.45 },
  { k: 5, direct: 0.7, viaOctave: 0 },
  { k: 7, direct: 0.7, viaOctave: 0.4 },
  { k: 9, direct: 0.5, viaOctave: 0 },
];

/**
 * Chroma of a recording: 12 numbers (index = pitch class, 0 = C) normalised so the strongest is 1.
 * Returns all zeros for silence. Options: { a4 = 440 }.
 * The guitar's overall tuning offset (up to ±50 cents) is estimated and compensated, and each string may be
 * a further ~30 cents out without changing the result.
 */
export function computeChroma(buf, sampleRate, { a4 = 440 } = {}) {
  return analyzeSpectrum(buf, sampleRate, a4).chroma;
}

/** computeChroma plus the intermediate data (used by the listener to avoid a second FFT). */
export function analyzeSpectrum(buf, sampleRate, a4 = 440) {
  const chroma = new Float32Array(12);
  const spec = magnitudeSpectrum(buf, sampleRate);
  const peaks = findPeaks(spec, 72, 1700, 0.012);
  if (peaks.length === 0) return { chroma, spec, tuningCents: 0 };

  const weights = new Float64Array(peaks.length);
  const midis = new Float64Array(peaks.length);
  let sx = 0;
  let sy = 0;
  for (let j = 0; j < peaks.length; j++) {
    const p = peaks[j];
    let m = p.mag;
    for (const { k, direct, viaOctave } of HARMONIC_DISCOUNT) {
      const f0 = p.freq / k;
      // Stiff strings push harmonics slightly sharp, so look a little below the exact division too.
      let discount = direct * peakNear(peaks, f0 * 0.997, 35, j);
      if (viaOctave > 0) discount = Math.max(discount, viaOctave * peakNear(peaks, 2 * f0 * 0.998, 35, j));
      m -= discount;
      if (m <= 0) break;
    }
    if (m <= 0) continue;
    // Fundamentals of every fretted note in the first positions lie below ~700 Hz; above that the spectrum
    // is almost all harmonics, which add little information, so they count for less.
    const fw = p.freq < 500 ? 1 : Math.max(0.25, 500 / p.freq);
    const w = Math.pow(m, 0.75) * fw;
    weights[j] = w;
    const midi = 69 + 12 * Math.log2(p.freq / a4);
    midis[j] = midi;
    const dev = (midi - Math.round(midi)) * TWO_PI; // deviation from the nearest semitone as an angle
    sx += w * Math.cos(dev);
    sy += w * Math.sin(dev);
  }
  const tuning = Math.atan2(sy, sx) / TWO_PI; // semitones, -0.5..0.5

  let top = 0;
  for (let j = 0; j < peaks.length; j++) {
    if (weights[j] <= 0) continue;
    const corrected = midis[j] - tuning;
    const nearest = Math.round(corrected);
    const dev = Math.abs(corrected - nearest); // 0..0.5 semitones
    const closeness = dev <= 0.3 ? 1 : 1 - (dev - 0.3) * 3; // full credit within 30 cents, 0.4 at a quarter-tone
    const pc = ((nearest % 12) + 12) % 12;
    chroma[pc] += weights[j] * closeness;
    if (chroma[pc] > top) top = chroma[pc];
  }
  if (top > 0) for (let i = 0; i < 12; i++) chroma[i] /= top;
  return { chroma, spec, tuningCents: tuning * 100 };
}

// ------------------------------------------------------------------------------------------ chord scoring

const PRESENT_LEVEL = 0.3; // a chord tone at 30% of the loudest pitch class counts as fully present

/**
 * How well a chroma matches a chord given as pitch classes: 0..1, higher is better.
 * The score rewards energy inside the chord, punishes energy outside it, and punishes chord tones that
 * are missing (so E–B alone scores lower for "E minor" than E–G–B does).
 */
export function scoreChord(chroma, pitchClasses) {
  if (!chroma || !pitchClasses || pitchClasses.length === 0) return 0;
  const inChord = new Uint8Array(12);
  for (const pc of pitchClasses) inChord[((Math.round(pc) % 12) + 12) % 12] = 1;
  let sumIn = 0;
  let sumOut = 0;
  let logCover = 0;
  let tones = 0;
  for (let pc = 0; pc < 12; pc++) {
    const v = Math.max(0, chroma[pc] || 0);
    if (inChord[pc]) {
      sumIn += v;
      tones++;
      logCover += Math.log(Math.max(0.05, Math.min(1, v / PRESENT_LEVEL)));
    } else {
      sumOut += v;
    }
  }
  const total = sumIn + sumOut;
  if (total <= 0 || tones === 0) return 0;
  const purity = sumIn / (sumIn + 1.5 * sumOut);
  const coverage = Math.exp(logCover / tones); // geometric mean: one missing tone hurts a lot
  const score = purity * (0.2 + 0.8 * coverage);
  return Math.max(0, Math.min(1, score));
}

/**
 * Rank candidate chords against a chroma, best first.
 * candidates: [{ name, pcs:number[] }]. Ties go to the chord with fewer notes (the simpler explanation).
 */
export function rankChords(chroma, candidates) {
  const out = [];
  for (const c of candidates || []) {
    if (!c || !Array.isArray(c.pcs)) continue;
    out.push({ name: c.name, score: scoreChord(chroma, c.pcs), size: c.pcs.length });
  }
  out.sort((a, b) => b.score - a.score || a.size - b.size);
  return out.map(({ name, score }) => ({ name, score }));
}

// --------------------------------------------------------------------------------------- string presence

const MAX_PARTIAL_HZ = 2600;
const MAX_PARTIALS = 10;
const ENVELOPE_RANGE = 4; // the learned envelope may differ from 1/k by at most this factor
const QUIET_LEVEL = 0.16; // below this fraction of a typical string's level, a string is reported as not present
const QUIET_LEVEL_SHADOWED = 0.08; // stricter bar for strings that have no partial to themselves
const SHADOW_VETO = 0.5; // …and they are never flagged while their own pitch is this loud relative to a typical string

/**
 * For a known chord shape, estimate how loudly each expected string is sounding.
 *
 * notes: [{ string, midi }] (for example from chordNotes(name, capo)).
 * Returns [{ string, midi, level, present, confident }] in the same order:
 *   level     0..1 relative to the loudest string in this strum
 *   present   false when the string seems to be missing or badly muted
 *   confident true when the string has at least one low partial that no other string of the shape produces,
 *             so its verdict rests on direct evidence. false for "shadowed" strings (everything they produce
 *             is also produced by a lower string, e.g. the high e of a C chord under the E on the D string):
 *             those are only reported missing when their own pitch is clearly weak as well, so a muted
 *             shadowed string is often NOT flagged. In tests every muted confident string is caught and
 *             about two thirds of all muted strings; a fully ringing chord is almost never accused.
 * Options: { a4 = 440, spectrum } — pass the object from magnitudeSpectrum to reuse an FFT.
 *
 * Method: the measured level at every partial frequency is explained as a non-negative mix of one
 * harmonic template per string (a small non-negative matrix factorisation with fixed templates), so a
 * partial shared by two strings is split between them according to what their other partials say.
 * This is a HINT: see the note at the top of this file.
 */
export function stringPresence(buf, sampleRate, notes, { a4 = 440, spectrum = null } = {}) {
  const list = Array.isArray(notes) ? notes.filter((n) => n && Number.isFinite(n.midi)) : [];
  if (list.length === 0) return [];
  const spec = spectrum || magnitudeSpectrum(buf, sampleRate);
  const { mags, binHz, lobeBins } = spec;
  const limit = Math.min(MAX_PARTIAL_HZ, sampleRate * 0.45);

  // 1. Every partial of every expected string.
  const partials = [];
  list.forEach((note, j) => {
    const f0 = a4 * Math.pow(2, (note.midi - 69) / 12);
    for (let k = 1; k <= MAX_PARTIALS; k++) {
      const f = f0 * k;
      if (f > limit) break;
      partials.push({ j, k, f });
    }
  });
  partials.sort((a, b) => a.f - b.f);

  // 2. Partials closer together than the analysis can separate become one measurement point.
  const points = [];
  for (const p of partials) {
    const last = points[points.length - 1];
    const sep = Math.max(p.f * (Math.pow(2, 45 / 1200) - 1), lobeBins * 0.75 * binHz);
    if (last && p.f - last.hi <= sep) {
      last.hi = p.f;
      last.members.push(p);
    } else {
      points.push({ lo: p.f, hi: p.f, members: [p] });
    }
  }

  // 3. Measure each point: the strongest bin within ±35 cents (at least ±1 bin; stiff strings run sharp).
  let floorSum = 0;
  let floorCount = 0;
  for (let i = Math.floor(80 / binHz); i < Math.min(mags.length, Math.ceil(limit / binHz)); i++) {
    floorSum += mags[i];
    floorCount++;
  }
  const meanLevel = floorCount ? floorSum / floorCount : 0;
  const measured = new Float64Array(points.length);
  let strongest = 0;
  for (let p = 0; p < points.length; p++) {
    const pt = points[p];
    const lo = Math.max(1, Math.floor((pt.lo * Math.pow(2, -35 / 1200)) / binHz - 0.5));
    const hi = Math.min(mags.length - 1, Math.ceil((pt.hi * Math.pow(2, 45 / 1200)) / binHz + 0.5));
    let m = 0;
    for (let i = lo; i <= hi; i++) if (mags[i] > m) m = mags[i];
    measured[p] = m;
    if (m > strongest) strongest = m;
  }
  if (strongest < 1e-5 || strongest < meanLevel * 6) {
    // Silence or featureless noise: nothing can be said, so nothing is flagged.
    return list.map((n) => ({ string: n.string, midi: n.midi, level: 0, present: false, confident: false }));
  }

  // 4. Model: string j contributes a[j]·h[k] at its k-th partial. The harmonic envelope h is shared by all
  //    strings and LEARNED from this recording (it starts at 1/k), because how fast partials fall away
  //    depends on the guitar, the pick, the room and above all the microphone.
  const J = list.length;
  const P = points.length;
  const own = new Uint8Array(J); // does the string have a measurement point to itself among its first 4 partials?
  for (let p = 0; p < P; p++) {
    const strings = new Set(points[p].members.map((m) => m.j));
    if (strings.size === 1) for (const m of points[p].members) if (m.k <= 4) own[m.j] = 1;
  }
  const prior = new Float64Array(MAX_PARTIALS + 1);
  const h = new Float64Array(MAX_PARTIALS + 1);
  for (let k = 1; k <= MAX_PARTIALS; k++) h[k] = prior[k] = 1 / k;
  const a = new Float64Array(J).fill(strongest);
  const model = new Float64Array(P);
  const numA = new Float64Array(J);
  const denA = new Float64Array(J);
  const numH = new Float64Array(MAX_PARTIALS + 1);
  const denH = new Float64Array(MAX_PARTIALS + 1);
  const predict = () => {
    for (let p = 0; p < P; p++) {
      let s = 1e-9;
      for (const m of points[p].members) s += a[m.j] * h[m.k];
      model[p] = s;
    }
  };
  // 5. Non-negative fit: alternating multiplicative updates (KL divergence) for the levels and the envelope.
  for (let iter = 0; iter < 60; iter++) {
    predict();
    numA.fill(0);
    denA.fill(0);
    for (let p = 0; p < P; p++) {
      const r = measured[p] / model[p];
      for (const m of points[p].members) {
        numA[m.j] += h[m.k] * r;
        denA[m.j] += h[m.k];
      }
    }
    for (let j = 0; j < J; j++) if (denA[j] > 0) a[j] *= numA[j] / denA[j];
    if (iter < 5) continue; // let the levels settle against the prior before bending the envelope
    predict();
    numH.fill(0);
    denH.fill(0);
    for (let p = 0; p < P; p++) {
      const r = measured[p] / model[p];
      for (const m of points[p].members) {
        numH[m.k] += a[m.j] * r;
        denH[m.k] += a[m.j];
      }
    }
    for (let k = 2; k <= MAX_PARTIALS; k++) {
      if (denH[k] <= 0) continue;
      const next = h[k] * (numH[k] / denH[k]);
      h[k] = Math.max(prior[k] / ENVELOPE_RANGE, Math.min(prior[k] * ENVELOPE_RANGE, next));
    }
    const h1 = denH[1] > 0 ? numH[1] / denH[1] : 1;
    if (h1 > 0) for (let j = 0; j < J; j++) a[j] *= h1; // keep h[1] = 1 by moving its scale into the levels
  }

  // Levels are quoted against a typical string of this strum (the median), not the loudest, so one booming
  // bass string does not make every other string look quiet.
  const sorted = Array.from(a).sort((x, y) => x - y);
  const ref = sorted[Math.floor(J / 2)] || sorted[J - 1];

  // What was actually measured at each string's fundamental frequency (its own sound plus anything a lower
  // string put there). A "shadowed" string is only reported missing when this is low as well: plenty of
  // energy at a string's own pitch is never called a dead string, whatever the fit thinks.
  const atFundamental = new Float64Array(J);
  for (let p = 0; p < P; p++) for (const m of points[p].members) if (m.k === 1) atFundamental[m.j] = measured[p];
  const fundamentals = Array.from(atFundamental).sort((x, y) => x - y);
  const typicalFundamental = fundamentals[Math.floor(J / 2)] || fundamentals[J - 1];

  return list.map((n, idx) => {
    const level = ref > 0 ? Math.min(1, a[idx] / ref) : 0;
    const confident = own[idx] === 1;
    let present = level >= (confident ? QUIET_LEVEL : QUIET_LEVEL_SHADOWED);
    if (!present && !confident && atFundamental[idx] >= SHADOW_VETO * typicalFundamental) present = true;
    return { string: n.string, midi: n.midi, level, present, confident };
  });
}

// ------------------------------------------------------------------------------------- the chord verdict

export const MATCH_SCORE = 0.55; // the expected chord must score at least this…
export const MATCH_MARGIN = 0.07; // …and no different chord may beat it by more than this
const EXTRA_TONE_CHROMA = 0.27; // the tone a bigger chord adds is "there" at this share of the loudest pitch class…
const EXTRA_TONE_LEVEL = 0.29; // …or when the string that carries it sounds at this level of a typical string
const EXTRA_TONE_CLEAR_CHROMA = 0.3; // "clearly there" (enough to say a plain chord was played as its seventh):
const EXTRA_TONE_CLEAR_LEVEL = 0.5; // both of these at once
const EXTRA_TONE_ABSENT_CHROMA = 0.15; // "not there": below this
const CARRIER_MIN_MIDI = 64; // E4
const BEST_FIT_SCORE = 0.45; // when nothing fits better than the expected chord, this much fit is enough
const SUBSET_SCORE = 0.4; // the expected chord must still be a plausible reading of the sound

function pcOfMidi(midi) {
  return ((Math.round(midi) % 12) + 12) % 12;
}

/** The pitch classes `big` has and `small` lacks, when small ⊂ big strictly; otherwise null. */
export function extraTones(small, big) {
  if (!small || !big || big.length <= small.length) return null;
  const inBig = new Set(big.map(pcOfMidi));
  const inSmall = new Set(small.map(pcOfMidi));
  for (const pc of inSmall) if (!inBig.has(pc)) return null;
  const extra = [...inBig].filter((pc) => !inSmall.has(pc));
  return extra.length ? extra : null;
}

/**
 * How loudly the strings of a shape that carry the given pitch classes sound (0..1), from stringPresence().
 * Only strings from the high E upwards are asked: lower down, a note a semitone away (the B of an E minor
 * chord against the C of a C major 7) is too close in pitch to tell apart in a fifth of a second, and its
 * energy would be read as the string in question. → null when no such string carries the tone.
 */
function carrierLevel(strings, pcs) {
  let level = null;
  for (const s of strings) {
    if (s.midi < CARRIER_MIN_MIDI || !pcs.includes(pcOfMidi(s.midi))) continue;
    if (level === null || s.level > level) level = s.level;
  }
  return level;
}

/**
 * Is the sound in `buf` the expected chord?  The one place the app decides that.
 *
 *   expected  { name, pcs, notes }   notes = [{ string, midi }] of the expected shape (chordNotes)
 *   pool      [{ name, pcs, notes? }] the chords it could be instead (the expected one need not be in it)
 *   options   { a4 = 440 }
 *
 * → { score, matched, best: { name, score }, strings, sure }
 *   score    0..1 fit of the sound with the expected chord
 *   matched  the expected chord fits (≥ MATCH_SCORE) and no different chord fits clearly better, or it is
 *            itself the best fit of all with a fair score
 *   best     the best-fitting chord of expected + pool
 *   strings  stringPresence() for the expected shape
 *   sure     true when the verdict was decided on the one tone that tells two chords apart (below), so a
 *            caller should not second-guess it with looser rules of its own
 *
 * Chords inside chords. G7 is G plus one more note; in a full strum that one note (a single string against
 * five) moves the overall fit so little that a perfectly good G7 often scores below plain G. Comparing
 * whole-chord scores is the wrong question there. When the rival's notes are a strict subset of the
 * expected chord's, or the other way round, the verdict rests on the distinguishing tone alone:
 *   * expected G7, rival G: G7 it is, if the extra tone is there at all (in the chroma, or as the level of
 *     the string that carries it); G if it is not.
 *   * expected G, rival G7: G7 when the extra tone is clearly there by both measures; G when G7 only fits
 *     better on a tone that is absent; in between, the ordinary comparison of scores decides.
 */
export function judgeChord(buf, sampleRate, expected, pool = [], { a4 = 440 } = {}) {
  const { chroma, spec } = analyzeSpectrum(buf, sampleRate, a4);
  const score = scoreChord(chroma, expected.pcs);
  const ranked = rankChords(chroma, [{ name: expected.name, pcs: expected.pcs }, ...pool.filter((c) => c && c.name !== expected.name)]);
  let best = ranked[0] || { name: expected.name, score };
  const strings = stringPresence(buf, sampleRate, expected.notes || [], { a4, spectrum: spec });
  let matched = score >= MATCH_SCORE && (best.name === expected.name || best.score - score <= MATCH_MARGIN);
  // Nothing fits better than the wanted chord: its score is only held down by what was still ringing.
  if (!matched && best.name === expected.name && score >= BEST_FIT_SCORE) matched = true;
  let sure = false;

  const byName = new Map(pool.filter(Boolean).map((c) => [c.name, c]));
  // Rivals that are the same chord with one tone fewer or more, best first.
  for (const r of ranked) {
    if (r.name === expected.name) continue;
    const rival = byName.get(r.name);
    if (!rival) continue;
    const added = extraTones(rival.pcs, expected.pcs); // expected = rival + tones
    const more = added ? null : extraTones(expected.pcs, rival.pcs); // rival = expected + tones
    if (!added && !more) continue;
    if (added) {
      // Only worth asking when the smaller chord is what stands in the way.
      if (r.score < SUBSET_SCORE || (matched && best.name === expected.name)) break;
      if (best.name !== expected.name && best.name !== r.name) break; // something else entirely fits best
      const inChroma = Math.max(...added.map((pc) => chroma[pc]));
      const onString = carrierLevel(strings, added);
      sure = true;
      matched = score >= SUBSET_SCORE && (inChroma >= EXTRA_TONE_CHROMA || (onString !== null && onString >= EXTRA_TONE_LEVEL));
      if (matched) best = { name: expected.name, score };
      else best = { name: r.name, score: r.score };
      break;
    }
    // The rival has a tone the expected chord lacks: is that tone clearly sounding?
    if (r.score < SUBSET_SCORE) continue;
    const inChroma = Math.max(...more.map((pc) => chroma[pc]));
    const rivalStrings = rival.notes ? stringPresence(buf, sampleRate, rival.notes, { a4, spectrum: spec }) : [];
    const onString = carrierLevel(rivalStrings, more);
    const clearly = inChroma >= EXTRA_TONE_CLEAR_CHROMA && (onString === null || onString >= EXTRA_TONE_CLEAR_LEVEL);
    if (clearly) {
      sure = true;
      matched = false;
      best = { name: r.name, score: Math.max(r.score, score) };
      break;
    }
    if (best.name === r.name && inChroma < EXTRA_TONE_ABSENT_CHROMA) {
      // It only "wins" on a tone that is not there: the expected chord stands.
      const next = ranked.find((x) => x.name !== r.name && x.name !== expected.name);
      if (score >= MATCH_SCORE - 0.1 && (!next || next.score - score <= MATCH_MARGIN)) {
        sure = true;
        matched = true;
        best = { name: expected.name, score };
        break;
      }
    }
  }
  return { score, matched, best: { name: best.name, score: best.score }, strings, sure };
}
