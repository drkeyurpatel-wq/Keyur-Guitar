// The app's guitar: a Karplus-Strong plucked-string synth with a little "body".
//
// Each note is rendered once into an AudioBuffer by renderPluck() (pure maths, also used by the unit tests)
// and cached; playing a note is then just starting a buffer, so scheduling a whole song costs nothing.
// The output chain adds what a bare string model lacks: the low resonances of an acoustic guitar's body,
// a softer top end, gentle compression so six strings do not clip, and a slight left-right spread.
//
// A strum plucks the chord's strings one after another (about 14 ms apart): low → high for a down-strum,
// high → low for an up-strum, which — as on a real guitar — is lighter and mostly catches the thin strings.
// Plucking a string cuts off whatever that string was playing before.

import store from '../core/store.js';
import { chordNotes, fretToMidi, midiToFreq } from '../core/music.js';
import { getAudioContext } from './context.js';

// ------------------------------------------------------------------------------- string model (pure)

function seededRandom(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How long a rendered note lasts: low strings ring longer than high ones. */
export function pluckSeconds(midi, muted = false) {
  if (muted) return 0.25;
  return Math.max(1.8, Math.min(3.4, 3.6 - (midi - 40) * 0.05));
}

/**
 * Render one plucked string (extended Karplus-Strong) as mono samples, peak-normalised to 0.9.
 *
 *   midi        pitch (fractional values allowed)
 *   sampleRate  output rate
 *   options     seconds   length (default pluckSeconds(midi))
 *               muted     a damped, percussive "chuck" instead of a ringing note
 *               a4        reference pitch (default 440)
 *               pickPos   pluck position along the string, 0..0.5 (default 0.16; nearer 0 = thinner, brighter)
 *               hardness  0..1, how hard/bright the pick attack is (default 0.6)
 *               seed      noise seed (default derived from the pitch, so a note always sounds the same)
 *
 * The loop delay is tuned with a fractional-delay allpass, so the pitch is accurate to well under a cent.
 */
export function renderPluck(midi, sampleRate, options = {}) {
  const {
    muted = false,
    seconds = pluckSeconds(midi, muted),
    a4 = 440,
    pickPos = 0.16,
    hardness = 0.6,
    seed = 9001 + Math.round(midi * 131),
  } = options;
  const n = Math.max(1, Math.round(seconds * sampleRate));
  const out = new Float32Array(n);
  const freq = Math.min(midiToFreq(midi, a4), sampleRate * 0.45);
  const omega = (2 * Math.PI * freq) / sampleRate;

  // Loop low-pass y = (1-S)·x[n] + S·x[n-1]: S = 0.5 loses the most treble per trip round the loop. High
  // notes go round the loop far more often per second, so they get a gentler filter or they would turn
  // dull almost instantly.
  const S = muted ? 0.5 : 0.5 - 0.22 * Math.max(0, Math.min(1, (midi - 50) / 26));
  const lowpassDelay = Math.atan2(S * Math.sin(omega), 1 - S + S * Math.cos(omega)) / omega;
  const lowpassGain = Math.sqrt((1 - S) * (1 - S) + S * S + 2 * S * (1 - S) * Math.cos(omega));

  // Loop gain from the wanted decay time of the fundamental (time to fall 60 dB).
  const t60 = muted ? 0.16 : Math.max(2.2, 6.2 - (midi - 40) * 0.1);
  const rho = Math.min(0.99999, Math.pow(10, -3 / (freq * t60)) / lowpassGain);

  // Total loop delay must equal one period: integer delay line + low-pass delay + allpass delay d.
  const period = sampleRate / freq;
  let L = Math.floor(period - lowpassDelay - 0.1);
  if (L < 2) L = 2;
  const d = Math.max(0.1, period - lowpassDelay - L);
  const C = Math.sin(((1 - d) * omega) / 2) / Math.sin(((1 + d) * omega) / 2);

  // Excitation: what the string looks like at the instant it is released. A string pulled aside at one
  // point and let go moves like a rectangular pulse travelling round the loop, whose harmonics fall away
  // at 6 dB per octave with every (1/pickPos)-th harmonic missing — the plucked-string spectrum. (Raw white
  // noise, the textbook Karplus-Strong start, makes all harmonics equally loud at random strengths: thin,
  // wiry, and different for every note.) A little noise is mixed in for the scrape of the pick, and a
  // low-pass rounds the corners: a harder pick leaves more treble.
  const rand = seededRandom(seed);
  const line = new Float32Array(L);
  const duty = Math.max(1, Math.min(L - 1, Math.round(pickPos * L)));
  const scrape = muted ? 0.5 : 0.12;
  for (let i = 0; i < L; i++) line[i] = (i < duty ? 1 - duty / L : -duty / L) + scrape * (rand() * 2 - 1);
  const corner = freq * (muted ? 3 : 5 + 14 * Math.max(0, Math.min(1, hardness)));
  const soften = Math.exp((-2 * Math.PI * Math.min(corner, sampleRate * 0.4)) / sampleRate);
  let lp = 0;
  for (let i = 0; i < L; i++) lp = (1 - soften) * line[i] + soften * lp; // once round, so the loop joins up
  let mean = 0;
  for (let i = 0; i < L; i++) {
    lp = (1 - soften) * line[i] + soften * lp;
    line[i] = lp;
    mean += lp;
  }
  mean /= L;
  for (let i = 0; i < L; i++) line[i] -= mean;

  let idx = 0;
  let prevX = 0;
  let apX = 0;
  let apY = 0;
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const x = line[idx];
    const low = (1 - S) * x + S * prevX;
    prevX = x;
    const ap = C * low + apX - C * apY;
    apX = low;
    apY = ap;
    line[idx] = rho * ap;
    idx = idx + 1 === L ? 0 : idx + 1;
    out[i] = x;
    const mag = x < 0 ? -x : x;
    if (mag > peak) peak = mag;
  }

  const scale = peak > 0 ? 0.9 / peak : 0;
  const fade = Math.min(n, Math.round(sampleRate * 0.06));
  for (let i = 0; i < n; i++) {
    let g = scale;
    const left = n - i;
    if (left < fade) g *= left / fade; // no click at the end of the buffer
    out[i] *= g;
  }
  return out;
}

