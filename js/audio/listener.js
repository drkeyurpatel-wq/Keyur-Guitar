// The high-level "ears" of the app: polls the microphone and reports what the player is doing.
//
//   const listener = createListener();
//   await listener.start();                       // from a tap/click; rejects with a readable Error
//   const off = listener.on('pitch', (p) => …);   // single notes
//   listener.on('onset', (o) => …);               // every pluck / strum (timing)
//   const verdict = listener.analyzeChord('Em');  // call ~150–350 ms after a strum's onset
//   listener.stop();
//
// Events
//   'pitch'   { time, freq, midi, nearestMidi, cents, clarity, rms, stable }
//             One per poll (~50 per second) while a clear single pitch is sounding. `midi` is fractional,
//             `cents` is the offset from `nearestMidi` (-50..50), `clarity` is 0..1 (trust ≥ 0.85 for a
//             cleanly played note; chords and noise are lower), `stable` is true when this reading agrees
//             with the previous one. A new note becomes visible about 30–60 ms after it is plucked: use
//             'onset' for timing and 'pitch' for which note it was.
//   'onset'   { time, strength }   a new attack; strength 0..1. Timing resolution ≈ 10 ms.
//   'strum-more' { time }          a further string of the strum that 'onset' already reported has arrived
//                                  (a chord is only complete, and worth analysing, after the last of these)
//   'level'   { rms }              once per poll, for input meters.
//   'silence' { time }             once, when the sound has died away for a quarter of a second.
//   'error'   { error }            the microphone went away while listening (unplugged, permission revoked).
//
// All `time` values are on the AudioContext clock (the same clock the synth and metronome are scheduled
// on) minus the input latency from Settings, i.e. they estimate when the sound was actually made.
//
// Honesty: single notes are reliable. Chord verdicts are a good approximation. The per-string results from
// analyzeChord are hints only — word them as "sounds quiet, check…", never as a certain fault.

import store from '../core/store.js';
import { CHORDS, chordNotes, chordPitchClasses, freqToMidi, getChord } from '../core/music.js';
import { getAudioContext } from './context.js';
import { mic } from './mic.js';
import { detectPitch } from './pitch.js';
import { judgeChord } from './chroma.js';
import { createOnsetDetector } from './onset.js';

const POLL_MS = 20;
const QUIET_RMS = 0.0025; // below this there is nothing to analyse

function settings() {
  try {
    return store.get().settings || {};
  } catch {
    return {};
  }
}

function inputLatency() {
  const ms = Number(settings().latencyMs);
  return Number.isFinite(ms) ? ms / 1000 : 0;
}

function tuningA4() {
  const a4 = Number(settings().a4);
  return a4 >= 400 && a4 <= 480 ? a4 : 440;
}

const RISE_WINDOW = 0.055; // seconds of sound compared on each side of an attack…
const RISE_GAP = 0.018; // …leaving out this much either side of the attack itself
const RISE_FLOOR = 1e-9; // power below this is silence (keeps the ratio of two silences at 0 dB)

/** Power of one frequency in buf[from, from + len) (Goertzel with a Hann window; amplitude² / 4 for a sine). */
function tonePower(buf, from, len, freq, sampleRate) {
  const w = (2 * Math.PI * freq) / sampleRate;
  const coeff = 2 * Math.cos(w);
  let s1 = 0;
  let s2 = 0;
  for (let i = 0; i < len; i++) {
    const hann = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / len);
    const s0 = buf[from + i] * hann + coeff * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
  return Math.max(0, power) / ((len / 2) * (len / 2));
}

function rmsOf(buf, from, to) {
  let sum = 0;
  for (let i = from; i < to; i++) sum += buf[i] * buf[i];
  return to > from ? Math.sqrt(sum / (to - from)) : 0;
}

