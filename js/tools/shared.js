// tools/shared.js — building blocks shared by every practice tool: cleanup bags, the microphone panel,
// a sample-accurate transport for anything that plays in time, small form controls and the tools' CSS.

import { el, injectStyles } from '../core/dom.js';
import store from '../core/store.js';
import { CHORDS, getChord } from '../core/music.js';
import { getAudioContext, resumeAudio, outputLatency } from '../audio/context.js';
import { createListener } from '../audio/listener.js';
import { synth } from '../audio/synth.js';
import { chordDisplayName, voicingFor } from './theory.js';

export function settings() {
  try {
    return store.get().settings || {};
  } catch {
    return {};
  }
}

export function reducedMotion() {
  if (settings().reducedMotion) return true;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Replace a node's children, skipping null / false entries (replaceChildren would print them as text). */
export function fill(node, ...children) {
  node.replaceChildren(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

/** Collects cleanup functions; run() calls them all once (latest first) and is safe to call again. */
export function createBag() {
  let fns = [];
  return {
    add(fn) {
      if (typeof fn === 'function') fns.push(fn);
      return fn;
    },
    timeout(fn, ms) {
      const id = setTimeout(fn, ms);
      fns.push(() => clearTimeout(id));
      return id;
    },
    interval(fn, ms) {
      const id = setInterval(fn, ms);
      fns.push(() => clearInterval(id));
      return id;
    },
    run() {
      const list = fns.reverse();
      fns = [];
      for (const fn of list) {
        try {
          fn();
        } catch (err) {
          console.error('tool cleanup failed', err);
        }
      }
    },
  };
}

/** AudioContext time now (0 when audio is unavailable). */
export function audioNow() {
  try {
    return getAudioContext().currentTime;
  } catch {
    return 0;
  }
}

/** Resume audio from a tap; resolves false (and tells the learner) when this browser has no Web Audio. */
export async function wakeAudio() {
  try {
    const ctx = await resumeAudio();
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

/** Seconds between scheduling a sound and the learner hearing it. */
export function heardDelay() {
  try {
    return outputLatency() || 0;
  } catch {
    return 0;
  }
}

// ---------------------------------------------------------------------------------------------
// Sound helpers
// ---------------------------------------------------------------------------------------------

/** Strum any chord name: the library shape when there is one, otherwise a voicing built from its notes. */
export function strumAny(name, dir = 'D', when, { capo = 0, muted = false, gain = 0.5, dur } = {}) {
  if (getChord(name)) {
    synth.strum(name, dir, when, { capo, muted, gain, dur });
    return;
  }
  let midis = voicingFor(name, capo);
  if (!midis.length) return;
  if (dir === 'U') midis = [...midis].reverse().slice(0, 4);
  const at = when ?? audioNow() + 0.03;
  midis.forEach((midi, i) => synth.pluck(midi, at + i * 0.013, muted ? 0.08 : dur ?? 2.2, gain * (dir === 'U' ? 0.5 : 0.62)));
}

/** Play a chord one string at a time, low to high, then strum it. Returns how long it lasts (seconds). */
export function arpeggiate(name, { capo = 0, step = 0.38 } = {}) {
  const midis = voicingFor(name, capo);
  const at = audioNow() + 0.05;
  midis.forEach((midi, i) => synth.pluck(midi, at + i * step, 1.6, 0.55));
  strumAny(name, 'D', at + midis.length * step + 0.15, { capo });
  return midis.length * step + 2;
}

/** A soft tick for metronome subdivisions (quieter and lower than synth.click). */
/** Sound an ear-training question: two notes, one chord, or a short chord progression (two strums a bar). */
export function playEarSound(sound, at) {
  if (!sound) return 0;
  if (sound.type === 'chord') {
    strumAny(sound.name, 'D', at);
    return 2.4;
  }
  if (sound.type === 'progression') {
    const bar = 1.5;
    sound.chords.forEach((name, k) => {
      strumAny(name, 'D', at + k * bar, { gain: 0.5, dur: bar * 0.95 });
      strumAny(name, 'D', at + k * bar + bar / 2, { gain: 0.36, dur: bar * 0.5 });
    });
    return sound.chords.length * bar + 1;
  }
  synth.pluck(sound.midis[0], at, 1.1, 0.6);
  synth.pluck(sound.midis[1], at + 0.8, 1.8, 0.6);
  return 2.8;
}

export function softTick(when) {
  let ctx;
  try {
    ctx = getAudioContext();
  } catch {
    return;
  }
  const at = Math.max(when ?? 0, ctx.currentTime);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(700, at);
  const peak = 0.12 * synth.getVolume();
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + 0.002);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.onended = () => {
    try {
      osc.disconnect();
      amp.disconnect();
    } catch {
      // already gone
    }
  };
  osc.start(at);
  osc.stop(at + 0.05);
}

/**
 * A look-ahead scheduler on the audio clock. Every step calls onStep(stepIndex, audioTime) a little before
 * that time, so sounds can be scheduled exactly; use transport.visual(time, fn) to update the screen when
 * the step is actually heard.
 *   const t = createTransport({ bpm: 90, stepsPerBeat: 2, onStep });  await t.start();  t.stop();
 */
export function createTransport({ bpm = 90, stepsPerBeat = 1, onStep, onStop } = {}) {
  let tempo = bpm;
  let perBeat = stepsPerBeat;
  let timer = null;
  let nextTime = 0;
  let step = 0;
  let startedAt = 0;
  const pending = new Set();

  function pump() {
    let ctx;
    try {
      ctx = getAudioContext();
    } catch {
      return;
    }
    while (timer !== null && nextTime < ctx.currentTime + 0.14) {
      const s = step;
      const t = nextTime;
      step++;
      nextTime += 60 / tempo / perBeat;
      // Timers were held up (the tab was in the background, the phone was busy) while the audio clock ran
      // on: those steps are gone. Playing them all at once now would be a burst of clicks and strums.
      if (t < ctx.currentTime - 0.1) continue;
      try {
        onStep(s, t);
      } catch (err) {
        console.error('transport step failed', err);
      }
    }
  }

  // A metronome or a judged run that carries on unseen is no use to anyone: stop when the page is hidden.
  function onHidden() {
    if (typeof document !== 'undefined' && document.hidden) api.stop();
  }

  const api = {
    get running() { return timer !== null; },
    get bpm() { return tempo; },
    /** Audio time of step 0. */
    get startedAt() { return startedAt; },
    setBpm(v) {
      if (Number.isFinite(v) && v > 0) tempo = v;
    },
    setStepsPerBeat(v) {
      if (Number.isFinite(v) && v > 0) perBeat = v;
    },
    /** Starts after `lead` seconds. Resolves false when audio cannot run. */
    async start(lead = 0.12) {
      if (timer !== null) return true;
      const ok = await wakeAudio();
      if (!ok) return false;
      if (timer !== null) return true;
      step = 0;
      startedAt = audioNow() + lead;
      nextTime = startedAt;
      timer = setInterval(pump, 25);
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onHidden);
      pump();
      return true;
    },
    stop() {
      if (timer === null) return;
      clearInterval(timer);
      timer = null;
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onHidden);
      for (const id of pending) clearTimeout(id);
      pending.clear();
      if (onStop) onStop();
    },
    /** Run fn when audio time `time` is heard (cancelled by stop()). */
    visual(time, fn) {
      const delay = Math.max(0, (time + heardDelay() - audioNow()) * 1000);
      const id = setTimeout(() => {
        pending.delete(id);
        if (timer !== null) fn();
      }, delay);
      pending.add(id);
    },
  };
  return api;
}

// ---------------------------------------------------------------------------------------------
// Microphone panel
// ---------------------------------------------------------------------------------------------

/**
 * A "Microphone on / off" line with a level meter, wrapped around one listener.
 *   const micp = micPanel();  container.append(micp.node);
 *   if (await micp.start()) micp.listener.on('pitch', …);      // start() must be called from a tap
 *   micp.stop();                                                 // also call from the view's cleanup
 */
export function micPanel({ idleText = 'Microphone off' } = {}) {
  ensureToolStyles();
  const listener = createListener();
  const status = el('span', { class: 'mic-status', role: 'status' }, idleText);
  const fill = el('div', { class: 'meter-fill' });
  const meter = el('div', { class: 'meter tl-mic-meter', 'aria-hidden': 'true' }, fill);
  const problem = el('div', { class: 'callout callout--error hidden', role: 'alert' });
  const node = el('div', { class: 'tl-mic' }, el('div', { class: 'tl-mic-row' }, status, meter), problem);
  let peak = 0;
  const offLevel = listener.on('level', ({ rms }) => {
    peak = Math.max(rms, peak * 0.85);
    fill.style.width = `${Math.min(100, Math.round(Math.sqrt(peak) * 220))}%`;
  });
  const offError = listener.on('error', ({ error }) => {
    setState('error', 'Microphone lost');
    showProblem(error && error.message ? error.message : 'The microphone stopped working.');
  });

  function setState(kind, text) {
    status.classList.toggle('is-live', kind === 'live');
    status.classList.toggle('is-error', kind === 'error');
    status.textContent = text;
  }
  function showProblem(message) {
    problem.replaceChildren(
      el('strong', {}, 'The microphone is not available. '),
      message,
      el('p', { class: 'text-sm mt-2' }, 'You can still use everything that plays sound; only the listening is switched off.'),
    );
    problem.classList.remove('hidden');
  }

  return {
    node,
    listener,
    get running() { return listener.running; },
    /** → true when the microphone is live. Never throws. */
    async start() {
      if (listener.running) return true;
      setState('idle', 'Starting microphone…');
      try {
        await wakeAudio();
        await listener.start();
        problem.classList.add('hidden');
        setState('live', 'Listening');
        return true;
      } catch (err) {
        setState('error', 'Microphone unavailable');
        showProblem(err && err.message ? err.message : 'The microphone could not be started.');
        return false;
      }
    },
    stop() {
      listener.stop();
      fill.style.width = '0%';
      if (!status.classList.contains('is-error')) setState('idle', idleText);
    },
    destroy() {
      offLevel();
      offError();
      listener.stop();
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Form controls
// ---------------------------------------------------------------------------------------------

let uid = 0;
export function nextId(prefix = 'tl') {
  uid++;
  return `${prefix}-${uid}`;
}

/** Segmented control. options: [{ value, label }]. → element with .value getter/setter. */
export function segmented(options, value, onChange, ariaLabel) {
  const buttons = options.map((o) =>
    el('button', {
      type: 'button', class: 'segmented-option', 'aria-pressed': String(o.value === value),
      onClick: () => {
        if (node.value === o.value) return;
        node.value = o.value;
        onChange(o.value);
      },
    }, o.label));
  const node = el('div', { class: 'segmented tl-segmented', role: 'group', 'aria-label': ariaLabel }, buttons);
  let current = value;
  Object.defineProperty(node, 'value', {
    get: () => current,
    set: (v) => {
      current = v;
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i].value === v)));
    },
  });
  return node;
}

/** Labelled <select>. options: [{ value, label }] or [{ group, options:[…] }]. → { node, select, get value, set value } */
export function selectField(label, options, value, onChange, { hint = '' } = {}) {
  const id = nextId('sel');
  const opt = (o) => el('option', { value: String(o.value), selected: String(o.value) === String(value) }, o.label);
  const select = el('select', { class: 'select', id, onChange: () => onChange(select.value) },
    options.map((o) => (o.group ? el('optgroup', { label: o.group }, o.options.map(opt)) : opt(o))));
  select.value = String(value);
  const node = el('div', { class: 'field' }, el('label', { class: 'label', for: id }, label), select, hint ? el('p', { class: 'hint' }, hint) : null);
  return {
    node,
    select,
    get value() { return select.value; },
    set value(v) { select.value = String(v); },
  };
}

/** Number control with − / + buttons and a slider. → { node, get value, set value } */
export function stepper({ label, value, min, max, step = 1, bigStep = 0, unit = '', onChange, format = (v) => String(v) }) {
  const id = nextId('num');
  let current = value;
  const out = el('output', { class: 'tl-stepper-value', for: id }, format(current) + (unit ? ` ${unit}` : ''));
  const range = el('input', {
    class: 'range', id, type: 'range', min, max, step, value: current,
    onInput: () => set(Number(range.value), true),
  });
  function set(v, fromRange = false) {
    const next = Math.max(min, Math.min(max, Math.round(v / step) * step));
    if (next === current && fromRange) return;
    current = next;
    if (!fromRange) range.value = String(next);
    out.textContent = format(current) + (unit ? ` ${unit}` : '');
    if (onChange) onChange(current);
  }
  const btn = (delta, text, aria) => el('button', { type: 'button', class: 'btn btn--secondary btn--icon', 'aria-label': aria, onClick: () => set(current + delta) }, text);
  const jump = bigStep || step;
  const node = el('div', { class: 'field tl-stepper' },
    el('div', { class: 'spread' }, el('label', { class: 'label', for: id }, label), out),
    el('div', { class: 'tl-stepper-row' },
      btn(-jump, '−', `${label}: decrease by ${jump}`),
      range,
      btn(jump, '+', `${label}: increase by ${jump}`)));
  return {
    node,
    get value() { return current; },
    set value(v) {
      current = Math.max(min, Math.min(max, v));
      range.value = String(current);
      out.textContent = format(current) + (unit ? ` ${unit}` : '');
    },
  };
}

/** Every chord in the library as grouped <select> options. */
export function chordOptions() {
  const groups = { open: 'Open chords', easy: 'Easy versions', barre: 'Barre chords', power: 'Power chords' };
  const byGroup = new Map();
  for (const [key, shape] of Object.entries(CHORDS)) {
    const g = groups[shape.category] || 'Other chords';
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push({ value: key, label: chordLabelLong(key) });
  }
  return [...byGroup.entries()].map(([group, options]) => ({ group, options }));
}

/** 'F (full barre)', 'Em (easy)', 'G'. */
export function chordLabelLong(key) {
  const [base, variant] = String(key).split('_');
  if (!variant) return base;
  return `${base} (${variant === 'barre' ? 'full barre' : variant === 'rock' ? 'four fingers' : variant})`;
}

export { chordDisplayName };

export function headphonesHint() {
  return el('p', { class: 'hint' }, 'Tip: with speakers, the microphone also hears the app. Headphones (or a low volume) give more accurate listening.');
}

/**
 * Standard page top: optional back link, title, subtitle, extra line (badges) and action buttons.
 * Returns nodes to spread into container.append(...).
 */
export function pageHeader({ back = null, title, subtitle = '', extra = null, actions = null }) {
  return [
    back ? el('a', { class: 'back-link', href: back.href }, `‹ ${back.label}`) : '',
    el('header', { class: 'page-header' },
      el('div', { class: 'stack stack--sm' },
        el('h1', { class: 'page-title' }, title),
        subtitle ? el('p', { class: 'page-subtitle' }, subtitle) : null,
        extra),
      actions ? el('div', { class: 'page-actions' }, actions) : null),
  ];
}

/** A card-style result line: kind 'ok' | 'warn' | 'error' | 'info' | 'tip'. */
export function callout(kind, title, ...body) {
  const cls = kind === 'info' ? 'callout' : `callout callout--${kind === 'ok' ? 'ok' : kind === 'warn' ? 'warn' : kind === 'error' ? 'error' : 'tip'}`;
  return el('div', { class: cls }, title ? el('strong', {}, title) : null, title && body.length ? ' ' : null, body);
}

// ---------------------------------------------------------------------------------------------
// Styles for the tools (tokens only)
// ---------------------------------------------------------------------------------------------

const TOOL_CSS = `
.tl-mic { display: flex; flex-direction: column; gap: var(--s-2); }
.tl-mic-row { display: flex; align-items: center; gap: var(--s-3); flex-wrap: wrap; }
.tl-mic-meter { flex: 1 1 120px; max-width: 240px; }
.tl-segmented { flex-wrap: wrap; align-self: flex-start; }
.tl-segmented .segmented-option { min-height: var(--tap); min-width: var(--tap); }
.view--tools .chip, .view--chords .chip, .view--mysongs .chip, .tl-palette .chip { min-width: var(--tap); min-height: var(--tap); justify-content: center; }
.view--tools .btn--sm, .view--chords .btn--sm, .view--mysongs .btn--sm, .tl-tuner .btn--sm { min-height: var(--tap); }
.tl-stepper-row { display: flex; align-items: center; gap: var(--s-2); }
.tl-stepper-row .range { flex: 1; min-width: 0; }
.tl-stepper-value { font-weight: 800; font-variant-numeric: tabular-nums; color: var(--primary); }
.tl-controls { display: grid; gap: var(--s-4); grid-template-columns: minmax(0, 1fr); }
@media (min-width: 640px) { .tl-controls { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.tl-big { font-size: var(--fs-play); font-weight: 800; line-height: 1; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.tl-center { display: flex; flex-direction: column; align-items: center; text-align: center; gap: var(--s-3); }
.tl-diagram { width: 100%; display: flex; justify-content: center; }
.tl-diagram > svg { max-width: 100%; height: auto; }
.tl-chord-row { display: flex; flex-wrap: wrap; gap: var(--s-3); justify-content: center; align-items: flex-start; }
.tl-chord-tile { display: flex; flex-direction: column; align-items: center; gap: var(--s-1); padding: var(--s-2); border-radius: var(--radius); border: 2px solid transparent; background: var(--surface-2); min-width: 0; }
.tl-chord-tile.is-next { border-color: var(--primary); background: var(--primary-soft); }
.tl-chord-tile.is-hit { border-color: var(--ok); background: var(--ok-soft); }
.tl-fret { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
.tl-fret > svg { min-width: 520px; }
.tl-fret--fit > svg { min-width: 0; }

/* Tuner */
.tl-tuner { display: flex; flex-direction: column; gap: var(--s-4); }
.tl-gauge { width: 100%; max-width: 440px; margin: 0 auto; display: block; }
.tl-gauge-arc { fill: none; stroke: var(--surface-3); stroke-width: 10; stroke-linecap: round; }
.tl-gauge-zone { fill: none; stroke: var(--ok); stroke-width: 10; stroke-linecap: round; opacity: 0.85; }
.tl-gauge-tick { stroke: var(--text-faint); stroke-width: 2; }
.tl-gauge-tick--major { stroke: var(--text-dim); stroke-width: 3; }
.tl-gauge-label { fill: var(--text-dim); font-size: 12px; font-weight: 700; font-family: var(--font); }
.tl-gauge-needle { stroke: var(--text-faint); stroke-width: 5; stroke-linecap: round; transition: transform 90ms linear, stroke var(--dur-fast) var(--ease); transform-origin: 160px 170px; }
.tl-gauge-hub { fill: var(--text-dim); }
.tl-tuner[data-status="in-tune"] .tl-gauge-needle { stroke: var(--ok); }
.tl-tuner[data-status="low"] .tl-gauge-needle, .tl-tuner[data-status="high"] .tl-gauge-needle { stroke: var(--primary); }
.tl-tuner-note { font-size: var(--fs-play); font-weight: 800; line-height: 1; letter-spacing: -0.03em; }
.tl-tuner[data-status="in-tune"] .tl-tuner-note, .tl-tuner[data-status="in-tune"] .tl-tuner-title { color: var(--ok); }
.tl-tuner[data-status="low"] .tl-tuner-title, .tl-tuner[data-status="high"] .tl-tuner-title { color: var(--primary); }
.tl-tuner-title { font-size: var(--fs-xl); font-weight: 800; }
.tl-tuner-readout { min-height: 7.5rem; }
.tl-strings { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--s-2); }
.tl-string-btn { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: var(--s-2) 0; min-height: 64px; border-radius: var(--radius); border: 2px solid var(--border); background: var(--surface-2); color: var(--text); font: inherit; font-weight: 800; cursor: pointer; min-width: 0; }
.tl-string-btn .tl-string-sub { font-size: var(--fs-xs); font-weight: 700; color: var(--text-dim); }
.tl-string-btn[aria-pressed="true"] { border-color: var(--primary); background: var(--primary-soft); }
.tl-string-btn.is-heard { border-color: var(--string-color, var(--primary)); }
.tl-string-btn.is-tuned .tl-string-sub { color: var(--ok); }
.tl-string-btn.is-tuned { border-color: var(--ok); }

/* Metronome and anything with beats */
.tl-beats { display: flex; gap: var(--s-2); justify-content: center; flex-wrap: wrap; }
.tl-beat { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; background: var(--surface-3); color: var(--text-dim); border: 2px solid transparent; }
.tl-beat.is-accent { border-color: var(--primary); }
.tl-beat.is-active { background: var(--primary); color: var(--on-primary); }
.tl-beat.is-active.is-accent { background: var(--ok); color: var(--on-primary); border-color: var(--ok); }
.tl-now { display: flex; align-items: flex-end; justify-content: center; gap: var(--s-5); flex-wrap: wrap; }
.tl-now-next { color: var(--text-dim); font-weight: 700; padding-bottom: var(--s-2); }
.tl-bars { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--s-2); }
.tl-bar { min-height: 52px; border-radius: var(--radius-sm); background: var(--surface-2); border: 2px solid var(--border); display: flex; align-items: center; justify-content: center; gap: var(--s-2); font-weight: 800; padding: 0 var(--s-1); min-width: 0; color: var(--text); font: inherit; font-weight: 800; }
button.tl-bar { cursor: pointer; }
.tl-bar.is-active { border-color: var(--primary); background: var(--primary-soft); color: var(--primary); }
.tl-bar.is-selected { border-color: var(--primary); box-shadow: 0 0 0 2px var(--primary-soft); }
.tl-bar.is-rest { color: var(--text-faint); }
.tl-bar--add { border-style: dashed; color: var(--text-dim); }
.tl-bar { flex-wrap: wrap; }
.tl-bar-words { flex: 1 1 100%; font-size: var(--fs-xs); font-weight: 600; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 2px 3px; text-align: center; }
.tl-bar-num { font-size: var(--fs-xs); color: var(--text-faint); font-weight: 700; align-self: flex-start; padding-top: 2px; }
.tl-palette { display: flex; flex-wrap: wrap; gap: var(--s-2); }
.tl-palette .chip { font-weight: 800; }
.tl-slot-stats { display: grid; grid-template-columns: repeat(var(--slots, 8), minmax(0, 1fr)); gap: 2px; max-width: 560px; width: 100%; }
.tl-slot-stat { text-align: center; font-size: var(--fs-xs); font-weight: 800; padding: 2px 0; border-radius: 4px; color: var(--text-faint); }
.tl-slot-stat.is-ok { background: var(--ok-soft); color: var(--ok); }
.tl-slot-stat.is-warn { background: var(--warn-soft); color: var(--warn); }
.tl-slot-stat.is-err { background: var(--err-soft); color: var(--err); }
.tl-options { display: grid; gap: var(--s-2); grid-template-columns: repeat(2, minmax(0, 1fr)); }
.tl-options--wide { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
.tl-tool-card { text-decoration: none; color: inherit; }
.tl-tool-icon { width: 44px; height: 44px; border-radius: var(--radius); display: grid; place-items: center; background: var(--primary-soft); color: var(--primary); flex: none; }
.tl-tool-icon svg { width: 26px; height: 26px; }
.tl-chord-card { align-items: center; text-align: center; text-decoration: none; color: inherit; padding: var(--s-3) var(--s-2); gap: var(--s-1); }
.tl-chord-grid { display: grid; gap: var(--s-2); grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); }
.tl-string-table { width: 100%; border-collapse: collapse; font-size: var(--fs-sm); }
.tl-string-table th, .tl-string-table td { text-align: left; padding: var(--s-2) var(--s-2); border-bottom: 1px solid var(--border); vertical-align: middle; }
.tl-string-table th { color: var(--text-dim); font-size: var(--fs-xs); text-transform: uppercase; letter-spacing: 0.06em; }
.tl-capo-table { width: 100%; border-collapse: collapse; }
.tl-capo-table th, .tl-capo-table td { text-align: left; padding: var(--s-2) var(--s-3) var(--s-2) 0; border-bottom: 1px solid var(--border); vertical-align: top; }
.tl-capo-table th { color: var(--text-dim); font-size: var(--fs-xs); text-transform: uppercase; letter-spacing: 0.06em; }
.tl-capo-table tr.is-best td { color: var(--ok); }
.tl-wrap-anywhere { overflow-wrap: anywhere; }
`;

export function ensureToolStyles() {
  injectStyles('tools', TOOL_CSS);
}
