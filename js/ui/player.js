// ui/player.js — the complete play-along experience, reused by lessons, songs and custom songs.
//
//   const cleanup = mountPlayer(container, { chart, passAccuracy, onDone, startMode, title });
//
// Three screens share one root element:
//   setup    the highway in preview with a big Start button, mode / speed / sound choices
//   play     the highway running, now & next, strum pattern, live score, hints, pause
//   results  stars, accuracy, timing tendency, weak spots, 2–4 tips, "practise the hard bit slower"
//
// Options
//   chart         compact or normalized chart (required)
//   passAccuracy  accuracy needed to "pass" (lessons). Default 0.7; the pass line is only shown when given.
//   onDone        called with the summary after every judged run of the full chart
//   startMode     'wait' | 'tempo' | 'listen' — the mode selected at first
//   title         heading (default chart.title)
//   record        save the result with store.recordPlay (default true)
//
// The root element also dispatches bubbling CustomEvents: 'kg:player-judge' ({ i, result, delta, detail }) for
// every judged step and 'kg:player-end' with the summary as `detail`.
// The returned cleanup stops the session, the microphone, all sound and every animation loop.

import store from '../core/store.js';
import { el, clear, toast, injectStyles } from '../core/dom.js';
import { expandChart } from '../core/chart.js';
import { getAudioContext, resumeAudio, outputLatency } from '../audio/context.js';
import { createListener } from '../audio/listener.js';
import { synth } from '../audio/synth.js';
import { createHighway } from './highway.js';
import { chordDiagram, strumPatternView, chordLabel } from './diagrams.js';
import { createSession } from '../game/session.js';
import { noteLabel, positionLabel, sectionChart, shortStringLabel } from '../game/scoring.js';

const PREFS_KEY = 'kg.player.v1';
const MODES = [
  { id: 'listen', label: 'Listen', blurb: 'Watch and listen: the app plays it for you. Nothing is judged and the microphone stays off.' },
  { id: 'wait', label: 'Wait for me', blurb: 'The song waits at every step until it hears the right note or chord. Take all the time you need.' },
  { id: 'tempo', label: 'Play', blurb: 'The song keeps going in time, like playing with a band. You are scored on the right sound at the right moment.' },
];
const JUDGE_WORDS = {
  tempo: { perfect: 'Perfect', good: 'Good', early: 'Early', late: 'Late', wrong: 'Not quite', miss: 'Missed' },
  wait: { perfect: 'Yes!', good: 'Good', early: 'Good', late: 'Got it', wrong: 'Not quite', miss: 'Skipped' },
};
const FINGER_WORDS = { p: 'thumb', i: 'index finger', m: 'middle finger', a: 'ring finger' };
const COUNT_LABELS = [
  ['perfect', 'Perfect'],
  ['good', 'Good'],
  ['early', 'Early'],
  ['late', 'Late'],
  ['wrong', 'Not quite'],
  ['miss', 'Missed'],
];
// "Wait for me" is never timed: its results count attempts, so the badges say so.
const WAIT_COUNT_LABELS = [
  ['perfect', 'Right first time'],
  ['good', 'After one retry'],
  ['early', 'After a few tries'],
  ['late', 'After a few tries'],
  ['wrong', 'Not quite'],
  ['miss', 'Skipped'],
];

const CSS = `
.kgp { position: relative; }
.kgp-title { font-size: var(--fs-lg); font-weight: 800; min-width: 0; }
.kgp-sub { color: var(--text-dim); font-size: var(--fs-sm); font-weight: 600; }
.kgp-topline { display: flex; align-items: center; gap: var(--s-3); flex-wrap: wrap; justify-content: flex-end; }
.kgp-meter { width: 64px; }
.kgp-main { display: flex; flex-direction: column; gap: var(--s-2); min-width: 0; }
.kgp-overlay { position: absolute; inset: 0; z-index: 4; display: grid; place-items: center; padding: var(--s-3);
  background: linear-gradient(180deg, rgba(13, 11, 9, 0.35), rgba(13, 11, 9, 0.82)); overflow-y: auto; }
.kgp-overlay-card { display: flex; flex-direction: column; align-items: center; gap: var(--s-3); text-align: center; max-width: 440px; width: 100%; }
.kgp-overlay-card p { color: var(--text); margin: 0; text-shadow: 0 1px 8px rgba(0, 0, 0, 0.8); }
.kgp-start { min-width: min(260px, 100%); font-size: var(--fs-xl); min-height: 64px; }
.kgp-hint { min-height: 2.9em; padding: var(--s-2) var(--s-3); border-radius: var(--radius); background: var(--surface);
  border: 1px solid var(--border); color: var(--text-dim); font-size: var(--fs-sm); font-weight: 600; line-height: 1.4; }
.kgp-hint.is-warn { background: var(--warn-soft); border-color: var(--warn); color: var(--text); }
.kgp-hint.is-info { background: var(--info-soft); border-color: var(--info); color: var(--text); }
.kgp-lyrics { display: flex; flex-direction: column; gap: 2px; align-items: flex-start; padding: var(--s-2) var(--s-3); border-radius: var(--radius);
  background: var(--surface); border: 1px solid var(--border); min-height: 4.6em; }
.kgp-lyric-now { font-size: var(--fs-lg); font-weight: 800; line-height: 1.25; color: var(--text); min-height: 1.25em; }
.kgp-lyric-next { font-size: var(--fs-sm); font-weight: 600; color: var(--text-dim); min-height: 1.3em; }
.kgp-now { align-items: flex-start; }
.kgp-now-col { display: flex; flex-direction: column; align-items: center; gap: var(--s-1); min-width: 0; }
.kgp-now-col.is-next { opacity: 0.8; }
.kgp-now-note { font-size: var(--fs-2xl); font-weight: 800; line-height: 1.1; color: var(--primary); }
.kgp-now-where { color: var(--text); font-weight: 700; display: flex; align-items: center; gap: var(--s-2); flex-wrap: wrap; }
.kgp-now-finger { color: var(--text-dim); font-weight: 700; font-size: var(--fs-sm); }
.kgp-now-finger em { font-style: italic; font-weight: 900; color: var(--text); background: var(--surface-3); border-radius: 6px; padding: 0 7px; }
.kgp-pattern { display: flex; flex-direction: column; gap: var(--s-1); }
.kgp-settings { display: flex; flex-direction: column; gap: var(--s-3); }
.kgp-settings .segmented { display: flex; width: 100%; }
.kgp-settings .segmented-option { flex: 1 1 0; }
.kgp-row { display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); }
.kgp-speed { display: flex; align-items: center; gap: var(--s-3); }
.kgp-speed .range { flex: 1; min-width: 0; }
.kgp-speed output { min-width: 7.5em; text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
.kgp-results { max-width: 720px; margin: 0 auto; width: 100%; }
.kgp-results .star { color: var(--text-faint); }
.kgp-results .star.is-on { color: var(--primary); }
.kgp-counts { display: flex; flex-wrap: wrap; gap: var(--s-2); justify-content: center; }
.kgp-weak { display: flex; flex-direction: column; gap: var(--s-3); width: 100%; text-align: left; }
.kgp-weak-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2) var(--s-3); }
.kgp-change { font-weight: 800; font-size: var(--fs-lg); }
.kgp-actions { display: flex; flex-wrap: wrap; gap: var(--s-2); justify-content: center; width: 100%; }
.kgp-actions .btn { flex: 1 1 200px; }
.kgp [hidden] { display: none !important; }
@media (max-width: 999px) {
  .kgp.is-playing .play-hud { order: -1; }
  .kgp.is-playing .kgp-now .diagram svg { max-width: 76px; height: auto; }
  .kgp.is-playing .play-hud .hud-value { font-size: var(--fs-lg); }
}
`;

