// tools/tuner.js — the tuner, used by the Tuner page and (through drills.js) inside lessons.

import { el, svg } from '../core/dom.js';
import { midiToFreq } from '../core/music.js';
import { synth } from '../audio/synth.js';
import { mic } from '../audio/mic.js';
import { IN_TUNE_CENTS, OPEN_STRINGS, centsText, median, stringLabel, tunerReading } from './theory.js';
import { audioNow, createBag, ensureToolStyles, micPanel, settings, wakeAudio, fill,
} from './shared.js';

const LOWEST_HZ = 50; // the tuner listens this low (a low E five semitones flat is 61.7 Hz)
const HOLD_MS = 450; // how long a string must stay inside ±5 cents to be ticked off
const SWEEP = 55; // degrees of needle travel for 50 cents

function gauge() {
  const cx = 160;
  const cy = 170;
  const r = 140;
  const point = (deg, radius) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
  };
  const arc = (from, to, radius) => {
    const [x1, y1] = point(from, radius);
    const [x2, y2] = point(to, radius);
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };
  const ticks = [];
  for (let cents = -50; cents <= 50; cents += 10) {
    const deg = (cents / 50) * SWEEP;
    const major = cents % 50 === 0 || cents === 0;
    const [x1, y1] = point(deg, r - (major ? 22 : 16));
    const [x2, y2] = point(deg, r - 8);
    ticks.push(svg('line', { class: major ? 'tl-gauge-tick tl-gauge-tick--major' : 'tl-gauge-tick', x1, y1, x2, y2 }));
  }
  const label = (cents, text) => {
    const [x, y] = point((cents / 50) * SWEEP, r + 16);
    return svg('text', { class: 'tl-gauge-label', x, y, 'text-anchor': 'middle' }, text);
  };
  const needle = svg('line', { class: 'tl-gauge-needle', x1: cx, y1: cy, x2: cx, y2: cy - r + 14 });
  const node = svg('svg', { class: 'tl-gauge', viewBox: '0 0 320 190', role: 'img', 'aria-label': 'Tuning needle' },
    svg('path', { class: 'tl-gauge-arc', d: arc(-SWEEP, SWEEP, r) }),
    svg('path', { class: 'tl-gauge-zone', d: arc((-IN_TUNE_CENTS / 50) * SWEEP, (IN_TUNE_CENTS / 50) * SWEEP, r) }),
    ticks,
    label(-50, 'LOW'), label(0, 'IN TUNE'), label(50, 'HIGH'),
    needle,
    svg('circle', { class: 'tl-gauge-hub', cx, cy, r: 9 }));
  return {
    node,
    set(cents) {
      const clamped = Math.max(-50, Math.min(50, cents));
      needle.style.transform = `rotate(${((clamped / 50) * SWEEP).toFixed(1)}deg)`;
      node.setAttribute('aria-label', `Tuning needle: ${centsText(cents)}`);
    },
  };
}

/**
 * mountTuner(container, { onAllTuned, autoStart }) → cleanup
 * onAllTuned() fires once, when all six strings have each been held in tune.
 */