// Candidate chords for "what did that sound like?", one entry per distinct set of notes, cached per capo.
const candidateCache = new Map();
function defaultCandidates(capo) {
  let list = candidateCache.get(capo);
  if (list) return list;
  list = [];
  const seen = new Set();
  for (const name of Object.keys(CHORDS)) {
    const pcs = chordPitchClasses(name, capo);
    if (!pcs || pcs.length === 0) continue;
    const key = [...pcs].sort((a, b) => a - b).join(',');
    if (seen.has(key)) continue; // e.g. Em and Em_easy sound the same notes
    seen.add(key);
    list.push({ name, pcs, notes: chordNotes(name, capo) });
  }
  candidateCache.set(capo, list);
  return list;
}

// The chords that are the expected chord plus one more note on the same root (E → E7, Emaj7; Am → Am7…):
// lifting or adding one finger turns one into the other, so they always compete.
const siblingCache = new Map();
function siblings(expectedName, capo) {
  const key = `${expectedName}|${capo}`;
  let list = siblingCache.get(key);
  if (list) return list;
  list = [];
  const shape = getChord(expectedName);
  const pcs = shape ? chordPitchClasses(expectedName, capo) : null;
  if (shape && pcs) {
    for (const c of defaultCandidates(capo)) {
      const other = getChord(c.name);
      if (!other || other.root !== shape.root || c.pcs.length !== pcs.length + 1) continue;
      if (pcs.every((pc) => c.pcs.includes(pc))) list.push(c);
    }
  }
  siblingCache.set(key, list);
  return list;
}

function samePitchClasses(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  const x = [...a].sort((m, n) => m - n);
  const y = [...b].sort((m, n) => m - n);
  return x.every((v, i) => v === y[i]);
}

function emptyVerdict(expectedName, capo, rms = 0, reason = 'not-listening') {
  let strings = [];
  try {
    strings = (chordNotes(expectedName, capo) || []).map((n) => ({ string: n.string, present: false, level: 0, confident: false }));
  } catch {
    strings = [];
  }
  return { score: 0, matched: false, best: { name: null, score: 0 }, strings, rms, heard: false, reason };
}

/**
 * createListener(options) → { start, stop, running, on, configure, analyzeChord, attackRise, roomNoise, now }
 * Several listeners can exist at once; they share the microphone.
 *
 * options (all can be changed later with configure()):
 *   minFreq      lowest pitch reported, Hz (default 70; the tuner uses 50 so a slack low E is still heard)
 *   strumGapMs   strings that follow each other within this long are one strum (see onset.js)
 *   strumMaxMs   …and one strum never lasts longer than this
 */