// --------------------------------------------------------------------------------------- playback

const MAX_CACHED = 64;
const buffers = new Map(); // key → AudioBuffer (insertion order = least recently used first)
const voices = new Set(); // every voice that is scheduled or sounding
const stringVoice = new Map(); // string number → its current voice (for cutting off the previous note)

let graph = null; // { ctx, input, master }
let volume = 0.8;
let unsubscribe = null;

function readStoredVolume() {
  try {
    const v = Number(store.get().settings.volume);
    if (Number.isFinite(v)) volume = Math.max(0, Math.min(1, v));
  } catch {
    // no store (tests): keep the default
  }
}

function ensureGraph() {
  const ctx = getAudioContext();
  if (graph && graph.ctx === ctx) return graph;

  readStoredVolume();
  const input = ctx.createGain();
  const rumble = ctx.createBiquadFilter();
  rumble.type = 'highpass';
  rumble.frequency.value = 65;
  const air = ctx.createBiquadFilter(); // the air inside the body
  air.type = 'peaking';
  air.frequency.value = 105;
  air.Q.value = 1.4;
  air.gain.value = 4;
  const top = ctx.createBiquadFilter(); // the soundboard
  top.type = 'peaking';
  top.frequency.value = 215;
  top.Q.value = 1.2;
  top.gain.value = 3;
  const boxy = ctx.createBiquadFilter(); // scoop a little mid "honk"
  boxy.type = 'peaking';
  boxy.frequency.value = 800;
  boxy.Q.value = 0.9;
  boxy.gain.value = -2.5;
  const presence = ctx.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 3200;
  presence.Q.value = 0.8;
  presence.gain.value = 2;
  const soften = ctx.createBiquadFilter(); // tame the fizz of the raw string model
  soften.type = 'highshelf';
  soften.frequency.value = 6500;
  soften.gain.value = -7;
  const squeeze = ctx.createDynamicsCompressor();
  squeeze.threshold.value = -14;
  squeeze.knee.value = 12;
  squeeze.ratio.value = 4;
  squeeze.attack.value = 0.004;
  squeeze.release.value = 0.18;
  const master = ctx.createGain();
  master.gain.value = volume;

  input.connect(rumble);
  rumble.connect(air);
  air.connect(top);
  top.connect(boxy);
  boxy.connect(presence);
  presence.connect(soften);
  soften.connect(squeeze);
  squeeze.connect(master);
  master.connect(ctx.destination);

  graph = { ctx, input, master };
  if (!unsubscribe) {
    try {
      // Follow the volume slider in Settings without anyone having to wire it up.
      unsubscribe = store.subscribe((state) => {
        const v = Number(state && state.settings ? state.settings.volume : NaN);
        if (Number.isFinite(v) && Math.abs(v - volume) > 1e-6) synth.setVolume(v);
      });
    } catch {
      unsubscribe = () => {};
    }
  }
  return graph;
}

function bufferFor(ctx, midi, muted) {
  const rounded = Math.round(midi * 100) / 100;
  const key = `${rounded}|${muted ? 'm' : 'o'}|${ctx.sampleRate}|${tuning()}`;
  let buf = buffers.get(key);
  if (buf) {
    buffers.delete(key); // re-insert: most recently used last
    buffers.set(key, buf);
    return buf;
  }
  const samples = renderPluck(rounded, ctx.sampleRate, { muted, a4: tuning() });
  buf = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buf.getChannelData(0).set(samples);
  buffers.set(key, buf);
  if (buffers.size > MAX_CACHED) buffers.delete(buffers.keys().next().value);
  return buf;
}