export function mountTuner(container, { onAllTuned = null, autoStart = false } = {}) {
  ensureToolStyles();
  const bag = createBag();
  const micp = micPanel();
  // A slack low E (new strings, a guitar that arrived detuned) can sit well below the 70 Hz that is the
  // floor for playing: the tuner listens down to 50 Hz so it can still say "tune up".
  micp.listener.configure({ minFreq: LOWEST_HZ });
  bag.add(() => micp.destroy());
  bag.add(() => synth.stopAll());

  let target = null; // null = auto-detect, else string 1..6
  let focus = 6; // the string the reference tone plays
  let recent = [];
  let lastHeardAt = 0;
  let deafUntil = 0; // ignore the microphone while a reference tone rings
  let holdString = null;
  let holdSince = 0;
  let allDone = false;
  const tuned = new Set();

  const g = gauge();
  const noteEl = el('div', { class: 'tl-tuner-note' }, '–');
  const whichEl = el('div', { class: 'text-dim bold' }, 'Pluck one string and let it ring');
  const titleEl = el('div', { class: 'tl-tuner-title', role: 'status', 'aria-live': 'polite' }, '');
  const centsEl = el('div', { class: 'text-dim mono' }, '');
  const detailEl = el('p', { class: 'text-dim text-sm' }, '');
  const doneEl = el('div', { class: 'callout callout--ok hidden', role: 'status' });

  const stringButtons = OPEN_STRINGS.map((s) => {
    const sub = el('span', { class: 'tl-string-sub' }, s.name);
    const btn = el('button', {
      type: 'button', class: `tl-string-btn string-${s.string}`, 'aria-pressed': 'false',
      'aria-label': `String ${s.string}, ${s.name}: tune this string`,
      onClick: () => selectString(s.string),
    }, el('span', { class: `string-swatch string-${s.string}` }, String(s.string)), el('span', {}, s.letter), sub);
    return { ...s, btn, sub };
  });
  const autoBtn = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'true', onClick: () => selectString(null) }, 'Auto-detect string');
  const startBtn = el('button', { type: 'button', class: 'btn btn--primary btn--lg', onClick: toggleMic }, 'Start tuner');
  const refBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: playReference }, 'Hear the low E string');

  const root = el('div', { class: 'tl-tuner', dataset: { status: 'idle' } },
    el('div', { class: 'card tl-center' },
      g.node,
      el('div', { class: 'tl-center tl-tuner-readout' }, noteEl, whichEl, titleEl, centsEl),
      detailEl,
      el('div', { class: 'cluster cluster--center' }, startBtn, refBtn),
      micp.node),
    el('div', { class: 'card' },
      el('div', { class: 'spread' }, el('h2', { class: 'card-title' }, 'Strings'), autoBtn),
      el('div', { class: 'tl-strings' }, stringButtons.map((s) => s.btn)),
      el('p', { class: 'hint' }, 'Tap a string to tune just that one (useful when a string is far out). The thickest string is 6, nearest your chin; the thinnest is 1.'),
      doneEl));
  container.append(root);

  function selectString(string) {
    target = string;
    if (string) focus = string;
    autoBtn.setAttribute('aria-pressed', String(string === null));
    stringButtons.forEach((s) => s.btn.setAttribute('aria-pressed', String(s.string === string)));
    refBtn.textContent = `Hear the ${stringLabel(focus)}`;
    recent = [];
    holdString = null;
    if (string) {
      whichEl.textContent = `Tuning the ${stringLabel(string)} (string ${string}) to ${OPEN_STRINGS[6 - string].name}`;
    } else if (!lastHeardAt) {
      whichEl.textContent = 'Pluck one string and let it ring';
    }
  }

  async function playReference() {
    if (!(await wakeAudio())) return;
    const a4 = Number(settings().a4) || 440;
    const midi = OPEN_STRINGS[6 - focus].midi;
    // synth follows the A4 setting itself; midiToFreq here is only for the label.
    synth.stopAll();
    synth.pluck(midi, audioNow() + 0.03, 3.2, 0.7);
    deafUntil = performance.now() + 3400;
    detailEl.textContent = `Playing ${OPEN_STRINGS[6 - focus].name} (${midiToFreq(midi, a4).toFixed(1)} Hz). Match your string to this sound, then let the needle confirm it.`;
  }

  async function toggleMic() {
    if (micp.running) {
      micp.stop();
      startBtn.textContent = 'Start tuner';
      root.dataset.status = 'idle';
      titleEl.textContent = '';
      return;
    }
    startBtn.disabled = true;
    const ok = await micp.start();
    startBtn.disabled = false;
    if (ok) {
      startBtn.textContent = 'Stop tuner';
      detailEl.textContent = 'Pluck one open string at a time, gently, with your thumb or a pick, and let it ring.';
    }
  }

  // When the microphone has already been allowed (the setup screen asks just before this), start listening
  // straight away instead of showing "Microphone off" and asking for a second tap.
  if (autoStart) {
    (async () => {
      let allowed = mic.granted;
      if (!allowed) {
        try {
          const status = navigator.permissions && navigator.permissions.query ? await navigator.permissions.query({ name: 'microphone' }) : null;
          allowed = Boolean(status && status.state === 'granted');
        } catch {
          allowed = false; // the permission cannot be queried in this browser: the Start button is right there
        }
      }
      await Promise.resolve();
      if (allowed && !micp.running && root.isConnected) toggleMic();
    })();
  }

  function markTuned(string) {
    if (tuned.has(string)) return;
    tuned.add(string);
    const s = stringButtons[6 - string];
    s.btn.classList.add('is-tuned');
    s.sub.textContent = '✓ in tune';
    s.btn.setAttribute('aria-label', `String ${string}, ${s.name}: in tune`);
    if (tuned.size === 6 && !allDone) {
      allDone = true;
      fill(doneEl, el('strong', {}, 'All six strings are in tune. '), 'Strum an E minor chord to enjoy it. New strings drift, so check again after a few minutes of playing.');
      doneEl.classList.remove('hidden');
      if (onAllTuned) onAllTuned({ tuned: [...tuned] });
    }
  }

  bag.add(micp.listener.on('pitch', (p) => {
    const now = performance.now();
    if (now < deafUntil) return;
    if (p.clarity < 0.82 || p.freq < LOWEST_HZ || p.freq > 1000) return;
    const a4 = Number(settings().a4) || 440;
    const reading = tunerReading(p.freq, a4, target);
    if (!reading) return;
    // Auto mode: ignore sounds that are nowhere near any open string (talking, harmonics, fretted notes).
    // Below the low E there is nothing else it could be: that is the 6th string, slack.
    const slackLowE = reading.string === 6 && reading.semitones < 0;
    if (target === null && Math.abs(reading.semitones) > 2.6 && !slackLowE) return;
    if (holdString !== reading.string) recent = [];
    recent.push(reading.cents);
    if (recent.length > 6) recent.shift();
    const cents = median(recent);
    const shown = tunerReading(midiToFreq(reading.targetMidi + cents / 100, a4), a4, reading.string);
    lastHeardAt = now;
    focus = reading.string;

    root.dataset.status = shown.status;
    g.set(cents);
    noteEl.textContent = shown.targetName.replace(/\d+$/, '');
    whichEl.textContent = `${stringLabel(reading.string)} (string ${reading.string}) → ${shown.targetName}`;
    titleEl.textContent = shown.title;
    centsEl.textContent = shown.far ? `heard ${shown.heardName}` : centsText(cents);
    detailEl.textContent = shown.detail;
    refBtn.textContent = `Hear the ${stringLabel(focus)}`;
    stringButtons.forEach((s) => s.btn.classList.toggle('is-heard', s.string === reading.string));

    if (shown.status === 'in-tune') {
      if (holdString !== reading.string || !holdSince) holdSince = now;
      if (now - holdSince >= HOLD_MS) markTuned(reading.string);
    } else {
      holdSince = 0;
    }
    holdString = reading.string;
  }));

  bag.interval(() => {
    if (!micp.running || !lastHeardAt) return;
    if (performance.now() - lastHeardAt > 1600 && root.dataset.status !== 'idle') {
      root.dataset.status = 'idle';
      titleEl.textContent = '';
      centsEl.textContent = '';
      holdSince = 0;
      recent = [];
      detailEl.textContent = tuned.size === 6 ? 'All done. Pluck any string to re-check it.' : 'Pluck the next string and let it ring.';
    }
  }, 300);

  g.set(0);
  return () => bag.run();
}
