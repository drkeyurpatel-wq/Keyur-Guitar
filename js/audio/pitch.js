// Single-note pitch detection for guitar (pure: no DOM, no WebAudio, runs in node).
//
// Method: the McLeod Pitch Method (normalised square difference function, NSDF) computed with an FFT.
// It measures how well the wave repeats after a delay, so it does not need the fundamental to be present:
// a low E through a phone microphone (82 Hz almost absent, harmonics strong) still repeats every 12.1 ms.
//
// Guards against the classic guitar failures:
//   * octave-up errors (strong 2nd harmonic)  → a peak at half the period is accepted only when it is
//     nearly as high as the highest peak, which needs the odd harmonics to be almost absent;
//   * octave-down errors (the wave also repeats after two periods) → the earliest strong peak always wins;
//   * decaying notes → the NSDF is normalised by the energy in the two compared stretches;
//   * coarse resolution for high notes → the period is refined from later repeats of the peak (the delay of
//     the 4th repeat divided by 4 is four times as precise).
//
// Give it enough signal: at least ~3 periods of the lowest note. 4096 samples at 44.1/48 kHz covers the low
// E (7 periods) comfortably; 2048 samples is fine from about 150 Hz upwards.

import { fft, nextPow2 } from './chroma.js';

const scratch = new Map();
function buffersFor(size) {
  let s = scratch.get(size);
  if (!s) {
    s = { re: new Float64Array(size), im: new Float64Array(size) };
    if (scratch.size > 6) scratch.clear();
    scratch.set(size, s);
  }
  return s;
}

/**
 * detectPitch(buf, sampleRate, options) → { freq, clarity, rms } | null
 *
 *   minFreq   lowest pitch to report, Hz (default 70)
 *   maxFreq   highest pitch to report, Hz (default 1200)
 *   threshold minimum clarity (0..1) for a result; below it the sound is treated as noise (default 0.5)
 *   minRms    RMS level below which the buffer is treated as silence (default 0.0008 ≈ -62 dBFS)
 *
 * clarity is the height of the chosen NSDF peak: ~0.95+ for a cleanly ringing string, 0.8–0.9 for a
 * buzzy or fading one, below 0.6 for chords and noise. rms is the level of the buffer (DC removed).
 */
export function detectPitch(buf, sampleRate, { minFreq = 70, maxFreq = 1200, threshold = 0.5, minRms = 0.0008 } = {}) {
  const n = buf ? buf.length : 0;
  if (n < 64 || !(sampleRate > 0)) return null;

  let mean = 0;
  for (let i = 0; i < n; i++) mean += buf[i];
  mean /= n;

  const size = nextPow2(2 * n);
  const { re, im } = buffersFor(size);
  let energy = 0;
  for (let i = 0; i < n; i++) {
    const v = buf[i] - mean;
    re[i] = v;
    energy += v * v;
  }
  const rms = Math.sqrt(energy / n);
  if (!(rms >= minRms)) return null;
  re.fill(0, n);
  im.fill(0);

  // Autocorrelation by Wiener–Khinchin: inverse FFT of the power spectrum.
  fft(re, im);
  for (let i = 0; i < size; i++) {
    re[i] = re[i] * re[i] + im[i] * im[i];
    im[i] = 0;
  }
  fft(re, im, true);

  // NSDF(tau) = 2·r(tau) / m(tau), m(tau) = sum of squares of both compared stretches.
  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(sampleRate / minFreq) + 2);
  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  if (maxLag <= minLag + 2) return null;
  // Later repeats of the period are used to refine the estimate, so compute a little further than maxLag.
  const lastLag = Math.min(n - 2, Math.max(maxLag, Math.floor(n * 0.6)));
  const nsdf = re; // reuse: overwrite r(tau) in place
  let m = 2 * energy;
  nsdf[0] = 1;
  for (let tau = 1; tau <= lastLag; tau++) {
    const head = buf[tau - 1] - mean;
    const tail = buf[n - tau] - mean;
    m -= head * head + tail * tail;
    nsdf[tau] = m > 1e-12 ? (2 * re[tau]) / m : 0;
  }

  // Key maxima: the highest point of each positive lobe after the first downward zero crossing.
  let tau = 1;
  while (tau <= maxLag && nsdf[tau] > 0) tau++;
  const peaks = [];
  let highest = 0;
  while (tau <= maxLag) {
    while (tau <= maxLag && nsdf[tau] <= 0) tau++;
    let best = -1;
    let bestVal = 0;
    while (tau <= maxLag && nsdf[tau] > 0) {
      if (nsdf[tau] > bestVal && nsdf[tau] >= nsdf[tau - 1] && nsdf[tau] >= nsdf[tau + 1]) {
        bestVal = nsdf[tau];
        best = tau;
      }
      tau++;
    }
    // A lobe cut off by the end of the search range has no trustworthy maximum.
    // Peaks shorter than minLag are kept on purpose: if one of them wins, the sound is higher than maxFreq
    // and must be rejected rather than reported an octave or two too low.
    if (best > 0 && best < maxLag) {
      peaks.push(best);
      if (bestVal > highest) highest = bestVal;
    }
  }
  if (peaks.length === 0 || highest < threshold) return null;

  // First peak that is nearly as high as the highest: the shortest delay that repeats the wave well.
  const cutoff = highest * 0.9;
  let chosen = peaks[0];
  for (const p of peaks) {
    if (nsdf[p] >= cutoff) {
      chosen = p;
      break;
    }
  }

  if (chosen < minLag) return null;

  let [lag, clarity] = refinePeak(nsdf, chosen);

  // Refine from later repeats of the same peak (k periods later, divided by k).
  for (let k = 2; k <= 8; k++) {
    const centre = Math.round(lag * k);
    if (centre + 2 > lastLag) break;
    let top = centre;
    for (let i = centre - 2; i <= centre + 2; i++) if (nsdf[i] > nsdf[top]) top = i;
    if (top === centre - 2 || top === centre + 2) break; // drifted: the peak is not where a repeat should be
    if (nsdf[top] < clarity * 0.85) break;
    const [l] = refinePeak(nsdf, top);
    lag = l / k;
  }

  const freq = sampleRate / lag;
  if (!(freq >= minFreq && freq <= maxFreq)) return null;
  return { freq, clarity: Math.max(0, Math.min(1, clarity)), rms };
}

/** Parabolic interpolation around a sampled maximum → [exact position, exact height]. */
function refinePeak(arr, i) {
  const a = arr[i - 1];
  const b = arr[i];
  const c = arr[i + 1];
  const denom = a - 2 * b + c;
  if (!(denom < 0)) return [i, b];
  const shift = Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom));
  return [i + shift, b - 0.25 * (a - c) * shift];
}