function tuning() {
  try {
    const a4 = Number(store.get().settings.a4);
    return a4 >= 400 && a4 <= 480 ? a4 : 440;
  } catch {
    return 440;
  }
}

function startTime(ctx, when) {
  const now = ctx.currentTime;
  return Number.isFinite(when) && when > now ? when : now + 0.003;
}

function release(voice, at, timeConstant = 0.02) {
  if (voice.released && voice.releasedAt <= at) return;
  voice.released = true;
  voice.releasedAt = at;
  try {
    voice.gain.gain.cancelScheduledValues(at);
    voice.gain.gain.setTargetAtTime(0, at, timeConstant);
    voice.source.stop(at + timeConstant * 8);
  } catch {
    // the source may already have ended
  }
}

/** Start one string voice. string (1..6) is optional; when given, the string's previous note is cut off. */
function play({ midi, when, dur, gain, string = null, muted = false, pan = 0 }) {
  let g;
  try {
    g = ensureGraph();
  } catch {
    return null; // no Web Audio here: stay silent rather than break the lesson
  }
  const { ctx, input } = g;
  if (!Number.isFinite(midi)) return null;
  const at = startTime(ctx, when);
  const buffer = bufferFor(ctx, midi, muted);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const amp = ctx.createGain();
  const level = Math.max(0, Math.min(1.5, gain));
  amp.gain.setValueAtTime(level, at);
  source.connect(amp);
  let last = amp;
  let panner = null;
  if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
    panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    amp.connect(panner);
    last = panner;
  }
  last.connect(input);

  const voice = { source, gain: amp, at, released: false, releasedAt: Infinity };
  voices.add(voice);
  source.onended = () => {
    voices.delete(voice);
    if (string !== null && stringVoice.get(string) === voice) stringVoice.delete(string);
    try {
      source.disconnect();
      amp.disconnect();
      if (panner) panner.disconnect();
    } catch {
      // already disconnected
    }
  };

  if (string !== null) {
    const previous = stringVoice.get(string);
    if (previous) release(previous, Math.max(at - 0.004, ctx.currentTime), 0.006);
    stringVoice.set(string, voice);
  }
  source.start(at);
  const length = Number.isFinite(dur) && dur > 0 ? dur : buffer.duration;
  if (length < buffer.duration - 0.05) release(voice, at + length, 0.05);
  return voice;
}

function panFor(string) {
  return (3.5 - string) * 0.07; // string 6 slightly left … string 1 slightly right
}

