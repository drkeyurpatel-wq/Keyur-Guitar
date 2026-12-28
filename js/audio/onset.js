// Onset (attack) detection for plucked notes and strums (pure: no DOM, no WebAudio, runs in node).
//
// Feed it consecutive chunks of audio; it answers "did a new note or strum start in this chunk?".
//
// How it works: a short spectrum is taken every ~6 ms. Each frequency bin is compared (in dB) with the
// loudest it has been over the last ~45 ms, and the rises are averaged into two numbers, the "spectral
// flux" of
//   * the tonal range (90 Hz – 5 kHz), counting only the bins that matter in this frame, and
//   * the "air" range (2.5 – 9 kHz), where a pick or a nail clicks and ringing strings have little left.
// An attack is a frame where either number stands clearly above what it usually is between attacks.
//
// Why per bin: a strum on top of a chord that is still ringing hardly changes the total energy, and in a
// room with a fan, traffic or talking the broadband hiss hides the bright click of the pick. But the new
// strum still lifts the partials of the strings it touches, and each partial sits in one narrow bin where
// the room's noise is tiny. Every bin has its own noise floor; a bin that holds only room noise adds
// nothing. (The detector this replaces compared the energy of two broad bands and lost most re-strums at
// 20 dB signal-to-noise.)
//
// What must not fire:
//   * A ringing chord flutters as its partials beat against each other: few bins at a time, and a bin
//     counts no further down than 12 dB below its own recent peak, so the average stays small.
//   * A finger brushing a string while a chord rings: an attack much duller than the last ones is ignored
//     unless it is unmistakable.
//   * Sound being cut off (a hand damping the strings) smears across the spectrum for a moment.
//   * Steady room noise, and a room that gets noisier.
//
// One strum = one onset: the strings of a strum arrive 5–40 ms apart. After the first string fires the
// detector, further rises that follow within `strumGapMs` of the previous one are the next strings of the
// same strum (for at most `strumMaxMs`), reported as `more`. Strings plucked further apart than that are an
// arpeggio and report one onset per string. A learner dragging the pick slowly across a chord needs a
// longer gap than a melody allows; the caller, who knows whether a chord chart or a melody is being played,
// sets it with configure().

import { fft } from './chroma.js';

const FLOOR_DB = -140;
const FRAME_SECONDS = 0.0232; // analysis window (1024 samples at 44.1 kHz); a new frame every quarter of it
const LOW_HZ = 90;
const TONAL_HIGH_HZ = 5000;
const AIR_LOW_HZ = 2500;
const AIR_HIGH_HZ = 9000;
const LOOKBACK_SECONDS = 0.046; // a bin must rise above the loudest it has been for this long
const NOISE_MARGIN_DB = 15; // a bin counts from this far above its noise floor
const NOISE_UP_DB_S = 2; // the noise floor follows a noisier room slowly…
const NOISE_DOWN = 0.06; // …a quieter moment quickly (fraction of the gap per frame)…
const NOISE_CLIMB_DB = 10; // …and never climbs further than this above the quietest it has been
const PEAK_DEPTH_DB = 12; // a bin counts no further down than this below its recent peak
const PEAK_RELEASE_DB_S = 14;
const BIN_CAP_DB = 24; // one bin never adds more than this (a click out of silence)
const WEIGHT_TOP_DB = 40; // tonal bins this far below the frame's strongest bin do not count…
const WEIGHT_RANGE_DB = 20; // …and count fully from this much higher
const TONAL_RISE_DB = 0.45; // mean rise that makes an attack at sensitivity 1
const AIR_RISE_DB = 0.6;
const STRONG_RISE_DB = 2.6; // a tonal rise this clear counts however dull it is next to the last attacks
const BACKGROUND_FACTOR = 2.7; // an attack is this many times the usual flux between attacks
const BACKGROUND_STEP = 0.002;
const FULL_STRENGTH_DB = 20; // mean rise that maps to strength 1
const GATE_RMS = 0.003; // absolute level below which nothing is an attack
const ROOM_MARGIN_DB = 5; // an attack lifts the overall level at least this far above the room's own noise
const FALLING = 0.3; // the newest sound has less than this share of the energy of 17 ms ago: being cut off
const NEAR_FULL_DB = 9; // "near the recent peak" for the overall level (which must also be rising)…
const NEAR_BRIGHT_DB = 9.5; // …and for the brightness
const FULL_RISE_DB = 3;
const FULL_RELEASE_DB_S = 12;
const BRIGHT_RELEASE_DB_S = 8;
const WARM_UP_SECONDS = 0.2; // learn the room before reporting anything