export function createListener(options = {}) {
  const handlers = new Map();
  const onsets = createOnsetDetector();
  let minFreq = 70;
  let running = false;
  let startPromise = null;
  let startToken = 0; // bumped by stop(): a start() that is still waiting for the microphone must not go live
  let timer = null;
  let history = null; // most recent mic samples, newest last
  let processedUntil = 0; // AudioContext time up to which samples have been through the onset detector
  let lastOnsetAt = -Infinity; // AudioContext time (uncorrected) of the last onset
  let lastStringAt = -Infinity; // …and of the last string of that strum to arrive
  let roomRms = null; // the quietest the input has been lately: the room's own noise
  let lastMidi = null;
  let sounding = false;
  let quietSince = null;
  let noiseFloor = QUIET_RMS;

  function emit(evt, payload) {
    const set = handlers.get(evt);
    if (!set) return;
    for (const fn of [...set]) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`listener "${evt}" handler failed`, err);
      }
    }
  }

  function windowSizes(sampleRate) {
    // ≈ 93 ms and ≈ 46 ms at 44.1 kHz, scaled to the nearest power of two at other rates.
    const long = Math.pow(2, Math.round(Math.log2(sampleRate * 0.09)));
    return { long, short: long / 2, hop: Math.max(128, Math.round(long / 8)) };
  }

  function tick() {
    if (!running) return;
    if (!mic.active) {
      // The track ended underneath us (unplugged or permission withdrawn).
      const error = new Error('The microphone stopped. Check it is still connected, then start listening again.');
      error.code = 'mic-lost';
      halt();
      emit('error', { error });
      return;
    }
    let ctx;
    try {
      ctx = getAudioContext();
    } catch {
      return;
    }
    const sampleRate = ctx.sampleRate;
    const t = ctx.currentTime;
    if (!history || history.length !== mic.historyLength) history = new Float32Array(mic.historyLength);
    if (!mic.getTimeData(history)) return;
    const total = history.length;
    const latency = inputLatency();
    const { long, short, hop } = windowSizes(sampleRate);

    // 1. Onsets: run every sample that arrived since the last poll through the detector, hop by hop, so the
    //    timing does not depend on how punctually this timer fires.
    let fresh = Math.round((t - processedUntil) * sampleRate);
    if (fresh > total - hop) {
      fresh = total - hop; // fell too far behind (tab was in the background): skip the gap
      onsets.reset();
    }
    if (fresh >= hop) {
      const frames = Math.floor(fresh / hop);
      const remainder = fresh - frames * hop;
      for (let f = 0; f < frames; f++) {
        const start = total - remainder - (frames - f) * hop;
        const startTime = t - (total - start) / sampleRate;
        const r = onsets.process(history.subarray(start, start + hop), sampleRate, startTime);
        if (r.onset) {
          lastOnsetAt = r.time;
          lastStringAt = r.time;
          emit('onset', { time: r.time - latency, strength: r.strength });
        } else if (r.more) {
          lastStringAt = r.moreTime;
          emit('strum-more', { time: r.moreTime - latency });
        }
      }
      processedUntil = t - remainder / sampleRate; // the newest `remainder` samples wait for the next poll
    }

    // 2. Level, and the moment the sound dies away.
    const rms = rmsOf(history, total - short, total);
    emit('level', { rms });
    // The room's noise: the quietest level of late (it may rise again slowly, 1 dB a second).
    roomRms = roomRms === null || rms < roomRms ? rms : roomRms * 1.0023;
    if (rms < noiseFloor) noiseFloor = Math.max(0.0004, rms);
    else noiseFloor = Math.min(QUIET_RMS * 4, noiseFloor * 1.0005); // creeps up ~2.5%/s so it can follow a noisier room
    const soundGate = Math.max(QUIET_RMS * 1.6, noiseFloor * 3);
    if (rms >= soundGate) {
      sounding = true;
      quietSince = null;
    } else if (sounding) {
      if (quietSince === null) quietSince = t;
      else if (t - quietSince >= 0.25) {
        sounding = false;
        quietSince = null;
        lastMidi = null;
        emit('silence', { time: t - latency });
      }
    }

    // 3. Pitch. A short window answers faster; it is trusted only for notes that fit in it comfortably and
    //    ring clearly. Otherwise the long window (7 periods of the low E) decides.
    if (rms < QUIET_RMS) {
      lastMidi = null;
      return;
    }
    const a4 = tuningA4();
    let found = detectPitch(history.subarray(total - short), sampleRate);
    if (!found || found.freq < 160 || found.clarity < 0.9) {
      found = detectPitch(history.subarray(total - long), sampleRate, { minFreq });
    }
    if (!found) {
      lastMidi = null;
      return;
    }
    const midi = freqToMidi(found.freq, a4);
    const nearestMidi = Math.round(midi);
    const stable = lastMidi !== null && Math.abs(midi - lastMidi) < 0.5;
    lastMidi = midi;
    emit('pitch', {
      time: t - latency,
      freq: found.freq,
      midi,
      nearestMidi,
      cents: (midi - nearestMidi) * 100,
      clarity: found.clarity,
      rms: found.rms,
      stable,
    });
  }

  function halt() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    if (running) {
      running = false;
      mic.release();
    }
    lastMidi = null;
    sounding = false;
    quietSince = null;
  }

  function configure({ minFreq: lowest, strumGapMs, strumMaxMs } = {}) {
    if (Number.isFinite(lowest)) minFreq = Math.max(40, Math.min(200, lowest));
    onsets.configure({ strumGapMs, strumMaxMs });
  }
  configure(options || {});

  return {
    /**
     * Ask for the microphone (if needed) and start listening. Call from a tap/click.
     * Never throws synchronously. Rejects with an Error whose `message` is written for the learner and whose
     * `code` is 'denied' | 'no-device' | 'busy' | 'insecure' | 'unsupported' | 'failed'.
     *
     * stop() while the microphone is still being opened (the permission prompt can sit there for a long
     * time) cancels the start: the promise then resolves with the listener not running, and the
     * microphone is released as soon as the browser hands it over.
     */
    async start() {
      if (running) return;
      if (startPromise) return startPromise;
      const token = startToken;
      startPromise = (async () => {
        try {
          await mic.acquire(settings().micDeviceId || null);
          if (token !== startToken) {
            mic.release(); // stopped while waiting: nobody wants this microphone any more
            return;
          }
          const ctx = getAudioContext();
          onsets.reset();
          processedUntil = ctx.currentTime;
          lastOnsetAt = -Infinity;
          lastStringAt = -Infinity;
          roomRms = null;
          noiseFloor = QUIET_RMS;
          running = true;
          timer = setInterval(tick, POLL_MS);
        } catch (err) {
          if (err instanceof Error && err.code) throw err;
          const out = new Error(
            err && err.message ? err.message : 'The microphone could not be started on this device.'
          );
          out.code = 'failed';
          out.cause = err;
          throw out;
        }
      })();
      const mine = startPromise;
      const forget = () => {
        if (startPromise === mine) startPromise = null;
      };
      mine.then(forget, forget);
      return mine;
    },

    /** Stop listening and release the microphone (if no other listener is using it). Safe to call twice. */
    stop() {
      startToken++;
      startPromise = null; // a start() after this is a new request, not the cancelled one
      halt();
    },

    /** Change options while running: { minFreq, strumGapMs, strumMaxMs } (see createListener). */
    configure,

    /** RMS level of the room's own noise (the quietest the input has been lately), or null before any sound. */
    roomNoise() {
      return running ? roomRms : null;
    },

    get running() {
      return running;
    },

    /** Subscribe to 'pitch' | 'onset' | 'level' | 'silence' | 'error'. Returns a function that unsubscribes. */
    on(evt, fn) {
      if (typeof fn !== 'function') return () => {};
      let set = handlers.get(evt);
      if (!set) {
        set = new Set();
        handlers.set(evt, set);
      }
      set.add(fn);
      return () => set.delete(fn);
    },

    /**
     * Judge the chord that is ringing right now against the one that was expected.
     *
     * Call it 150–350 ms after the last string of the strum arrived ('onset', then any 'strum-more';
     * earlier works, but the answer is blurrier: the analysis uses the sound since that last string, up to
     * ~0.35 s, and low notes need time to be told apart).
     *
     * options: capo (default 0) — chord names are shapes relative to the capo, as in charts;
     *          candidates — chord names to compare against (default: every chord in the library).
     *
     * Returns {
     *   score     0..1 match of the sound with the expected chord (≥ ~0.55 is a match, clean chords 0.7–0.9)
     *   matched   true when the expected chord fits and no different chord fits clearly better
     *   best      { name, score } the best-fitting candidate (name is null when nothing was heard)
     *   strings   [{ string, present, level, confident }] per played string of the expected shape — a HINT:
     *             present=false means "sounds quiet or missing"; confident=false means the string hides
     *             behind another string's harmonics and the verdict is only a guess
     *   rms       level of the analysed sound
     *   heard     false when it was too quiet to analyse (then matched is false and score is 0)
     *   sure      true when two chords that differ by one note (G / G7) were told apart on that note alone:
     *             do not overrule such a verdict with looser rules
     * }
     * Never throws; with the microphone off or an unknown chord name it returns matched:false, score:0.
     */
    analyzeChord(expectedName, { capo = 0, candidates = null } = {}) {
      let expectedPcs;
      let notes;
      try {
        expectedPcs = chordPitchClasses(expectedName, capo);
        notes = chordNotes(expectedName, capo);
      } catch {
        expectedPcs = null;
      }
      if (!expectedPcs || expectedPcs.length === 0 || !notes) return emptyVerdict(expectedName, capo, 0, 'unknown-chord');
      if (!running || !mic.active) return emptyVerdict(expectedName, capo, 0, 'not-listening');

      let ctx;
      try {
        ctx = getAudioContext();
      } catch {
        return emptyVerdict(expectedName, capo, 0, 'not-listening');
      }
      const sampleRate = ctx.sampleRate;
      if (!history || history.length !== mic.historyLength) history = new Float32Array(mic.historyLength);
      if (!mic.getTimeData(history)) return emptyVerdict(expectedName, capo, 0, 'not-listening');
      const total = history.length;
      const { long } = windowSizes(sampleRate);
      const maxLen = Math.min(total, long * 4); // ≈ 0.37 s
      const minLen = long; // ≈ 0.09 s
      // Skip the first 25 ms after the last string: pick noise, and before it not all strings were ringing.
      const sinceOnset = Math.floor((ctx.currentTime - Math.max(lastOnsetAt, lastStringAt) - 0.025) * sampleRate);
      const len = Math.max(minLen, Math.min(maxLen, Number.isFinite(sinceOnset) ? sinceOnset : maxLen));
      const segment = history.subarray(total - len);
      const rms = rmsOf(segment, 0, segment.length);
      if (rms < QUIET_RMS) return emptyVerdict(expectedName, capo, rms, 'too-quiet');

      const a4 = tuningA4();
      let pool;
      if (Array.isArray(candidates) && candidates.length > 0) {
        pool = [];
        for (const name of candidates) {
          try {
            const pcs = chordPitchClasses(name, capo);
            if (pcs && pcs.length) pool.push({ name, pcs, notes: chordNotes(name, capo) });
          } catch {
            // unknown candidate names are ignored
          }
        }
        for (const c of siblings(expectedName, capo)) if (!pool.some((x) => x.name === c.name)) pool.push(c);
      } else {
        pool = defaultCandidates(capo);
      }
      // The expected chord always competes, and wins ties with chords made of the same notes.
      pool = pool.filter((c) => c.name !== expectedName && !samePitchClasses(c.pcs, expectedPcs));
      const verdict = judgeChord(segment, sampleRate, { name: expectedName, pcs: expectedPcs, notes }, pool, { a4 });
      const strings = verdict.strings.map((s) => ({ string: s.string, present: s.present, level: s.level, confident: s.confident }));
      return { score: verdict.score, matched: verdict.matched, best: verdict.best, strings, rms, heard: true, reason: null, sure: verdict.sure };
    },

    /**
     * How much louder (dB) each of the given frequencies is just after the attack at `time` than just
     * before it. `time` is an 'onset' time as this listener reports it. → number[] in the order given, or
     * null when the sound around that moment is not (or not yet) available — ask from ~90 ms after the onset.
     *
     * For telling what a new note is when an older one is still ringing so loudly that the pitch detector
     * keeps reporting the old one: the new note's own partials jump at its attack, whatever else rings.
     */
    attackRise(freqs, time) {
      if (!running || !mic.active || !Array.isArray(freqs) || !Number.isFinite(time)) return null;
      let ctx;
      try {
        ctx = getAudioContext();
      } catch {
        return null;
      }
      const sampleRate = ctx.sampleRate;
      if (!history || history.length !== mic.historyLength) history = new Float32Array(mic.historyLength);
      if (!mic.getTimeData(history)) return null;
      const total = history.length;
      const at = total - Math.round((ctx.currentTime - (time + inputLatency())) * sampleRate); // sample index of the attack
      const len = Math.round(RISE_WINDOW * sampleRate);
      const gap = Math.round(RISE_GAP * sampleRate);
      const before = at - gap - len;
      const after = at + gap;
      if (before < 0 || after + len > total) return null;
      return freqs.map((f) => {
        if (!(f > 0) || f >= sampleRate / 2) return 0;
        const was = tonePower(history, before, len, f, sampleRate);
        const is = tonePower(history, after, len, f, sampleRate);
        return 10 * Math.log10((is + RISE_FLOOR) / (was + RISE_FLOOR));
      });
    },

    /** The AudioContext clock corrected for input latency: "when was the sound I am hearing now made". */
    now() {
      try {
        return getAudioContext().currentTime - inputLatency();
      } catch {
        return 0;
      }
    },
  };
}