export const synth = {
  /**
   * One plucked note by MIDI number. when = AudioContext time (default: now), dur = seconds before it is
   * damped (it also fades naturally), gain 0..1.
   */
  pluck(midi, when, dur = 1.5, gain = 0.5) {
    play({ midi, when, dur, gain: gain * 0.9 });
  },

  /**
   * One note on a given string and fret (string 6 = low E … 1 = high e), as tab shows it.
   * Cuts off the note that string was playing before, like a real string. options: { capo = 0, gain = 0.5 }.
   */
  note(string, fret, when, dur = 1.5, { capo = 0, gain = 0.5 } = {}) {
    if (!(string >= 1 && string <= 6) || !(fret >= 0)) return;
    play({ midi: fretToMidi(string, fret, capo), when, dur, gain: gain * 0.9, string, pan: panFor(string) });
  },

  /**
   * Strum a chord shape. dir 'D' (down, low → high strings) or 'U' (up, high → low, lighter).
   * options: capo (0), muted (false: ringing chord; true: a percussive muted "chuck"), gain (0.5),
   *          dur (seconds the chord rings before being damped; default: until the next strum or it fades).
   * Unknown chord names are ignored. Returns nothing.
   */
  strum(chordName, dir = 'D', when, { capo = 0, muted = false, gain = 0.5, dur } = {}) {
    let notes;
    try {
      notes = chordNotes(chordName, capo);
    } catch {
      notes = null;
    }
    if (!notes || notes.length === 0) return;
    let ctx;
    try {
      ctx = ensureGraph().ctx;
    } catch {
      return;
    }
    const up = dir === 'U' || dir === 'u';
    // Low → high for a down-strum. An up-strum starts from the thin strings and rarely reaches the bass.
    let order = [...notes].sort((a, b) => b.string - a.string);
    if (up) {
      order.reverse();
      if (!muted && order.length > 4) order = order.slice(0, 4);
    }
    const at = startTime(ctx, when);
    const gap = muted ? 0.006 : up ? 0.011 : 0.014;
    const base = gain * (muted ? 0.75 : up ? 0.62 : 0.8) * (0.55 + 0.45 / Math.sqrt(order.length));
    order.forEach((n, i) => {
      // The pick loses a little energy as it crosses the strings; tiny deterministic variations keep six
      // strings from sounding like one machine-perfect block.
      const wobble = 1 + 0.07 * Math.sin(n.midi * 12.9898 + i * 4.1);
      const taper = 1 - 0.045 * i;
      play({
        midi: n.midi,
        when: at + i * gap * (1 + 0.12 * Math.sin(n.midi * 7.3 + i)),
        dur,
        gain: base * wobble * taper,
        string: n.string,
        muted,
        pan: panFor(n.string),
      });
    });
  },

  /** Metronome click: a short woodblock-like tick; accent = true for the first beat of the bar. */
  click(when, accent = false) {
    let g;
    try {
      g = ensureGraph();
    } catch {
      return;
    }
    const { ctx, master } = g;
    const at = startTime(ctx, when);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 1760 : 1175, at);
    osc.frequency.exponentialRampToValueAtTime(accent ? 1320 : 880, at + 0.03);
    const amp = ctx.createGain();
    const peak = accent ? 0.5 : 0.32;
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(peak, at + 0.0015);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.055);
    osc.connect(amp);
    amp.connect(master); // straight to the master volume: a click should stay dry and sharp
    const voice = { source: osc, gain: amp, at, released: false, releasedAt: Infinity };
    voices.add(voice);
    osc.onended = () => {
      voices.delete(voice);
      try {
        osc.disconnect();
        amp.disconnect();
      } catch {
        // already disconnected
      }
    };
    osc.start(at);
    osc.stop(at + 0.07);
  },

  /**
   * One sung-sounding note for the melody line of a song (a soft, flute-like voice, so the tune stands apart
   * from the strummed guitar). midi may be fractional; dur in seconds.
   */
  sing(midi, when, dur = 0.5, gain = 0.3) {
    let g;
    try {
      g = ensureGraph();
    } catch {
      return;
    }
    const { ctx, master } = g;
    const at = startTime(ctx, when);
    const length = Math.max(0.12, dur);
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, at);
    const vibrato = ctx.createOscillator();
    const depth = ctx.createGain();
    vibrato.frequency.setValueAtTime(5.2, at);
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(freq * 0.006, at + Math.min(0.35, length));
    vibrato.connect(depth);
    depth.connect(osc.frequency);
    const amp = ctx.createGain();
    const peak = Math.max(0.0002, gain);
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(peak, at + 0.035);
    amp.gain.setValueAtTime(peak, at + Math.max(0.04, length - 0.08));
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(amp);
    amp.connect(master);
    const voice = { source: osc, gain: amp, at, released: false, releasedAt: Infinity };
    voices.add(voice);
    osc.onended = () => {
      voices.delete(voice);
      try {
        osc.disconnect();
        amp.disconnect();
        vibrato.disconnect();
        depth.disconnect();
      } catch {
        // already disconnected
      }
    };
    osc.start(at);
    vibrato.start(at);
    osc.stop(at + length + 0.03);
    vibrato.stop(at + length + 0.03);
  },

  /** Master volume 0..1 (applies to everything the synth plays, including the click). */
  setVolume(v) {
    const value = Number(v);
    if (!Number.isFinite(value)) return;
    volume = Math.max(0, Math.min(1, value));
    if (graph) {
      const now = graph.ctx.currentTime;
      graph.master.gain.cancelScheduledValues(now);
      graph.master.gain.setTargetAtTime(volume, now, 0.015);
    }
  },

  /** Current master volume 0..1. */
  getVolume() {
    return volume;
  },

  /** Silence everything immediately, including notes scheduled for the future. */
  stopAll() {
    if (!graph) return;
    const now = graph.ctx.currentTime;
    for (const voice of [...voices]) {
      if (voice.at > now) {
        // Not started yet: cancel outright.
        try {
          voice.gain.gain.cancelScheduledValues(0);
          voice.gain.gain.setValueAtTime(0, now);
          voice.source.stop(now);
        } catch {
          // never started or already stopped
        }
        voice.released = true;
        voice.releasedAt = now;
      } else {
        release(voice, now, 0.012);
      }
    }
    stringVoice.clear();
  },

  /**
   * Render the notes of some chords ahead of time so the first strum of a song starts without a hitch.
   * Optional: everything is rendered on demand anyway.
   */
  preload(chordNames = [], capo = 0) {
    let ctx;
    try {
      ctx = ensureGraph().ctx;
    } catch {
      return;
    }
    for (const name of chordNames) {
      let notes;
      try {
        notes = chordNotes(name, capo);
      } catch {
        notes = null;
      }
      for (const n of notes || []) bufferFor(ctx, n.midi, false);
    }
  },
};