function toDb(power) {
  return power > 1e-14 ? 10 * Math.log10(power) : FLOOR_DB;
}

const layouts = new Map();

/** Everything that depends only on the sample rate: frame and hop size, window, which bins are used. */
function layoutFor(sampleRate) {
  let layout = layouts.get(sampleRate);
  if (layout) return layout;
  const size = Math.pow(2, Math.max(6, Math.round(Math.log2(sampleRate * FRAME_SECONDS))));
  const hop = Math.max(16, Math.round(size / 4));
  const window = new Float64Array(size);
  let windowPower = 0;
  for (let i = 0; i < size; i++) {
    window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / size);
    windowPower += window[i] * window[i];
  }
  const binHz = sampleRate / size;
  const first = Math.max(1, Math.round(LOW_HZ / binHz));
  const top = Math.min(size / 2 - 1, Math.round(Math.min(AIR_HIGH_HZ, sampleRate * 0.45) / binHz));
  layout = {
    size,
    hop,
    window,
    scale: (2 / windowPower) * (2 / windowPower),
    first,
    bins: top - first + 1,
    tonal: Math.min(top, Math.round(TONAL_HIGH_HZ / binHz)) - first + 1, // bins [0, tonal) are the tonal range
    air: Math.min(top, Math.round(AIR_LOW_HZ / binHz)) - first, // bins [air, bins) are the air range
    lookback: Math.max(2, Math.round(LOOKBACK_SECONDS / (hop / sampleRate))),
    warmFrames: Math.round(WARM_UP_SECONDS / (hop / sampleRate)),
  };
  layouts.set(sampleRate, layout);
  return layout;
}

/**
 * createOnsetDetector(options) → { process(buf, sampleRate, timeSec), configure(options), reset() }
 *
 *   sensitivity   1 = default. Higher values (up to ~3) react to softer attacks and quieter playing; lower
 *                 values (down to ~0.4) need a firmer attack. It scales the required rise and the level gates.
 *   minIntervalMs shortest time between two reported onsets (default 70 ms: sixteenth notes up to ~210 bpm)
 *   strumGapMs    strings that follow each other within this long are one strum (default 45 ms: right for
 *                 melodies and brisk strums; a chord chart played by a beginner wants ~100 ms)
 *   strumMaxMs    …and one strum never lasts longer than this (default 250 ms)
 *
 * process(buf, sampleRate, timeSec) → { onset, strength, time, more, moreTime }
 *   buf       the next chunk of samples (any length; the result does not depend on how the audio is cut up)
 *   timeSec   the time of the first sample of the chunk, on any clock you like
 *   onset     true when an attack started in this chunk
 *   strength  0..1, how big the rise was (≈ how hard the attack was relative to what was ringing)
 *   time      the time of the attack on the caller's clock, to within ~10 ms (only meaningful when onset)
 *   more      true when a further string of the strum that was already reported arrived in this chunk
 *   moreTime  when it arrived (only meaningful when more)
 *
 * The first 0.2 s after creation or reset() are used to learn the room; nothing is reported in them.
 * configure({ sensitivity, minIntervalMs, strumGapMs, strumMaxMs }) changes any of the options while running.
 */
