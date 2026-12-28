// views/shell-common.js — helpers shared by the SHELL views (home, learn, lesson, songs, progress, reference,
// settings): small UI-only preferences, safe dynamic imports, shared icons/labels and component CSS.

import { el, svg, injectStyles, toast } from '../core/dom.js';

// ---------------------------------------------------------------------------------------------
// UI-only preferences (first-run wizard position, song filters). Learning progress lives in core/store.js;
// this is deliberately separate so it never gets mixed into backups.
// ---------------------------------------------------------------------------------------------

const UI_KEY = 'kg.ui.v1';
let uiCache = null;

function uiLoad() {
  if (uiCache) return uiCache;
  try {
    const raw = globalThis.localStorage?.getItem(UI_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    uiCache = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    uiCache = {};
  }
  return uiCache;
}

export const ui = {
  get(key, fallback = undefined) {
    const value = uiLoad()[key];
    return value === undefined ? fallback : value;
  },
  set(key, value) {
    uiLoad()[key] = value;
    try {
      globalThis.localStorage?.setItem(UI_KEY, JSON.stringify(uiCache));
    } catch {
      // Storage blocked or full: the preference simply lasts for this visit only.
    }
  },
  clear() {
    uiCache = {};
    try {
      globalThis.localStorage?.removeItem(UI_KEY);
    } catch {
      // ignore
    }
  },
};

// ---------------------------------------------------------------------------------------------
// Embedded components (the player and the practice drills): mount(host, options) → cleanup.
// ---------------------------------------------------------------------------------------------

/**
 * Mount a component into `host`. If it throws while starting, the learner sees a plain message instead of
 * a blank step, and the error is logged. → a cleanup function that is always safe to call.
 */
export function mountComponent(host, mount, options) {
  let cleanup = null;
  try {
    const result = mount(host, options);
    cleanup = typeof result === 'function' ? result : null;
  } catch (err) {
    console.error('A practice activity failed to start', err);
    host.replaceChildren(el('p', { class: 'callout callout--error', role: 'alert' },
      'This activity could not start. Reload the page and try again; your progress is saved.'));
  }
  return () => {
    const fn = cleanup;
    cleanup = null;
    if (fn) safely(fn);
  };
}

export function safely(fn) {
  try {
    return fn();
  } catch (err) {
    console.error(err);
    return undefined;
  }
}

// ---------------------------------------------------------------------------------------------
// Labels and small pieces of UI
// ---------------------------------------------------------------------------------------------

export const STYLE_LABELS = {
  traditional: 'Traditional',
  indian: 'Indian traditional',
  'bollywood-style': 'Bollywood style',
  pop: 'Pop',
  rock: 'Rock',
  blues: 'Blues',
  fingerstyle: 'Fingerstyle',
  custom: 'My song',
};

export const ARRANGEMENT_LABELS = { melody: 'Melody', chords: 'Chords', fingerstyle: 'Fingerstyle' };

export const DIFFICULTY_LABELS = ['', 'Very easy', 'Easy', 'Medium', 'Hard', 'Very hard'];

const ICON_PATHS = {
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  play: 'M8 5.5v13l11-6.5z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  flame: 'M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3-1.9-4.7-3.2-6.6-.6 1.5-1.4 2.2-2.4 2.6.3-2.7-.7-5.3-3.4-7.3.2 3-1.2 4.6-2.3 6.3-1 1.4-1.7 2.9-1.7 4.800C5.5 18.3 8.1 21 12 21z',
  mic: 'M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15zM5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  star: 'M12 3.500l2.6 5.4 5.9.800-4.3 4.1 1 5.900L12 16.900l-5.2 2.8 1-5.9-4.3-4.1 5.9-.800z',
  tuner: 'M12 21v-7M8 3v7a4 4 0 0 0 8 0V3',
  chords: 'M5 4h14v16H5zM5 9.3h14M5 14.6h14M9.7 4v16M14.3 4v16',
  songs: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  mysongs: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  book: 'M6 3.5h10.5a2 2 0 0 1 2 2V20.5H7.5a1.5 1.5 0 0 1 0-3H18.5M9.5 8h5.5M9.5 11.5h5.5',
  metronome: 'M8.5 3.500h7L19 20.500H5zM12 16l4-9M9 12.500h6',
  chart: 'M4 20h16M7 20v-6M12 20V5M17 20v-9',
  settings: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8',
  ear: 'M7 9.500a5 5 0 0 1 10 0c0 3-2.5 3.5-2.5 6a3 3 0 0 1-5.7 1.300M10 10a2 2 0 0 1 4 0',
  list: 'M8 6.500h12M8 12h12M8 17.500h12M4 6.500h.010M4 12h.010M4 17.500h.01',
};

/** A small line icon. Always decorative: pair it with text. */
export function icon(name, { filled = false } = {}) {
  return svg(
    'svg',
    {
      class: 'icon', viewBox: '0 0 24 24', width: 24, height: 24, fill: filled ? 'currentColor' : 'none', stroke: 'currentColor',
      'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
    },
    svg('path', { d: ICON_PATHS[name] || ICON_PATHS.arrow }),
  );
}

/** ★★☆ with an accessible label. */
export function starRow(count, max = 3) {
  const n = Math.max(0, Math.min(max, Math.round(Number(count) || 0)));
  return el(
    'span',
    { class: 'stars', role: 'img', 'aria-label': `${n} of ${max} stars` },
    Array.from({ length: max }, (_, i) => el('span', { class: ['star', i < n && 'is-on'], 'aria-hidden': 'true' }, '★')),
  );
}

/** Five difficulty pips with an accessible label. */
export function difficultyPips(level) {
  const n = Math.max(1, Math.min(5, Math.round(Number(level) || 1)));
  return el(
    'span',
    { class: 'difficulty', role: 'img', 'aria-label': `Difficulty ${n} of 5: ${DIFFICULTY_LABELS[n]}` },
    Array.from({ length: 5 }, (_, i) => el('span', { class: ['difficulty-pip', i < n && 'is-on'] })),
  );
}

/** Text content of a piece of trusted lesson / handbook HTML (for search and previews). */
// Lessons and handbook pages name the app's tools in bold ("open the <strong>Metronome</strong>"). Those
// names become links, so the learner can tap straight through instead of hunting in the menu.
const APP_PLACES = {
  tuner: '#/tuner', 'the tuner': '#/tuner', metronome: '#/tools/metronome', 'one-minute changes': '#/tools/changes', 'chord changes': '#/tools/changes',
  'strumming trainer': '#/tools/strum', 'ear training': '#/tools/ear', 'ear trainer': '#/tools/ear', 'scale explorer': '#/tools/scales',
  'note finder': '#/tools/fretboard', 'capo & transpose': '#/tools/capo', 'capo tool': '#/tools/capo', 'backing band': '#/tools/backing',
  'my songs': '#/mysongs', settings: '#/settings', 'chord library': '#/chords', handbook: '#/reference', songs: '#/songs', tools: '#/tools',
  progress: '#/progress',
};
export function linkAppNames(html) {
  return String(html || '').replace(/(<a\b[^>]*>[\s\S]*?<\/a>)|<strong>([^<]{4,40})<\/strong>/g, (all, link, name) => {
    if (link) return link;
    const key = name.replace(/&amp;/g, '&').replace(/^Tools\s*(→|&rarr;|>)\s*/i, '').trim().toLowerCase();
    const href = APP_PLACES[key];
    return href ? `<a href="${href}"><strong>${name}</strong></a>` : all;
  });
}

export function plainText(html) {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function percent(value) {
  return `${Math.round(Math.max(0, Math.min(1, Number(value) || 0)) * 100)}%`;
}

/** Announce newly earned badges. */
export function announceAchievements(defs) {
  for (const def of defs || []) toast(`Badge earned: ${def.title}`, 'success', { duration: 5000 });
}

const CONFETTI_COLORS = ['--string-6', '--string-5', '--string-4', '--string-3', '--string-2', '--string-1', '--primary', '--ok'];

/**
 * A light burst of confetti over `host` (which must be position: relative). Purely decorative: it is
 * invisible when animations are switched off, and removes itself.
 */
export function celebrate(host, pieces = 22) {
  if (!host) return;
  const layer = el('div', { class: 'sh-confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < pieces; i++) {
    const left = 4 + ((i * 37) % 92);
    const delay = (i % 7) * 45;
    const drift = ((i * 53) % 61) - 30;
    const spin = 180 + ((i * 97) % 360);
    layer.append(
      el('span', {
        class: 'sh-confetti-piece',
        style: {
          left: `${left}%`,
          background: `var(${CONFETTI_COLORS[i % CONFETTI_COLORS.length]})`,
          animationDelay: `${delay}ms`,
          '--drift': `${drift}px`,
          '--spin': `${spin}deg`,
          borderRadius: i % 3 === 0 ? '50%' : '2px',
        },
      }),
    );
  }
  host.append(layer);
  setTimeout(() => layer.remove(), 2200);
}

// ---------------------------------------------------------------------------------------------
// Component CSS (built from the design tokens; selectors are prefixed sh-)
// ---------------------------------------------------------------------------------------------

const CSS = `
.sh-confetti { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 5; }
.sh-confetti-piece { position: absolute; top: -12px; width: 8px; height: 12px; opacity: 0; animation: sh-confetti-fall 1500ms var(--ease) forwards; }
@keyframes sh-confetti-fall {
  0% { opacity: 0; transform: translate(0, 0) rotate(0deg); }
  12% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--drift, 0px), 240px) rotate(var(--spin, 360deg)); }
}
.sh-rel { position: relative; }
.sh-filters > summary { list-style: none; width: fit-content; cursor: pointer; margin-left: calc(-1 * var(--s-3)); }
.sh-filters > summary::-webkit-details-marker { display: none; }
.sh-filters > summary::after { content: "›"; margin-left: 6px; display: inline-block; transition: transform var(--dur) var(--ease); }
.sh-filters[open] > summary::after { transform: rotate(90deg); }
.sh-more > summary { list-style: none; width: fit-content; cursor: pointer; }
.sh-more > summary::-webkit-details-marker { display: none; }
.sh-more[open] > summary { display: none; }
.sh-seg .segmented-option { min-height: var(--tap); }
.sh-link-tap { min-height: var(--tap); padding: 0 var(--s-2); display: inline-flex; align-items: center; }

.sh-hero { display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); flex-wrap: wrap; }
.sh-hero-stats { display: flex; gap: var(--s-2); flex-wrap: wrap; }
.sh-pill { display: inline-flex; align-items: center; gap: 6px; min-height: var(--tap); padding: 6px 14px; border-radius: var(--radius-pill); color: var(--text); text-decoration: none; background: var(--surface-2); border: 1px solid var(--border); font-size: var(--fs-sm); font-weight: 700; white-space: nowrap; }
.sh-pill .icon { width: 1.1em; height: 1.1em; }
.sh-pill--hot { color: var(--primary); border-color: var(--primary); background: var(--primary-soft); }

.sh-continue { display: flex; flex-direction: column; gap: var(--s-3); }
.sh-continue-row { display: flex; align-items: center; gap: var(--s-4); }
.sh-continue-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
@media (max-width: 520px) { .sh-continue-row { flex-direction: column; align-items: stretch; } }

.sh-plan { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--s-2); }
.sh-plan-item { display: flex; align-items: center; gap: var(--s-3); padding: var(--s-3); min-height: 64px; border-radius: var(--radius); background: var(--surface-2); border: 1px solid transparent; color: var(--text); text-decoration: none; }
a.sh-plan-item:hover { border-color: var(--border-strong); text-decoration: none; }
.sh-plan-num { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; background: var(--surface-3); color: var(--text-dim); font-size: var(--fs-sm); }
.sh-plan-item--main .sh-plan-num { background: var(--primary); color: var(--on-primary); }
.sh-plan-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sh-plan-title { font-weight: 700; }
.sh-plan-detail { font-size: var(--fs-sm); color: var(--text-dim); }
.sh-plan-end { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 2px; font-size: var(--fs-sm); color: var(--text-dim); white-space: nowrap; }
.sh-plan-end .icon { color: var(--primary); }

.sh-tile { display: flex; flex-direction: column; align-items: flex-start; gap: var(--s-2); padding: var(--s-3) var(--s-4); min-height: 84px; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--border); color: var(--text); text-decoration: none; }
.sh-tile:hover { background: var(--surface-2); border-color: var(--border-strong); text-decoration: none; }
.sh-tile .icon { color: var(--primary); width: 26px; height: 26px; }
.sh-tile-title { font-weight: 700; }
.sh-tile-sub { font-size: var(--fs-xs); color: var(--text-dim); }

.sh-wizard { position: relative; overflow: hidden; }
.sh-wizard-steps { display: flex; gap: var(--s-2); list-style: none; margin: 0; padding: 0; flex-wrap: wrap; }
.sh-wizard-step { display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-sm); color: var(--text-faint); font-weight: 700; }
.sh-wizard-step-num { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: var(--surface-3); font-size: var(--fs-xs); }
.sh-wizard-step.is-current { color: var(--text); }
.sh-wizard-step.is-current .sh-wizard-step-num { background: var(--primary); color: var(--on-primary); }
.sh-wizard-step.is-done { color: var(--ok); }
.sh-wizard-step.is-done .sh-wizard-step-num { background: var(--ok-soft); color: var(--ok); }
.sh-wizard-step + .sh-wizard-step::before { content: ""; width: 14px; height: 2px; background: var(--border); margin-right: 2px; }
@media (max-width: 480px) { .sh-wizard-step:not(.is-current) .sh-wizard-step-label { display: none; } }
.sh-heard { font-size: var(--fs-xl); font-weight: 800; }
.sh-promise { display: grid; gap: var(--s-3); }
@media (min-width: 640px) { .sh-promise { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.sh-promise-item { display: flex; gap: var(--s-3); align-items: flex-start; padding: var(--s-3); background: var(--surface-2); border-radius: var(--radius); }
.sh-promise-item .icon { color: var(--primary); flex: none; width: 26px; height: 26px; }

.sh-level { border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); }
.sh-level[open] { background: transparent; border-color: transparent; }
.sh-level > summary { list-style: none; display: flex; align-items: center; gap: var(--s-3); padding: var(--s-3) var(--s-4); cursor: pointer; min-height: 72px; border-radius: var(--radius-lg); }
.sh-level > summary::-webkit-details-marker { display: none; }
.sh-level[open] > summary { background: var(--surface); border: 1px solid var(--border); }
.sh-level > summary:hover { background: var(--surface-2); }
.sh-level-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sh-level-title { font-size: var(--fs-lg); font-weight: 800; }
.sh-level-desc { font-size: var(--fs-sm); color: var(--text-dim); }
.sh-level:not([open]) .sh-level-desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sh-level-chevron { flex: none; transition: transform var(--dur) var(--ease); color: var(--text-dim); }
.sh-level[open] .sh-level-chevron { transform: rotate(90deg); }
.sh-level-body { display: flex; flex-direction: column; gap: var(--s-2); padding: var(--s-3) 0 var(--s-2) var(--s-4); margin-left: var(--s-5); border-left: 2px solid var(--border); }
@media (max-width: 520px) { .sh-level-body { margin-left: var(--s-3); padding-left: var(--s-3); } }
.sh-node-num { flex: none; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; background: var(--surface-3); color: var(--text-dim); }
.is-done > .sh-node-num { background: var(--ok-soft); color: var(--ok); }
.is-current > .sh-node-num { background: var(--primary); color: var(--on-primary); }
.sh-node-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sh-node-title { font-weight: 700; }
.sh-node-sub { font-size: var(--fs-sm); color: var(--text-dim); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sh-node-end { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; font-size: var(--fs-xs); color: var(--text-dim); white-space: nowrap; }
button.path-node { font: inherit; cursor: pointer; }

.sh-lesson-head { display: flex; flex-direction: column; gap: var(--s-2); }
.sh-lesson-title { font-size: var(--fs-xl); font-weight: 800; line-height: 1.2; }
.sh-lesson-meta { display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); font-size: var(--fs-sm); color: var(--text-dim); }
.lesson-step .section-title { margin-bottom: var(--s-2); }
.sh-step-title { font-size: var(--fs-2xl); line-height: 1.2; }
.sh-chord-top { display: flex; gap: var(--s-5); align-items: flex-start; flex-wrap: wrap; }
.sh-chord-diagram { flex: 1 1 300px; min-width: 0; max-width: 460px; display: flex; flex-direction: column; align-items: center; gap: var(--s-3); background: var(--surface-2); border-radius: var(--radius); padding: var(--s-4); margin: 0 auto; }
.sh-chord-info { flex: 2 1 300px; min-width: 0; display: flex; flex-direction: column; gap: var(--s-3); }
.sh-fingering { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.sh-fingering li { padding-left: 1.2rem; position: relative; }
.sh-fingering li::before { content: ""; position: absolute; left: 0.2rem; top: 0.6em; width: 6px; height: 6px; border-radius: 50%; background: var(--primary); }
.sh-quiz-q { font-weight: 700; font-size: var(--fs-lg); }
.sh-step-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.sh-step-link { display: flex; align-items: center; gap: var(--s-3); width: 100%; min-height: var(--tap); padding: var(--s-2) var(--s-3); border-radius: var(--radius-sm); background: transparent; border: 1px solid transparent; color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.sh-step-link:hover { background: var(--surface-2); }
.sh-step-link.is-current { border-color: var(--primary); background: var(--primary-soft); }
.sh-step-link .sh-step-kind { flex: none; width: 76px; font-size: var(--fs-xs); text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-dim); font-weight: 700; }
.sh-step-link .sh-step-state { flex: none; margin-left: auto; font-size: var(--fs-xs); color: var(--text-dim); }
.sh-done-hero { position: relative; overflow: hidden; align-items: center; text-align: center; }
.sh-done-title { font-size: var(--fs-3xl); line-height: 1.1; }
.sh-timer { font-size: var(--fs-3xl); font-weight: 800; font-variant-numeric: tabular-nums; }

.sh-song-meta { display: flex; flex-wrap: wrap; gap: var(--s-2); align-items: center; font-size: var(--fs-sm); color: var(--text-dim); }
.sh-song-chords { display: flex; flex-wrap: wrap; gap: 4px; }
.sh-chordtag { font-size: var(--fs-xs); font-weight: 700; padding: 2px 8px; border-radius: var(--radius-pill); background: var(--surface-3); color: var(--text); }
.sh-filter { display: flex; flex-direction: column; gap: var(--s-2); }
.sh-filter-label { font-size: var(--fs-xs); text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-dim); }

.sh-cal { display: grid; grid-template-columns: auto repeat(var(--weeks, 12), minmax(0, 1fr)); gap: 4px; align-items: center; }
.sh-cal-day { font-size: var(--fs-xs); color: var(--text-faint); padding-right: 4px; }
.sh-cal-cell { aspect-ratio: 1; max-width: 28px; width: 100%; border-radius: 4px; background: var(--surface-3); justify-self: center; }
.sh-cal-cell[data-level="1"] { background: color-mix(in srgb, var(--primary) 35%, var(--surface-3)); }
.sh-cal-cell[data-level="2"] { background: color-mix(in srgb, var(--primary) 65%, var(--surface-3)); }
.sh-cal-cell[data-level="3"] { background: var(--primary); }
.sh-cal-cell.is-future { background: transparent; border: 1px dashed var(--border); }
.sh-cal-cell.is-today { outline: 2px solid var(--text); outline-offset: 1px; }
.sh-cal-legend { display: flex; align-items: center; gap: 6px; font-size: var(--fs-xs); color: var(--text-dim); }
.sh-cal-legend .sh-cal-cell { width: 14px; }

.sh-bars { display: grid; grid-template-columns: repeat(var(--bars, 7), minmax(0, 1fr)); gap: var(--s-2); align-items: end; height: 150px; }
.sh-bar-col { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; height: 100%; min-width: 0; }
.sh-bar-value { font-size: var(--fs-xs); color: var(--text-dim); font-variant-numeric: tabular-nums; }
.sh-bar { width: 100%; max-width: 36px; border-radius: 6px 6px 2px 2px; background: var(--primary); min-height: 2px; }
.sh-bar.is-empty { background: var(--surface-3); }
.sh-bar.is-goal { background: var(--ok); }
.sh-bar-label { font-size: var(--fs-xs); color: var(--text-dim); }
.sh-bar-col.is-today .sh-bar-label { color: var(--text); font-weight: 800; }
.sh-chart-key { display: flex; flex-wrap: wrap; gap: var(--s-3); font-size: var(--fs-xs); color: var(--text-dim); }
.sh-key-swatch { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; vertical-align: baseline; }

.sh-levelrow { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px var(--s-3); align-items: center; }
.sh-levelrow .progress { grid-column: 1 / -1; }
.sh-spark { display: block; width: 100%; height: 44px; }
.sh-spark-line { fill: none; stroke: var(--primary); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.sh-spark-dot { fill: var(--primary); }
.sh-spark-target { stroke: var(--text-faint); stroke-width: 1; stroke-dasharray: 3 4; }
.sh-badge { display: flex; gap: var(--s-3); align-items: flex-start; padding: var(--s-3); border-radius: var(--radius); background: var(--surface); border: 1px solid var(--border); }
.sh-badge-mark { flex: none; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: var(--surface-3); color: var(--text-faint); }
.sh-badge.is-earned { border-color: var(--primary); }
.sh-badge.is-earned .sh-badge-mark { background: var(--primary); color: var(--on-primary); }
.sh-badge-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sh-badge-title { font-weight: 700; }
.sh-badge-desc { font-size: var(--fs-sm); color: var(--text-dim); }
.sh-badge .progress { margin-top: 4px; }

.sh-ref-hit mark, .sh-mark { background: var(--primary-soft); color: var(--text); border-radius: 3px; padding: 0 2px; }
.sh-setting-control { flex: none; display: flex; align-items: center; gap: var(--s-2); }
.sh-range-row { display: flex; align-items: center; gap: var(--s-3); width: 100%; }
.sh-range-row .range { flex: 1; min-width: 0; }
.sh-range-value { flex: none; min-width: 64px; text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
.sh-field-row { display: flex; flex-direction: column; gap: var(--s-2); padding: var(--s-3) var(--s-4); }
.sh-field-row + .sh-field-row { border-top: 1px solid var(--border); }
.sh-calib-dots { display: flex; gap: 6px; }
.sh-calib-dot { width: 14px; height: 14px; border-radius: 50%; background: var(--surface-3); }
.sh-calib-dot.is-heard { background: var(--ok); }
.sh-calib-dot.is-missed { background: var(--err-soft); border: 1px solid var(--err); }
.sh-calib-dot.is-now { outline: 2px solid var(--primary); outline-offset: 2px; }
`;

export function ensureShellStyles() {
  injectStyles('shell', CSS);
}