function loadPrefs() {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(PREFS_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function savePrefs(prefs) {
  try {
    globalThis.localStorage?.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // private mode: preferences simply do not persist
  }
}

function settings() {
  try {
    return store.get().settings || {};
  } catch {
    return {};
  }
}

function setSetting(key, value) {
  try {
    store.update((s) => {
      s.settings[key] = value;
    });
  } catch {
    // keep playing even if the setting cannot be saved
  }
}

/** parent.append that skips null / false children (native append would print "null"). */
function add(parent, ...children) {
  parent.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return parent;
}

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pct = (x) => `${Math.round(x * 100)}%`;

/** The strum pattern of one bar, worked out from its events: { pattern, slots } or null. */
function barPattern(chart, bar) {
  const bpb = chart.beatsPerBar;
  const start = bar * bpb;
  const inBar = chart.events.filter((e) => e.type === 'strum' && e.bar === bar);
  if (!inBar.length) return null;
  for (const slots of [bpb, bpb * 2, bpb * 3, bpb * 4]) {
    const per = bpb / slots;
    if (!inBar.every((e) => Math.abs((e.t - start) / per - Math.round((e.t - start) / per)) < 1e-4)) continue;
    const chars = new Array(slots).fill('-');
    for (const e of inBar) chars[Math.round((e.t - start) / per)] = e.muted ? 'x' : e.dir === 'U' ? 'U' : 'D';
    return { pattern: chars.join(''), slots };
  }
  return null;
}

/** Mount the player into `container`. Returns a cleanup function. */
export function mountPlayer(container, options = {}) {
  injectStyles('kg-player', CSS);
  const { passAccuracy = 0.7, onDone = null, title = null, record = true } = options;
  const showPassLine = Number.isFinite(options.passAccuracy);
  const fullChart = expandChart(options.chart);
  const prefs = loadPrefs();

  let chart = fullChart; // the full chart, or a section of it while practising the hard bit
  let section = null; // { fromBar, toBar } when practising a section
  let mode = MODES.some((m) => m.id === options.startMode)
    ? options.startMode
    : (() => {
        try {
          return store.get().songs?.[fullChart.id]?.plays > 0 && MODES.some((m) => m.id === prefs.lastMode) ? prefs.lastMode : 'wait';
        } catch {
          return 'wait';
        }
      })();
  let speed = 1;
  let headphones = prefs.headphones === true;
  let phase = 'setup';
  let session = null;
  let listener = null;
  let highway = null;
  let raf = 0;
  let disposed = false;
  let starting = false;
  let wakeLock = null;
  let interruptedNote = false; // the pause overlay should say the sound was interrupted
  let playStartedAt = 0;
  let lastSummary = null;
  let patternBar = -1;
  let patternView = null;
  let patternSlots = 0;
  let nowKey = '';
  let hintTimer = 0;
  let judgeEl = null;
  let judgeTimer = 0;
  let levelOff = null;
  let errorOff = null;
  let sessionOffs = [];
  let quietHighlight = null; // { chord, strings, until }
  let hintFor = -1; // the step a warning hint is about (wait mode keeps it up until that step is done)
  let melodyOn = prefs.melody !== false;

  // ---------------------------------------------------------------------------------- skeleton

  const titleEl = el('div', { class: 'kgp-title truncate' });
  const subEl = el('div', { class: 'kgp-sub' });
  const micStatus = el('span', { class: 'mic-status', role: 'status' }, 'Microphone off');
  const meterFill = el('div', { class: 'meter-fill', style: { width: '0%' } });
  const meter = el('div', { class: 'meter kgp-meter', 'aria-hidden': 'true' }, meterFill);
  const pauseBtn = el('button', { type: 'button', class: 'btn btn--secondary', dataset: { action: 'pause' }, onClick: () => togglePause() }, 'Pause');
  const top = el(
    'div',
    { class: 'play-top' },
    el('div', { class: 'stack stack--sm', style: { gap: '2px', minWidth: '0', flex: '1 1 160px' } }, titleEl, subEl),
    el('div', { class: 'kgp-topline' }, micStatus, meter, pauseBtn),
  );

  const canvas = el('canvas', { class: 'play-canvas', 'aria-label': 'Play-along highway: notes and strums move towards the line; play each one as it arrives.', role: 'img' });
  const countEl = el('div', { class: 'countin', 'aria-hidden': 'true', hidden: true });
  const overlay = el('div', { class: 'kgp-overlay' });
  const stage = el('div', { class: 'play-stage' }, canvas, countEl, overlay);
  const hintEl = el('div', { class: 'kgp-hint', role: 'status', 'aria-live': 'polite' });
  // Words to sing: the section name, the line of the bar being played and the line that follows.
  const lyricSection = el('span', { class: 'tag' });
  const lyricNow = el('div', { class: 'kgp-lyric-now' });
  const lyricNext = el('div', { class: 'kgp-lyric-next' });
  const lyricEl = el('div', { class: 'kgp-lyrics', hidden: true, dataset: { role: 'lyrics' } }, lyricSection, lyricNow, lyricNext);
  const main = el('div', { class: 'kgp-main' }, stage, lyricEl, hintEl);

  const nowPanel = el('div', { class: 'play-now kgp-now' });
  const patternPanel = el('div', { class: 'kgp-pattern' });
  const hudScore = el('span', { class: 'hud-value' }, '0');
  const hudStreak = el('span', { class: 'hud-value' }, '0');
  const hudAcc = el('span', { class: 'hud-value' }, '–');
  const hud = el(
    'div',
    { class: 'play-hud' },
    el('div', { class: 'hud-stat' }, hudScore, el('span', { class: 'hud-label' }, 'Score')),
    el('div', { class: 'hud-stat' }, hudStreak, el('span', { class: 'hud-label' }, 'Streak')),
    el('div', { class: 'hud-stat' }, hudAcc, el('span', { class: 'hud-label' }, 'Accuracy')),
  );
  const hearBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => session && session.hear() }, 'Hear it');
  const skipBtn = el('button', { type: 'button', class: 'btn btn--ghost', onClick: () => session && session.skip() }, 'Skip this step');
  const restartBtn = el('button', { type: 'button', class: 'btn btn--ghost', onClick: () => restart() }, 'Restart');
  const playControls = el('div', { class: 'play-controls' }, hearBtn, skipBtn, restartBtn);
  const settingsPanel = el('div', { class: 'card kgp-settings' });
  const side = el('div', { class: 'play-side' }, nowPanel, patternPanel, hud, playControls, settingsPanel);

  const resultsPanel = el('div', { class: 'card results kgp-results', hidden: true });
  const playWrap = el('div', { class: 'play play--wide' }, top, main, side);
  const root = el('div', { class: 'kgp', dataset: { phase: 'setup' } }, playWrap, resultsPanel);
  container.append(root);

  // ---------------------------------------------------------------------------------- helpers

  const leftHanded = () => settings().leftHanded === true;
  const reducedMotion = () =>
    settings().reducedMotion === true ||
    (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const judgedMode = () => mode !== 'listen';
  const bpmNow = () => Math.round(chart.bpm * speed);
  const isStrumChart = () => highway && highway.mode === 'strum';

  function setHint(text, kind = '', holdMs = 0) {
    clearTimeout(hintTimer);
    hintEl.textContent = text || '';
    hintEl.classList.toggle('is-warn', kind === 'warn');
    hintEl.classList.toggle('is-info', kind === 'info');
    if (holdMs > 0) hintTimer = setTimeout(() => setHint(defaultHint()), holdMs);
  }

  function defaultHint() {
    if (phase !== 'play') return '';
    if (mode === 'listen') return 'Listening mode: watch how each step lines up with the beat.';
    if (mode === 'wait') return 'Play each step when it reaches the line. The song waits for you.';
    return isStrumChart()
      ? 'Strum as each arrow reaches the line. Keep your hand swinging down-up in time.'
      : 'Pluck each note as its gem reaches the line. The number is the fret.';
  }

  function setPhase(next) {
    phase = next;
    root.dataset.phase = next;
    root.classList.toggle('is-playing', next === 'play');
    playWrap.hidden = next === 'results';
    resultsPanel.hidden = next !== 'results';
    settingsPanel.hidden = next !== 'setup';
    hud.hidden = next !== 'play' || mode === 'listen';
    playControls.hidden = next !== 'play';
    pauseBtn.hidden = next !== 'play';
    hintEl.hidden = next !== 'play';
    lyricEl.hidden = !Array.isArray(chart.barInfo) || next === 'results';
    document.body.classList.toggle('play-mode', next === 'play');
    if (next !== 'play') releaseWakeLock();
  }

  function updateHeader() {
    titleEl.textContent = title || chart.title || 'Play along';
    if (section) titleEl.textContent = chart.title;
    const bits = [MODES.find((m) => m.id === mode).label, `${bpmNow()} bpm`];
    if (speed < 1) bits.push(`${Math.round(speed * 100)}% speed`);
    if (chart.capo) bits.push(`capo ${chart.capo}`);
    subEl.textContent = bits.join(' · ');
  }

  async function requestWakeLock() {
    try {
      if (navigator.wakeLock && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener?.('release', () => {
          wakeLock = null;
        });
      }
    } catch {
      wakeLock = null; // not allowed or not supported: the screen may dim, nothing else changes
    }
  }

  function releaseWakeLock() {
    try {
      if (wakeLock) wakeLock.release();
    } catch {
      // already released
    }
    wakeLock = null;
  }

  // ---------------------------------------------------------------------------------- highway

  function buildHighway() {
    if (highway) highway.destroy();
    highway = createHighway(canvas, { chart, leftHanded: leftHanded(), lookaheadBeats: 4, reducedMotion: reducedMotion() });
    highway.render(-chart.beatsPerBar);
    patternBar = -1;
    nowKey = '';
    updatePanels(-chart.beatsPerBar, true);
  }

  function frame() {
    raf = 0;
    if (disposed || phase !== 'play' || !session) return;
    session.update();
    if (!session || phase !== 'play') return;
    const beat = session.beat;
    highway.render(beat);
    updatePanels(beat, false);
    raf = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (!raf && !disposed) raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  // ---------------------------------------------------------------------------------- now / next / pattern

  function nextEventAt(beat) {
    if (session && session.mode === 'wait' && session.target) return session.target;
    for (const e of chart.events) if (e.t >= beat - 0.25) return e;
    return null;
  }

  function updatePanels(beat, force) {
    const events = chart.events;
    if (!events.length) return;
    const pivot = nextEventAt(beat) || events[events.length - 1];

    if (pivot.type === 'strum') {
      // the chord sounding now (or the first one), and the next different chord
      let current = null;
      for (const e of events) {
        if (e.type !== 'strum') continue;
        if (e.t <= beat + 0.25 || current === null) current = e;
        else break;
      }
      if (session && session.mode === 'wait' && session.target && session.target.type === 'strum') current = session.target;
      let next = null;
      for (const e of events) {
        if (e.type === 'strum' && e.t > current.t && e.chord !== current.chord) {
          next = e;
          break;
        }
      }
      const hi = quietHighlight && quietHighlight.chord === current.chord && performance.now() < quietHighlight.until ? quietHighlight.strings : [];
      const key = `s:${current.chord}:${next ? next.chord : ''}:${hi.join(',')}`;
      if (force || key !== nowKey) {
        nowKey = key;
        clear(nowPanel);
        nowPanel.append(
          el(
            'div',
            { class: 'kgp-now-col' },
            el('div', { class: 'play-now-label' }, beat < current.t - 0.25 ? 'First chord' : 'Now'),
            el('div', { class: 'diagram' }, chordDiagram(current.chord, { size: 'md', leftHanded: leftHanded(), capo: chart.capo, highlightStrings: hi, highlightKind: 'warn' })),
          ),
          next
            ? el(
                'div',
                { class: 'kgp-now-col is-next' },
                el('div', { class: 'play-now-label' }, 'Next'),
                el('div', { class: 'diagram' }, chordDiagram(next.chord, { size: 'sm', leftHanded: leftHanded(), capo: chart.capo })),
              )
            : el('div', { class: 'kgp-now-col is-next' }, el('div', { class: 'play-now-label' }, 'Next'), el('div', { class: 'play-next' }, 'Same chord to the end')),
        );
      }
    } else {
      const idx = events.indexOf(pivot);
      let next = null;
      for (let k = idx + 1; k < events.length; k++) {
        if (events[k].type === 'note') {
          next = events[k];
          break;
        }
      }
      const key = `n:${pivot.i}:${pivot.hold || ''}`;
      if (force || key !== nowKey) {
        nowKey = key;
        clear(nowPanel);
        const where = (e) =>
          el(
            'div',
            { class: 'kgp-now-where' },
            el('span', { class: `string-swatch string-${e.string}`, 'aria-hidden': 'true' }, String(e.string)),
            el('span', {}, e.fret === 0 ? `Open ${shortStringLabel(e.string).replace(/^the /, '')}` : `Fret ${e.fret}, ${shortStringLabel(e.string).replace(/^the /, '')}`),
          );
        add(
          nowPanel,
          el(
            'div',
            { class: 'kgp-now-col', style: { alignItems: 'flex-start' } },
            el('div', { class: 'play-now-label' }, beat < pivot.t - 0.25 && pivot.i === 0 ? 'First note' : 'Play'),
            el('div', { class: 'kgp-now-note' }, noteLabel(pivot.midi)),
            where(pivot),
            pivot.finger && FINGER_WORDS[pivot.finger] ? el('div', { class: 'kgp-now-finger', dataset: { role: 'finger' } }, el('em', {}, pivot.finger), ` ${FINGER_WORDS[pivot.finger]}`) : null,
          ),
          // Fingerstyle: the chord shape that stays held while the fingers pick single strings out of it.
          pivot.hold
            ? el(
                'div',
                { class: 'kgp-now-col', dataset: { role: 'hold' } },
                el('div', { class: 'play-now-label' }, 'Hold this shape'),
                el('div', { class: 'diagram' }, chordDiagram(pivot.hold, { size: 'sm', leftHanded: leftHanded(), capo: chart.capo, highlightStrings: [pivot.string], highlightKind: 'ok' })),
              )
            : null,
          next
            ? el(
                'div',
                { class: 'kgp-now-col is-next', style: { alignItems: 'flex-start' } },
                el('div', { class: 'play-now-label' }, 'Then'),
                el('div', { class: 'play-next' }, noteLabel(next.midi)),
                where(next),
              )
            : el('div', { class: 'kgp-now-col is-next' }, el('div', { class: 'play-now-label' }, 'Then'), el('div', { class: 'play-next' }, 'The end')),
        );
      }
    }

    // strum pattern of the current bar, with the slot being played lit up
    const bpb = chart.beatsPerBar;
    const lastBar = Math.max(0, Math.ceil(chart.totalBeats / bpb - 1e-9) - 1);
    const bar = Math.max(0, Math.min(lastBar, Math.floor(Math.max(0, beat) / bpb + 1e-6)));
    if ((force || bar !== patternBar) && Array.isArray(chart.barInfo)) {
      const info = chart.barInfo[bar] || {};
      // the line sung now is the latest bar with words at or before this one, within the same section pass
      let nowLine = '';
      for (let k = bar; k >= 0; k--) {
        const b = chart.barInfo[k] || {};
        if (b.lyric) { nowLine = b.lyric; break; }
        if (b.sectionStart) break;
      }
      let nextLine = '';
      let nextSection = '';
      for (let k = bar + 1; k < chart.barInfo.length; k++) {
        const b = chart.barInfo[k] || {};
        if (b.sectionStart && b.section !== info.section && !nextSection) nextSection = b.section;
        if (b.lyric) { nextLine = b.lyric; break; }
        if (k - bar > 4) break;
      }
      lyricSection.textContent = info.section || '';
      lyricSection.hidden = !info.section;
      lyricNow.textContent = beat < 0 && !chart.barInfo[0]?.lyric ? '' : nowLine || (info.section ? '♪' : '');
      lyricNext.textContent = nextLine ? `${nextSection ? `${nextSection}: ` : ''}${nextLine}` : nextSection ? `Next: ${nextSection}` : '';
    }
    if (force || bar !== patternBar) {
      patternBar = bar;
      const found = barPattern(chart, bar);
      clear(patternPanel);
      patternView = null;
      patternSlots = 0;
      if (found) {
        patternView = strumPatternView(found.pattern, { beatsPerBar: bpb });
        patternSlots = found.slots;
        patternPanel.append(el('div', { class: 'play-now-label' }, `Strumming — bar ${bar + 1}`), patternView);
      }
    }
    if (patternView && typeof patternView.setActive === 'function') {
      const inBar = beat - bar * bpb;
      const slot = beat < 0 ? -1 : Math.max(0, Math.min(patternSlots - 1, Math.floor((inBar / bpb) * patternSlots + 1e-6)));
      patternView.setActive(slot);
    }
  }

  // ---------------------------------------------------------------------------------- setup screen

  function micPermissionNote() {
    return 'The app listens through your microphone to check what you play. Nothing is recorded or sent anywhere.';
  }

  function renderOverlay(kind, info = {}) {
    clear(overlay);
    overlay.hidden = false;
    const card = el('div', { class: 'kgp-overlay-card' });
    if (kind === 'ready') {
      add(
        card,
        el(
          'button',
          { type: 'button', class: 'btn btn--primary btn--lg kgp-start', dataset: { action: 'start' }, onClick: () => begin() },
          mode === 'listen' ? 'Play it for me' : 'Start',
        ),
        el('p', { class: 'text-sm' }, mode === 'listen' ? 'Tap to hear and watch the whole thing.' : `Tap to start. ${micPermissionNote()}`),
      );
    } else if (kind === 'starting') {
      add(
        card,
        el('div', { class: 'spinner', role: 'status', 'aria-label': 'Starting' }),
        el('p', {}, judgedMode() ? 'Starting the microphone… if your browser asks, choose Allow.' : 'Starting…'),
      );
    } else if (kind === 'paused') {
      add(
        card,
        el('p', { class: 'text-xl bold' }, 'Paused'),
        interruptedNote ? el('p', { dataset: { note: 'interrupted' } }, 'The sound was interrupted (a call, an alarm or another app). Tap Resume to carry on.') : null,
        el('button', { type: 'button', class: 'btn btn--primary btn--lg kgp-start', dataset: { action: 'resume' }, onClick: () => togglePause() }, 'Resume'),
        el(
          'div',
          { class: 'cluster cluster--center' },
          el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => restart() }, 'Restart'),
          el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => backToSetup() }, 'Change mode or speed'),
          el('button', { type: 'button', class: 'btn btn--secondary', dataset: { action: 'exit' }, onClick: () => exitPlay() }, options.exitLabel || 'Stop and exit'),
        ),
        el('p', { class: 'text-sm' }, mode === 'wait' ? 'Resume picks up exactly where you stopped.' : 'Resume counts you back in from the start of the bar.'),
      );
    } else if (kind === 'mic-error') {
      const err = info.error || {};
      const extra =
        err.code === 'denied'
          ? 'To allow it: tap the lock or settings icon next to the address bar, set Microphone to Allow, then press Try again.'
          : err.code === 'no-device'
            ? 'Plug in or switch on a microphone (the one built into a phone or laptop is fine), then press Try again.'
            : err.code === 'insecure'
              ? 'Browsers only allow the microphone on secure (https) pages or on this device itself.'
              : err.code === 'busy'
                ? 'Another app may be using the microphone. Close it, then press Try again.'
                : '';
      add(
        card,
        el('p', { class: 'text-lg bold' }, 'The microphone is not available'),
        el('p', {}, err.message || 'The microphone could not be started.'),
        extra ? el('p', { class: 'text-sm' }, extra) : null,
        el('button', { type: 'button', class: 'btn btn--primary btn--lg', dataset: { action: 'retry' }, onClick: () => begin() }, 'Try again'),
        el(
          'button',
          {
            type: 'button',
            class: 'btn btn--secondary',
            onClick: () => {
              setMode('listen');
              begin();
            },
          },
          'Just listen for now',
        ),
      );
      micStatus.textContent = 'Microphone blocked';
      micStatus.classList.remove('is-live');
      micStatus.classList.add('is-error');
    }
    overlay.append(card);
  }

  function hideOverlay() {
    clear(overlay);
    overlay.hidden = true;
  }

  function setMode(next) {
    if (!MODES.some((m) => m.id === next)) return;
    mode = next;
    prefs.lastMode = next;
    savePrefs(prefs);
    updateHeader();
    renderSettings();
    if (phase === 'setup') renderOverlay('ready');
  }

  function renderSettings() {
    clear(settingsPanel);
    const info = MODES.find((m) => m.id === mode);
    const s = settings();
    const guideOn = s.guideSound !== false;
    const metroOn = s.metronome !== false;

    const modeGroup = el(
      'div',
      { class: 'segmented', role: 'group', 'aria-label': 'Mode' },
      MODES.map((m) =>
        el(
          'button',
          { type: 'button', class: 'segmented-option', 'aria-pressed': String(m.id === mode), dataset: { mode: m.id }, onClick: () => setMode(m.id) },
          m.label,
        ),
      ),
    );

    const speedOut = el('output', { for: 'kgp-speed' }, `${Math.round(speed * 100)}% · ${bpmNow()} bpm`);
    const speedInput = el('input', {
      class: 'range',
      id: 'kgp-speed',
      type: 'range',
      min: '50',
      max: '100',
      step: '5',
      value: String(Math.round(speed * 100)),
      'aria-label': 'Speed',
      onInput: (e) => {
        speed = Math.max(0.5, Math.min(1, Number(e.target.value) / 100));
        speedOut.textContent = `${Math.round(speed * 100)}% · ${bpmNow()} bpm`;
        updateHeader();
      },
    });

    const toggle = (label, checked, onChange, { disabled = false } = {}) => {
      const input = el('input', { type: 'checkbox', checked: !!checked, disabled: !!disabled, onChange: (e) => onChange(e.target.checked) });
      return el('label', { class: 'switch' }, input, el('span', { class: 'switch-track' }), el('span', {}, label));
    };

    // What will actually sound, said plainly.
    let guideNote;
    if (mode === 'listen') guideNote = 'In Listen mode the app always plays the part for you.';
    else if (mode === 'wait') {
      guideNote = guideOn
        ? 'When you get stuck on a step for a couple of seconds, the app plays it once for you. It stops listening while its own sound plays.'
        : 'Guide sound is off. If you get stuck, the "Hear it" button plays the step.';
    } else if (!guideOn) guideNote = 'Guide sound is off: you will hear only yourself and the metronome.';
    else if (headphones) guideNote = 'The app plays along with you in your headphones.';
    else {
      guideNote =
        'Guide sound stays silent in Play mode on speakers: the microphone would hear the app and score its sound as yours. Put on headphones and switch on "I\'m wearing headphones" to play along with it.';
    }

    add(
      settingsPanel,
      el('div', { class: 'field' }, el('span', { class: 'label' }, 'Mode'), modeGroup, el('p', { class: 'hint' }, info.blurb)),
      el(
        'div',
        { class: 'field' },
        el('label', { class: 'label', for: 'kgp-speed' }, 'Speed'),
        el('div', { class: 'kgp-speed' }, speedInput, speedOut),
        mode === 'wait' ? el('p', { class: 'hint' }, 'In "Wait for me" the speed only sets how fast the song moves between steps.') : null,
      ),
      el(
        'div',
        { class: 'field' },
        el('span', { class: 'label' }, 'Sound'),
        toggle(
          mode === 'wait' ? 'Metronome (count-in only in this mode)' : 'Metronome click',
          mode === 'wait' ? false : metroOn,
          (v) => {
            setSetting('metronome', v);
          },
          { disabled: mode === 'wait' },
        ),
        toggle(
          'Guide sound (the app plays the part)',
          mode === 'listen' ? true : guideOn,
          (v) => {
            setSetting('guideSound', v);
            renderSettings();
          },
          { disabled: mode === 'listen' },
        ),
        toggle("I'm wearing headphones", headphones, (v) => {
          headphones = v;
          prefs.headphones = v;
          savePrefs(prefs);
          renderSettings();
        }),
        Array.isArray(chart.lead) && chart.lead.length
          ? toggle('Play the tune to sing along with', melodyOn, (v) => {
              melodyOn = v;
              prefs.melody = v;
              savePrefs(prefs);
              renderSettings();
            })
          : null,
        Array.isArray(chart.lead) && chart.lead.length
          ? el(
              'p',
              { class: 'hint', dataset: { role: 'melody-note' } },
              !melodyOn
                ? 'The tune is off: you will hear the chords only.'
                : mode === 'listen'
                  ? 'A soft flute-like voice plays the tune over the chords, so you can hear how the words fit.'
                  : mode === 'tempo' && headphones
                    ? 'The tune plays in your headphones while you strum. Hum or sing along.'
                    : mode === 'tempo'
                      ? 'On speakers the tune stays silent while you are being listened to (the microphone would hear it). Use Listen mode to learn it, or headphones to sing along while you play.'
                      : 'In "Wait for me" the song stops at every strum, so the tune is not played. Use Listen mode to learn it.',
            )
          : null,
        el('p', { class: 'hint' }, guideNote),
        mode !== 'listen' && !headphones
          ? el(
              'p',
              { class: 'hint' },
              'Tip: headphones give the most reliable listening. On speakers, if the microphone picks up the metronome click, the app mutes the click by itself while it listens.',
            )
          : null,
      ),
      section
        ? el('button', { type: 'button', class: 'btn btn--secondary btn--block', onClick: () => useChart(fullChart, null) }, 'Back to the full song')
        : null,
    );
  }

  function useChart(nextChart, nextSection, { nextSpeed } = {}) {
    teardownSession();
    chart = nextChart;
    section = nextSection;
    if (Number.isFinite(nextSpeed)) speed = nextSpeed;
    lastSummary = null;
    backToSetup();
  }

  function backToSetup() {
    teardownSession();
    stopListening();
    setPhase('setup');
    updateHeader();
    buildHighway();
    renderSettings();
    renderOverlay('ready');
    countEl.hidden = true;
  }

  // ---------------------------------------------------------------------------------- microphone

  /** Resolves true when the microphone is live; false when the player was left or stopped meanwhile. */
  async function startListening() {
    if (!listener) listener = createListener();
    const mine = listener; // cleanup() may drop `listener` while the permission prompt is open
    if (!mine.running) await mine.start();
    if (disposed || listener !== mine || !mine.running) {
      mine.stop(); // left, or stopped, while the microphone was starting: make sure it is released
      return false;
    }
    if (levelOff) levelOff();
    let smooth = 0;
    levelOff = listener.on('level', ({ rms }) => {
      const v = Math.min(1, Math.sqrt(Math.max(0, rms)) * 2.2);
      smooth = v > smooth ? v : smooth * 0.85 + v * 0.15;
      meterFill.style.width = `${Math.round(smooth * 100)}%`;
    });
    if (errorOff) errorOff();
    errorOff = listener.on('error', ({ error }) => {
      if (session && phase === 'play') {
        teardownSession();
        setPhase('setup');
        renderSettings();
        renderOverlay('mic-error', { error });
      }
    });
    micStatus.textContent = 'Listening';
    micStatus.classList.add('is-live');
    micStatus.classList.remove('is-error');
    meter.hidden = false;
    return true;
  }

  function stopListening() {
    if (levelOff) levelOff();
    if (errorOff) errorOff();
    levelOff = null;
    errorOff = null;
    if (listener) {
      try {
        listener.stop();
      } catch {
        // already stopped
      }
    }
    micStatus.textContent = 'Microphone off';
    micStatus.classList.remove('is-live', 'is-error');
    meterFill.style.width = '0%';
    meter.hidden = true;
  }

  // ---------------------------------------------------------------------------------- running a session

  function teardownSession() {
    stopLoop();
    for (const off of sessionOffs) off();
    sessionOffs = [];
    if (session) {
      try {
        session.stop();
      } catch {
        // already stopped
      }
      logPractice();
    }
    session = null;
    try {
      synth.stopAll();
    } catch {
      // nothing playing
    }
    clearTimeout(judgeTimer);
    if (judgeEl) judgeEl.remove();
    judgeEl = null;
    countEl.hidden = true;
  }

  function logPractice() {
    if (!playStartedAt) return;
    const seconds = Math.round((performance.now() - playStartedAt) / 1000);
    playStartedAt = 0;
    if (seconds >= 5) {
      try {
        store.logPractice(Math.min(seconds, 1800));
      } catch {
        // the practice log is a nicety
      }
    }
  }

  async function begin() {
    if (starting || disposed) return;
    starting = true;
    teardownSession();
    renderOverlay('starting');
    try {
      await resumeAudio(); // we are inside the tap handler: audio may start now
      if (judgedMode()) {
        let live = false;
        try {
          live = await startListening();
        } catch (error) {
          if (!disposed) {
            setPhase('setup');
            renderOverlay('mic-error', { error });
          }
          return;
        }
        if (!live) {
          // Stopped while the microphone was starting ("Change mode", leaving the page): nothing to run.
          if (!disposed && phase !== 'play') renderOverlay('ready');
          return;
        }
      } else {
        stopListening();
      }
      if (disposed) return;
      run();
    } finally {
      starting = false;
    }
  }

  function showJudge(result) {
    const words = JUDGE_WORDS[mode === 'wait' ? 'wait' : 'tempo'];
    clearTimeout(judgeTimer);
    if (judgeEl) judgeEl.remove();
    judgeEl = el('div', { class: `judge judge--${result}`, 'aria-hidden': 'true' }, words[result] || result);
    stage.append(judgeEl);
    const mine = judgeEl;
    judgeTimer = setTimeout(() => {
      mine.remove();
      if (judgeEl === mine) judgeEl = null;
    }, 600);
  }

  function run() {
    const s = settings();
    let ctx;
    try {
      ctx = getAudioContext();
    } catch (error) {
      setPhase('setup');
      renderOverlay('mic-error', { error });
      return;
    }
    highway.reset();
    hudScore.textContent = '0';
    hudStreak.textContent = '0';
    hudAcc.textContent = '–';
    quietHighlight = null;
    lastSummary = null;
    hearBtn.hidden = mode !== 'wait';
    skipBtn.hidden = true;
    pauseBtn.textContent = 'Pause';

    session = createSession({
      chart,
      listener: judgedMode() ? listener : null,
      synth,
      mode,
      speed,
      guide: mode === 'listen' ? true : s.guideSound !== false,
      melody: melodyOn,
      metronome: s.metronome !== false,
      headphones,
      passAccuracy,
      countInBars: 1,
      clock: () => ctx.currentTime,
      outputLatency: outputLatency(),
    });

    sessionOffs = [
      session.on('countin', ({ n }) => {
        if (n > 0) {
          countEl.hidden = false;
          countEl.textContent = String(n);
          setHint(n === 1 ? 'Get ready — count along with the clicks.' : hintEl.textContent);
        } else {
          countEl.hidden = true;
          setHint(defaultHint());
        }
      }),
      session.on('judge', ({ i, result, stats, event, detail, delta }) => {
        root.dispatchEvent(new CustomEvent('kg:player-judge', { bubbles: true, detail: { i, result, delta, detail } }));
        highway.setResult(i, result);
        showJudge(result);
        hudScore.textContent = fmt(stats.score);
        hudStreak.textContent = stats.multiplier > 1 ? `${stats.streak} ×${stats.multiplier}` : String(stats.streak);
        hudAcc.textContent = pct(stats.accuracy);
        skipBtn.hidden = true;
        // A correction belongs to the step it was about: once that step is played (or skipped), take it down.
        if (result !== 'wrong' && mode === 'wait') setHint(defaultHint());
        if (event.type === 'strum' && detail && detail.quietStrings && detail.quietStrings.length && result !== 'wrong') {
          quietHighlight = { chord: event.chord, strings: detail.quietStrings, until: performance.now() + 2500 };
        }
      }),
      session.on('heard', ({ text, event, heard }) => {
        if (text) {
          setHint(text, 'warn', mode === 'wait' ? 0 : 3500);
          hintFor = event ? event.i : -1;
        }
        if (event && event.type === 'strum') highway.flash('warn');
        if (mode === 'wait' && event && event.type === 'strum' && heard) nowKey = '';
      }),
      session.on('wait', (info) => {
        const target = info && info.event ? info.event.i : session && session.target ? session.target.i : -1;
        if (!hintEl.classList.contains('is-warn') || (hintFor >= 0 && target >= 0 && target !== hintFor)) setHint(defaultHint());
      }),
      session.on('stuck', ({ event }) => {
        skipBtn.hidden = false;
        if (!hintEl.classList.contains('is-warn')) {
          setHint(
            event.type === 'strum'
              ? `Waiting for ${chordLabel(event.chord)}. Check your fingers against the diagram, then strum. "Hear it" plays the chord.`
              : `Waiting for ${noteLabel(event.midi)}: ${positionLabel(event.string, event.fret)}. "Hear it" plays the note.`,
            'info',
          );
        }
      }),
      session.on('notice', ({ kind }) => {
        if (kind === 'bleed') {
          const mine = session;
          toast(
            el(
              'span',
              {},
              'I can hear the click through your speaker, so the metronome is muted while I listen. Headphones let you keep it. ',
              el(
                'button',
                {
                  type: 'button',
                  class: 'btn btn--ghost',
                  dataset: { action: 'keep-click' },
                  onClick: () => {
                    if (session === mine) session.keepSound();
                  },
                },
                'That was me tapping — keep the click',
              ),
            ),
            'warn',
            { duration: 9000 },
          );
        } else if (kind === 'noisy') {
          toast('It is quite noisy here, so I may miss soft strums. A quieter spot, or the guitar closer to the microphone, helps.', 'warn', { duration: 7000 });
        }
      }),
      session.on('end', (summary) => finish(summary)),
    ];

    watchAudioState();
    interruptedNote = false;
    setPhase('play');
    hideOverlay();
    updateHeader();
    setHint('Get ready — count along with the clicks.');
    playStartedAt = performance.now();
    requestWakeLock();
    session.start();
    startLoop();
    bringStageIntoView();
  }

  /** The strike line must never sit under a fixed bar: put the top of the player at the top of the screen. */
  function bringStageIntoView() {
    const place = () => {
      if (disposed || phase !== 'play') return;
      const box = root.getBoundingClientRect();
      const stageBox = stage.getBoundingClientRect();
      if (Math.abs(box.top) > 4 || stageBox.bottom > window.innerHeight) root.scrollIntoView({ block: 'start', behavior: 'auto' });
    };
    place();
    // play-mode hides the app header and the lesson's bottom bar, which moves everything: place again after layout
    requestAnimationFrame(place);
  }

  function restart() {
    if (starting) return;
    begin();
  }

  /** Leave the running song: stop everything and go back to the page it lives on. */
  function exitPlay() {
    backToSetup();
    try {
      window.scrollTo(0, 0);
    } catch {
      // not scrollable
    }
    root.dispatchEvent(new CustomEvent('kg:player-exit', { bubbles: true }));
  }

  function togglePause() {
    if (!session || phase !== 'play') return;
    if (session.state === 'paused') {
      interruptedNote = false;
      hideOverlay();
      pauseBtn.textContent = 'Pause';
      resumeAudio().then(() => {
        if (session && session.state === 'paused') {
          session.resume();
          startLoop();
          requestWakeLock(); // the browser drops it whenever the page is hidden
        }
      });
    } else if (session.state !== 'ended' && session.state !== 'stopped') {
      session.pause();
      stopLoop();
      countEl.hidden = true;
      pauseBtn.textContent = 'Resume';
      renderOverlay('paused');
    }
  }

  // ---------------------------------------------------------------------------------- results

  function finish(summary) {
    stopLoop();
    for (const off of sessionOffs) off();
    sessionOffs = [];
    session = null;
    logPractice();
    stopListening();
    countEl.hidden = true;
    lastSummary = summary;

    if (!summary || summary.listened) {
      setPhase('setup');
      renderSettings();
      clear(overlay);
      overlay.hidden = false;
      overlay.append(
        el(
          'div',
          { class: 'kgp-overlay-card' },
          el('p', { class: 'text-xl bold' }, "That's how it goes. Your turn!"),
          el(
            'button',
            {
              type: 'button',
              class: 'btn btn--primary btn--lg kgp-start',
              onClick: () => {
                setMode('wait');
                begin();
              },
            },
            'Try it — Wait for me',
          ),
          el(
            'div',
            { class: 'cluster cluster--center' },
            el(
              'button',
              {
                type: 'button',
                class: 'btn btn--secondary',
                onClick: () => {
                  setMode('tempo');
                  begin();
                },
              },
              'Play in time',
            ),
            el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => begin() }, 'Listen again'),
          ),
        ),
      );
      highway.render(-chart.beatsPerBar);
      root.dispatchEvent(new CustomEvent('kg:player-end', { bubbles: true, detail: summary || { listened: true } }));
      return;
    }

    let saved = null;
    if (!section) {
      if (record && chart.id) {
        try {
          saved = store.recordPlay(chart.id, summary);
        } catch (err) {
          console.error('could not save the result', err);
        }
      }
    } else {
      try {
        store.addXp(3 + Math.round(summary.accuracy * 7));
      } catch {
        // XP is a nicety
      }
    }
    const report = { ...summary, chartId: chart.id, section: section ? { ...section } : summary.section, isSection: !!section, ...(saved || {}) };
    renderResults(summary, saved);
    setPhase('results');
    root.dispatchEvent(new CustomEvent('kg:player-end', { bubbles: true, detail: report }));
    if (!section && typeof onDone === 'function') {
      try {
        onDone(report);
      } catch (err) {
        console.error('onDone failed', err);
      }
    }
  }

  function renderResults(summary, saved) {
    clear(resultsPanel);
    const { stars, accuracy, counts } = summary;
    const headline =
      stars >= 3
        ? 'Brilliant!'
        : accuracy >= 0.93
          ? 'Spot on!'
          : stars === 2
            ? 'Nicely done'
            : stars === 1
              ? 'Good start'
              : summary.total && counts.miss / summary.total >= 0.6
                ? "Let's get you heard"
                : 'This is how it gets learned';

    let timing = '–';
    let timingLabel = 'Timing';
    if (summary.mode === 'tempo' && summary.tendency) {
      const ms = Math.round(Math.abs(summary.timingBias) * 1000);
      timing = summary.tendency === 'rushing' ? `${ms} ms early` : summary.tendency === 'dragging' ? `${ms} ms late` : 'On the beat';
      timingLabel = summary.tendency === 'rushing' ? 'Timing: rushing' : summary.tendency === 'dragging' ? 'Timing: dragging' : 'Timing';
    } else if (summary.mode === 'wait') {
      timing = `${Number.isFinite(summary.firstTime) ? summary.firstTime : summary.counts.perfect}/${summary.total}`;
      timingLabel = 'Right first time';
    }
    const delay = summary.mode === 'tempo' ? summary.deviceDelay : null;
    if (delay) {
      timing = `${Math.abs(delay.ms)} ms ${delay.ms > 0 ? 'late' : 'early'}, evenly`;
      timingLabel = 'Timing: looks like device delay';
    }
    // What the chord listening did and did not check, so "right" never claims more than was heard.
    const checks = summary.checks || { chord: 0, timingOnly: 0 };
    const checkedNote =
      checks.timingOnly > 0 && checks.chord + checks.timingOnly > 0
        ? `${checks.chord} strum${checks.chord === 1 ? ' was' : 's were'} checked for the chord; ${checks.timingOnly} (muted strums, or ones I could not analyse) for timing only.`
        : null;
    let delayBox = null;
    if (delay) {
      const current = Number(settings().latencyMs) || 0;
      const next = Math.max(0, Math.min(400, Math.round((current + delay.ms) / 5) * 5));
      delayBox = el(
        'div',
        { class: 'callout callout--tip', dataset: { role: 'device-delay' } },
        el(
          'p',
          {},
          delay.ms > 0
            ? `Everything was about ${delay.ms} ms late by nearly the same amount, which is what sound delay in a device looks like (Bluetooth headphones and speakers especially).`
            : `Everything was about ${Math.abs(delay.ms)} ms early by nearly the same amount, which usually means the timing delay setting is too high for this device.`,
        ),
        el(
          'div',
          { class: 'cluster' },
          next !== current
            ? el(
                'button',
                {
                  type: 'button',
                  class: 'btn btn--secondary',
                  dataset: { action: 'fix-delay' },
                  onClick: (e) => {
                    try {
                      store.update((st) => {
                        st.settings.latencyMs = next;
                      });
                      toast(`Timing delay set to ${next} ms. Play it again to see the difference.`, 'success', { duration: 5000 });
                      e.currentTarget.disabled = true;
                    } catch (err) {
                      console.error('could not save the timing delay', err);
                    }
                  },
                },
                `Adjust for this delay (${next} ms)`,
              )
            : null,
          el('a', { class: 'btn btn--ghost', href: '#/settings' }, 'Measure it in Settings'),
        ),
      );
    }

    const weak = el('div', { class: 'kgp-weak' });
    if (summary.weakChanges.length) {
      weak.append(
        el(
          'div',
          { class: 'kgp-weak-row' },
          el('span', { class: 'tag' }, 'Tricky changes'),
          summary.weakChanges.map(([a, b]) => el('span', { class: 'kgp-change' }, `${chordLabel(a)} → ${chordLabel(b)}`)),
        ),
      );
    }
    if (summary.weakChords.length) {
      weak.append(
        el(
          'div',
          { class: 'kgp-weak-row' },
          el('span', { class: 'tag' }, 'Chords to check'),
          summary.weakChords.map((name) => el('div', { class: 'diagram' }, chordDiagram(name, { size: 'sm', leftHanded: leftHanded(), capo: chart.capo }))),
        ),
      );
    }
    if (summary.weakStrings.length) {
      weak.append(
        el(
          'div',
          { class: 'kgp-weak-row' },
          el('span', { class: 'tag' }, 'Strings to watch'),
          summary.weakStrings.map((sNum) =>
            el('span', { class: 'row', style: { gap: 'var(--s-2)' } }, el('span', { class: `string-swatch string-${sNum}`, 'aria-hidden': 'true' }, String(sNum)), shortStringLabel(sNum)),
          ),
        ),
      );
    }

    const sec = summary.section;
    const slowerPct = Math.round(Math.max(0.5, Math.min(0.7, speed - 0.2)) * 100);
    const actions = el('div', { class: 'kgp-actions' });
    if (section) {
      add(
        actions,
        el('button', { type: 'button', class: 'btn btn--primary', onClick: () => begin() }, 'Again'),
        speed < 1
          ? el(
              'button',
              {
                type: 'button',
                class: 'btn btn--secondary',
                onClick: () => {
                  speed = Math.min(1, speed + 0.1);
                  begin();
                },
              },
              `Again, a little faster (${Math.round(Math.min(1, speed + 0.1) * 100)}%)`,
            )
          : null,
        el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => useChart(fullChart, null, { nextSpeed: 1 }) }, 'Back to the full song'),
      );
    } else {
      if (sec && summary.accuracy < 0.93) {
        const label = sec.whole
          ? `Practise it slower (${slowerPct}%)`
          : `Practise the hard bit slower — bars ${sec.fromBar + 1}–${sec.toBar + 1} at ${slowerPct}%`;
        actions.append(
          el(
            'button',
            {
              type: 'button',
              class: 'btn btn--primary',
              dataset: { action: 'practise-section' },
              onClick: () => {
                if (sec.whole) {
                  speed = slowerPct / 100;
                  begin();
                  return;
                }
                const part = sectionChart(fullChart, sec.fromBar, sec.toBar);
                if (!part) {
                  begin();
                  return;
                }
                useChart(part, { fromBar: sec.fromBar, toBar: sec.toBar }, { nextSpeed: slowerPct / 100 });
              },
            },
            label,
          ),
        );
      }
      actions.append(
        el('button', { type: 'button', class: `btn ${actions.childElementCount ? 'btn--secondary' : 'btn--primary'}`, dataset: { action: 'again' }, onClick: () => begin() }, 'Play again'),
      );
      if (summary.mode === 'wait' && summary.accuracy >= 0.8) {
        actions.append(
          el(
            'button',
            {
              type: 'button',
              class: 'btn btn--secondary',
              onClick: () => {
                setMode('tempo');
                begin();
              },
            },
            'Now try it in time (Play)',
          ),
        );
      }
      actions.append(el('button', { type: 'button', class: 'btn btn--ghost', onClick: () => backToSetup() }, 'Change mode or speed'));
    }

    resultsPanel.dataset.accuracy = accuracy.toFixed(4);
    resultsPanel.dataset.hits = String(summary.hits);
    resultsPanel.dataset.total = String(summary.total);
    resultsPanel.dataset.stars = String(stars);
    resultsPanel.dataset.mode = summary.mode;

    add(
      resultsPanel,
      el('div', { class: 'tag' }, section ? `Practice — ${chart.title}` : chart.title || 'Results'),
      el(
        'div',
        { class: 'results-stars stars', role: 'img', 'aria-label': `${stars} of 3 stars` },
        [0, 1, 2].map((k) => el('span', { class: `star${k < stars ? ' is-on' : ''}`, 'aria-hidden': 'true' }, '★')),
      ),
      el('h2', { class: 'text-xl' }, headline),
      el('div', { class: 'results-score' }, `${fmt(summary.score)} points`),
      el(
        'div',
        { class: 'results-grid' },
        el('div', { class: 'hud-stat' }, el('span', { class: 'hud-value' }, pct(accuracy)), el('span', { class: 'hud-label' }, 'Accuracy')),
        el('div', { class: 'hud-stat' }, el('span', { class: 'hud-value' }, String(summary.maxStreak)), el('span', { class: 'hud-label' }, 'Best streak')),
        el('div', { class: 'hud-stat' }, el('span', { class: 'hud-value', style: { fontSize: 'var(--fs-lg)' } }, timing), el('span', { class: 'hud-label' }, timingLabel)),
      ),
      el(
        'div',
        { class: 'kgp-counts' },
        (summary.mode === 'wait' ? WAIT_COUNT_LABELS : COUNT_LABELS).filter(([key]) => counts[key] > 0).map(([key, label]) =>
          el('span', { class: `badge ${key === 'perfect' || key === 'good' ? 'badge--ok' : key === 'early' || key === 'late' ? 'badge--warn' : 'badge--err'}`, dataset: { count: key } }, `${label} ${counts[key]}`),
        ),
      ),
      el(
        'div',
        { class: 'cluster cluster--center' },
        saved ? el('span', { class: 'badge badge--primary' }, `+${saved.xpGained} XP`) : null,
        saved && saved.newBest && summary.hits > 0 ? el('span', { class: 'badge badge--ok' }, 'New personal best') : null,
        showPassLine && !section
          ? el('span', { class: `badge ${summary.passed ? 'badge--ok' : 'badge--warn'}` }, summary.passed ? `Passed (target ${pct(passAccuracy)})` : `Target ${pct(passAccuracy)} — not yet`)
          : null,
        speed < 1 ? el('span', { class: 'badge' }, `${Math.round(speed * 100)}% speed`) : null,
      ),
      summary.starCap < 3 && accuracy >= 0.8 && !section
        ? el('p', { class: 'text-dim text-sm' }, 'The third star is earned in Play mode at 90% speed or more.')
        : null,
      checkedNote ? el('p', { class: 'text-dim text-sm', dataset: { role: 'checks' } }, checkedNote) : null,
      delayBox,
      weak.childElementCount ? weak : null,
      el(
        'div',
        { class: 'results-tips' },
        el('h3', { class: 'section-title' }, summary.tips.length > 1 ? 'What to do next' : 'Tip'),
        el('ul', { class: 'tip-list' }, summary.tips.map((tip) => el('li', {}, tip))),
        el('p', { class: 'text-faint text-sm' }, 'Chord and string remarks are best guesses from the microphone — treat them as hints and trust your ears too.'),
      ),
      actions,
    );
    const first = actions.querySelector('button');
    if (first) first.focus({ preventScroll: true });
    resultsPanel.scrollIntoView?.({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  // ---------------------------------------------------------------------------------- page-level events

  function onKey(e) {
    if (phase !== 'play' || e.code !== 'Space' || e.repeat) return;
    const tag = (e.target && e.target.tagName) || '';
    if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(tag)) return;
    e.preventDefault();
    togglePause();
  }

  function onVisibility() {
    if (document.hidden && session && phase === 'play' && session.state !== 'paused') togglePause();
    else if (!document.hidden && session && phase === 'play' && session.state !== 'paused') requestWakeLock();
  }

  // The session's clock is the audio clock. When the browser or the system stops it (a phone call, an
  // alarm, the audio route changing), the song would freeze with no explanation: pause and say why.
  function onAudioState() {
    let running = true;
    try {
      running = getAudioContext().state === 'running';
    } catch {
      running = true;
    }
    if (running || !session || phase !== 'play') return;
    if (session.state === 'paused' || session.state === 'ended' || session.state === 'stopped') return;
    togglePause();
    interruptedNote = true;
    renderOverlay('paused');
  }
  let audioStateCtx = null;
  function watchAudioState() {
    try {
      const ctx = getAudioContext();
      if (ctx === audioStateCtx || typeof ctx.addEventListener !== 'function') return;
      if (audioStateCtx) audioStateCtx.removeEventListener('statechange', onAudioState);
      audioStateCtx = ctx;
      ctx.addEventListener('statechange', onAudioState);
    } catch {
      // no audio yet
    }
  }

  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibility);

  // ---------------------------------------------------------------------------------- go

  backToSetup();

  return function cleanup() {
    if (disposed) return;
    disposed = true;
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVisibility);
    if (audioStateCtx) audioStateCtx.removeEventListener('statechange', onAudioState);
    audioStateCtx = null;
    clearTimeout(hintTimer);
    teardownSession();
    stopListening();
    listener = null;
    if (highway) highway.destroy();
    highway = null;
    releaseWakeLock();
    document.body.classList.remove('play-mode');
    root.remove();
  };
}