export function createOnsetDetector(options = {}) {
  let tonalDb = TONAL_RISE_DB;
  let airDb = AIR_RISE_DB;
  let strongDb = STRONG_RISE_DB;
  let gateRms = GATE_RMS;
  let nearFull = NEAR_FULL_DB;
  let nearBright = NEAR_BRIGHT_DB;
  let minInterval = 0.07;
  let strumGap = 0.045;
  let strumMax = 0.25;

  function configure({ sensitivity, minIntervalMs, strumGapMs, strumMaxMs } = {}) {
    if (sensitivity !== undefined) {
      const sens = Math.max(0.2, Math.min(4, Number(sensitivity) || 1));
      tonalDb = TONAL_RISE_DB / sens;
      airDb = AIR_RISE_DB / sens;
      strongDb = STRONG_RISE_DB / sens;
      gateRms = GATE_RMS / sens;
      nearFull = NEAR_FULL_DB + 3 * (sens - 1);
      nearBright = NEAR_BRIGHT_DB * sens;
    }
    if (Number.isFinite(minIntervalMs)) minInterval = Math.max(0, minIntervalMs) / 1000;
    if (Number.isFinite(strumGapMs)) strumGap = Math.max(0.01, Math.min(0.2, strumGapMs / 1000));
    if (Number.isFinite(strumMaxMs)) strumMax = Math.max(0.05, Math.min(1, strumMaxMs / 1000));
  }
  configure(options || {});

  let layout = null;
  let rate = 0;
  let recent = null; // the last `size` samples in order, oldest first
  let filled = 0; // samples in `recent` since the last reset (capped at size)
  let sinceFrame = 0; // samples received since the last analysis frame
  let re = null;
  let im = null;
  let levels = null; // per bin, this frame (dB)
  let history = null; // per bin, the last `lookback` frames
  let historyPos = 0;
  let noise = null; // per bin: noise floor (dB), a smoothed level, and the lowest that has been
  let smooth = null;
  let lowest = null;
  let peak = null; // per bin: recent peak, slowly released
  let frames = 0;
  const energies = [0, 0, 0, 0]; // energy of the newest sound in the last four frames
  const recentFull = new Array(8).fill(FLOOR_DB);
  const room = { noise: FLOOR_DB, lowest: FLOOR_DB, fullPeak: FLOOR_DB, brightPeak: FLOOR_DB };
  let tonalBackground = 0; // the usual flux between attacks…
  let airBackground = 0; // …and the same for the air range
  let groupStart = -Infinity; // time of the last reported onset
  let lastJump = -Infinity; // time of the last rise that belongs to that onset's strum
  let expected = null; // the time the next sample should carry, to notice gaps

  function setup(sampleRate) {
    rate = sampleRate;
    layout = layoutFor(sampleRate);
    recent = new Float32Array(layout.size);
    re = new Float64Array(layout.size);
    im = new Float64Array(layout.size);
    levels = new Float64Array(layout.bins);
    history = new Float64Array(layout.bins * layout.lookback);
    noise = new Float64Array(layout.bins);
    smooth = new Float64Array(layout.bins);
    lowest = new Float64Array(layout.bins);
    peak = new Float64Array(layout.bins);
    clear();
  }

  function clear() {
    if (recent) recent.fill(0);
    filled = 0;
    sinceFrame = 0;
    if (history) history.fill(FLOOR_DB);
    historyPos = 0;
    if (noise) noise.fill(FLOOR_DB);
    if (peak) peak.fill(FLOOR_DB);
    frames = 0;
    energies.fill(0);
    recentFull.fill(FLOOR_DB);
    room.noise = FLOOR_DB;
    room.lowest = FLOOR_DB;
    room.fullPeak = FLOOR_DB;
    room.brightPeak = FLOOR_DB;
    tonalBackground = 0;
    airBackground = 0;
    groupStart = -Infinity;
    lastJump = -Infinity;
    expected = null;
  }

  /** Analyse the newest `size` samples: the two flux measures (mean dB rise) and the gates. */
  function frame() {
    const { size, hop, window, scale, first, bins, tonal, air, lookback } = layout;
    const dt = hop / rate;

    // Time domain, newest two hops: overall energy and brightness (energy of the first difference).
    const tail = size - 2 * hop;
    let full = 0;
    let bright = 0;
    let prev = recent[tail - 1];
    for (let i = 0; i < size; i++) {
      const x = recent[i];
      re[i] = x * window[i];
      im[i] = 0;
      if (i >= tail) {
        const d = x - prev;
        full += x * x;
        bright += d * d;
        prev = x;
      }
    }
    full /= 2 * hop;
    bright /= 2 * hop;
    fft(re, im);

    let top = FLOOR_DB; // the strongest tonal bin of this frame
    for (let b = 0; b < bins; b++) {
      const k = first + b;
      const db = toDb((re[k] * re[k] + im[k] * im[k]) * scale);
      levels[b] = db;
      if (b < tonal && db > top) top = db;
    }
    let tonalFlux = 0;
    let weight = 0;
    let airFlux = 0;
    const slot = historyPos * bins;
    for (let b = 0; b < bins; b++) {
      const db = levels[b];
      // Noise floor: the level this bin sits at when nothing is played. It follows the bin down quickly and
      // up slowly, and never climbs far above the quietest the bin has been: a chord strummed for a minute
      // must not be mistaken for a noisy room.
      if (frames === 0) {
        noise[b] = db;
        smooth[b] = db;
        lowest[b] = db;
      } else {
        smooth[b] += (db - smooth[b]) * 0.1;
        if (smooth[b] < lowest[b]) lowest[b] = smooth[b];
        if (db < noise[b]) noise[b] += (db - noise[b]) * NOISE_DOWN;
        else noise[b] = Math.min(db, noise[b] + NOISE_UP_DB_S * dt, lowest[b] + NOISE_CLIMB_DB);
      }
      const held = peak[b] - PEAK_RELEASE_DB_S * dt;
      const floor = Math.max(noise[b] + NOISE_MARGIN_DB, held - PEAK_DEPTH_DB, -100);
      let ref = floor;
      for (let h = 0; h < lookback; h++) {
        const v = history[h * bins + b];
        if (v > ref) ref = v;
      }
      const rise = db > ref ? Math.min(BIN_CAP_DB, db - ref) : 0;
      if (b < tonal) {
        const w = Math.max(0, Math.min(1, (db - (top - WEIGHT_TOP_DB)) / WEIGHT_RANGE_DB));
        weight += w;
        tonalFlux += w * rise;
      }
      if (b >= air) airFlux += rise;
      history[slot + b] = db;
      peak[b] = db > held ? db : held;
    }
    historyPos = (historyPos + 1) % lookback;
    frames++;
    tonalFlux /= Math.max(weight, tonal * 0.15);
    airFlux /= bins - air;

    // Sound that is being cut off smears across the spectrum; that is not an attack.
    const falling = full < FALLING * energies[2];
    energies[3] = energies[2];
    energies[2] = energies[1];
    energies[1] = energies[0];
    energies[0] = full;
    // Two hops hold barely one cycle of the low E string, so their energy wobbles with the phase of the
    // wave; four overlapping stretches (~30 ms) do not.
    const fullDb = toDb((energies[0] + energies[1] + energies[2] + energies[3]) / 4);
    const brightDb = toDb(bright);

    // The room: an attack lifts the overall level clearly above the room's own noise.
    if (frames === 1) {
      room.noise = fullDb;
      room.lowest = fullDb;
    } else {
      if (fullDb < room.lowest) room.lowest = fullDb;
      if (fullDb < room.noise) room.noise += (fullDb - room.noise) * NOISE_DOWN;
      else room.noise = Math.min(fullDb, room.noise + NOISE_UP_DB_S * dt, room.lowest + NOISE_CLIMB_DB);
    }
    const loud = Math.sqrt(full) >= gateRms && fullDb >= room.noise + ROOM_MARGIN_DB;

    // "Near the recent peak": an attack far duller than the last ones (a finger brushing a string while a
    // chord rings) is not an attack. In a noisy room the noise itself holds the brightness up and this
    // gate stays open; the flux then decides alone.
    const fullPeak = room.fullPeak - FULL_RELEASE_DB_S * dt;
    const brightPeak = room.brightPeak - BRIGHT_RELEASE_DB_S * dt;
    let dip = fullDb;
    for (let h = 0; h < recentFull.length; h++) if (recentFull[h] < dip) dip = recentFull[h];
    recentFull[frames % recentFull.length] = fullDb;
    const near = (fullDb - dip >= FULL_RISE_DB && fullDb >= fullPeak - nearFull) || brightDb >= brightPeak - nearBright;
    room.fullPeak = Math.max(fullDb, fullPeak);
    room.brightPeak = Math.max(brightDb, brightPeak);

    return { tonal: falling ? 0 : tonalFlux, air: falling ? 0 : airFlux, loud, near };
  }

  function decide(f, time) {
    // How far each measure stands above what it needs (1 = exactly enough).
    const tonalNeed = Math.max(tonalDb, tonalBackground * BACKGROUND_FACTOR);
    const airNeed = Math.max(airDb, airBackground * BACKGROUND_FACTOR);
    const score = Math.max(f.tonal / tonalNeed, f.air / airNeed);
    const inGroup = time - groupStart < strumMax;
    const inStrum = inGroup && time - lastJump < strumGap;
    let out = null;
    if (inStrum || time - groupStart < minInterval) {
      // Still inside the strum that was already reported: this rise is just its next string.
      if (score >= 0.5 && inGroup) {
        if (time - lastJump > 0.012) out = { more: true, time };
        lastJump = time;
      }
    } else if (frames >= layout.warmFrames && f.loud && score >= 1 && (f.near || f.tonal >= Math.max(strongDb, tonalNeed * 2))) {
      groupStart = time;
      lastJump = time;
      out = { onset: true, time, rise: Math.max(f.tonal, f.air) };
    }
    // The backgrounds are a high quantile of each measure between attacks: they step up 9 times as far as
    // down, and faster while the room is being learned.
    if (time - lastJump > 0.08) {
      const step = BACKGROUND_STEP * (frames < layout.warmFrames ? 8 : 1);
      tonalBackground = Math.max(0, tonalBackground + (f.tonal > tonalBackground ? step * 9 : -step));
      airBackground = Math.max(0, airBackground + (f.air > airBackground ? step * 9 : -step));
    }
    return out;
  }

  return {
    process(buf, sampleRate, timeSec = 0) {
      const len = buf ? buf.length : 0;
      if (len === 0 || !(sampleRate > 0)) return { onset: false, strength: 0, time: timeSec };
      if (sampleRate !== rate) setup(sampleRate);
      const { size, hop, lookback } = layout;
      if (expected !== null && Math.abs(timeSec - expected) > 0.05) {
        // A gap or a jump in the clock: what is in the window no longer belongs together.
        clear();
      }
      expected = timeSec + len / sampleRate;
      const result = { onset: false, strength: 0, time: timeSec, more: false, moreTime: timeSec };
      // An attack is first seen when it enters the newer part of the window.
      const lag = (size * 0.35) / sampleRate;
      let i = 0;
      while (i < len) {
        // Take what is missing for the next frame (or what is left), shifting the window along.
        const take = Math.min(hop - sinceFrame, len - i);
        recent.copyWithin(0, take);
        recent.set(buf.subarray(i, i + take), size - take);
        i += take;
        sinceFrame += take;
        if (filled < size) filled = Math.min(size, filled + take);
        if (sinceFrame < hop) break;
        sinceFrame = 0;
        if (filled < size) continue; // not a whole window of sound yet
        const f = frame();
        if (frames <= lookback) continue; // nothing to compare with yet
        const found = decide(f, timeSec + i / sampleRate - lag);
        if (!found) continue;
        if (found.onset && !result.onset) {
          result.onset = true;
          result.time = found.time;
          result.strength = Math.max(0.05, Math.min(1, found.rise / FULL_STRENGTH_DB));
        } else if (found.more && !result.more && !result.onset) {
          result.more = true;
          result.moreTime = found.time;
        }
      }
      return result;
    },
    configure,
    reset() {
      clear();
    },
  };
}
