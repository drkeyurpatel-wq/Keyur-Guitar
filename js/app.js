// app.js — application shell: persistent navigation + hash router.
//
// Every view module default-exports { id, title, mount(container, params) → cleanup? }.
// `params` is the list of path segments after the route id: '#/lesson/l1-03' → mount(main, ['l1-03']).
// The cleanup returned by mount() MUST stop any audio, microphone or animation loop the view started.
//
// Body / html hooks other modules may rely on:
//   body.play-mode                    add while a full-screen play session runs (hides the nav on phones);
//                                     the router removes it on every navigation.
//   html[data-route="<id>"]           the current route id
//   html[data-reduced-motion="true"]  mirrors store settings.reducedMotion
//   html[data-left-handed="true"]     mirrors store settings.leftHanded

import { el, svg, clear, toast } from './core/dom.js';
import store from './core/store.js';

import home from './views/home.js';
import learn from './views/learn.js';
import lesson from './views/lesson.js';
import songs from './views/songs.js';
import song from './views/song.js';
import tuner from './views/tuner.js';
import chords from './views/chords.js';
import tools from './views/tools.js';
import mysongs from './views/mysongs.js';
import progress from './views/progress.js';
import reference from './views/reference.js';
import settings from './views/settings.js';

const APP_NAME = 'Guitar Teacher';
const DEFAULT_ROUTE = 'home';

const ROUTES = { home, learn, lesson, songs, song, tuner, chords, tools, mysongs, progress, reference, settings };

// Which primary tab is highlighted for each route.
const TAB_OF = {
  home: 'home', learn: 'learn', lesson: 'learn', songs: 'songs', song: 'songs', mysongs: 'songs',
  tools: 'tools', tuner: 'tools', chords: 'tools', progress: 'progress', reference: null, settings: null,
};

const ICONS = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5',
  learn: 'M4 5.5c2.7-1 5.3-1 8 .5 2.7-1.5 5.3-1.5 8-.5v13c-2.7-1-5.3-1-8 .5-2.7-1.5-5.3-1.5-8-.5zM12 6v13',
  songs: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  tools: 'M5 4v6M5 14v6M12 4v2M12 10v10M19 4v9M19 17v3M3 12h4M10 8h4M17 15h4',
  progress: 'M4 20h16M7 20v-6M12 20V5M17 20v-9',
  tuner: 'M12 21v-7M8 3v7a4 4 0 0 0 8 0V3',
  chords: 'M5 4h14v16H5zM5 9.3h14M5 14.6h14M9.7 4v16M14.3 4v16',
  mysongs: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  reference: 'M6 3.5h10.5a2 2 0 0 1 2 2V20.5H7.5a1.5 1.5 0 0 1 0-3H18.5M9.5 8h5.5M9.5 11.5h5.5',
  settings: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8',
};

function icon(name) {
  return svg(
    'svg',
    { class: 'icon', viewBox: '0 0 24 24', width: 24, height: 24, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { d: ICONS[name] }),
  );
}

const PRIMARY_NAV = [
  { id: 'home', label: 'Home' },
  { id: 'learn', label: 'Learn' },
  { id: 'songs', label: 'Songs' },
  { id: 'tools', label: 'Tools' },
  { id: 'progress', label: 'Progress' },
];

const SECONDARY_NAV = [
  { id: 'tuner', label: 'Tuner' },
  { id: 'chords', label: 'Chord Library' },
  { id: 'mysongs', label: 'My Songs' },
  { id: 'reference', label: 'Handbook' },
  { id: 'settings', label: 'Settings' },
];

const headerEl = document.getElementById('app-header');
const navEl = document.getElementById('app-nav');
const mainEl = document.getElementById('view');

function navLink(item, cls) {
  return el('a', { class: cls, href: `#/${item.id}`, dataset: { nav: item.id } }, icon(item.id), el('span', { class: 'nav-label' }, item.label));
}

function buildShell() {
  clear(headerEl).append(
    el('a', { class: 'brand', href: '#/home', 'aria-label': `${APP_NAME} — home` }, brandMark(), el('span', { class: 'brand-name' }, APP_NAME)),
    el(
      'div',
      { class: 'app-header-actions' },
      el('a', { class: 'btn btn--ghost btn--sm header-link', href: '#/tuner', dataset: { nav: 'tuner' } }, icon('tuner'), el('span', {}, 'Tuner')),
      el('a', { class: 'btn btn--ghost btn--sm btn--icon header-link', href: '#/settings', 'aria-label': 'Settings', dataset: { nav: 'settings' } }, icon('settings')),
    ),
  );

  clear(navEl).append(
    el('a', { class: 'brand nav-brand', href: '#/home', 'aria-label': `${APP_NAME} — home` }, brandMark(), el('span', { class: 'brand-name' }, APP_NAME)),
    el('div', { class: 'nav-primary' }, PRIMARY_NAV.map((item) => navLink(item, 'nav-item'))),
    el(
      'div',
      { class: 'nav-secondary' },
      el('p', { class: 'nav-heading' }, 'More'),
      SECONDARY_NAV.map((item) => navLink(item, 'nav-item nav-item--secondary')),
    ),
  );
}

function brandMark() {
  // A sound hole with six strings.
  return svg(
    'svg',
    { class: 'brand-mark', viewBox: '0 0 32 32', width: 32, height: 32, 'aria-hidden': 'true', focusable: 'false' },
    svg('circle', { cx: 16, cy: 16, r: 14.5, fill: 'var(--primary)' }),
    svg('circle', { cx: 16, cy: 16, r: 7.5, fill: 'var(--bg)' }),
    [9.5, 12.1, 14.7, 17.3, 19.9, 22.5].map((x, i) =>
      svg('line', { x1: x, y1: 2.5, x2: x, y2: 29.5, stroke: `var(--string-${6 - i})`, 'stroke-width': 1.5 - i * 0.14 }),
    ),
  );
}

function highlightNav(routeId) {
  const tab = TAB_OF[routeId] ?? null;
  for (const link of document.querySelectorAll('[data-nav]')) {
    const id = link.dataset.nav;
    const isPrimary = link.closest('.nav-primary') !== null;
    const active = isPrimary ? id === tab : id === routeId;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function parseHash(hash) {
  const parts = String(hash || '')
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
  return { id: parts[0] || '', params: parts.slice(1) };
}

let cleanup = null;
let renderToken = 0;

function runCleanup() {
  const fn = cleanup;
  cleanup = null;
  if (typeof fn !== 'function') return;
  try {
    fn();
  } catch (err) {
    console.error('View cleanup failed', err);
  }
}

function showProblem(title, message, detail) {
  clear(mainEl).append(
    el('header', { class: 'page-header' }, el('h1', { class: 'page-title' }, title)),
    el(
      'section',
      { class: 'card empty-state', role: 'alert' },
      el('p', {}, message),
      detail ? el('p', { class: 'text-faint text-sm' }, detail) : null,
      el(
        'div',
        { class: 'cluster cluster--center' },
        el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => render() }, 'Try again'),
        el('a', { class: 'btn btn--primary', href: '#/home' }, 'Go to Home'),
      ),
    ),
  );
}

async function render() {
  const { id, params } = parseHash(location.hash);
  if (!id) {
    history.replaceState(null, '', `#/${DEFAULT_ROUTE}`);
    return render();
  }

  const token = ++renderToken;
  runCleanup();
  document.body.classList.remove('play-mode');
  document.documentElement.dataset.route = id;
  highlightNav(id);
  clear(mainEl);
  mainEl.className = `view view--${id.replace(/[^a-z0-9-]/gi, '')}`;
  window.scrollTo(0, 0);

  const view = Object.prototype.hasOwnProperty.call(ROUTES, id) ? ROUTES[id] : null;
  if (!view) {
    document.title = `Page not found · ${APP_NAME}`;
    showProblem('Page not found', 'There is nothing at this address. It may have been a mistyped link.');
    return;
  }

  document.title = `${view.title || id} · ${APP_NAME}`;
  try {
    let result = view.mount(mainEl, params);
    if (result && typeof result.then === 'function') result = await result;
    if (token !== renderToken) {
      // The learner navigated away while the view was still mounting.
      if (typeof result === 'function') {
        try {
          result();
        } catch (err) {
          console.error('View cleanup failed', err);
        }
      }
      return;
    }
    cleanup = typeof result === 'function' ? result : null;
  } catch (err) {
    console.error(`View "${id}" failed to open`, err);
    if (token !== renderToken) return;
    showProblem(
      'Something went wrong',
      'This screen could not be opened. Your progress is safe. Please try again.',
      err && err.message ? String(err.message) : '',
    );
  }
  mainEl.focus({ preventScroll: true });
}

function applySettings(state) {
  const root = document.documentElement;
  root.dataset.reducedMotion = state.settings.reducedMotion ? 'true' : 'false';
  root.dataset.leftHanded = state.settings.leftHanded ? 'true' : 'false';
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  const register = () => navigator.serviceWorker.register('sw.js').catch(() => {
    // Offline support is optional: the app works without it.
  });
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

buildShell();
applySettings(store.get());
store.subscribe(applySettings);
// Progress that silently stops being saved would be a nasty surprise at the next visit: say so, once.
store.onSaveError(() => {
  toast(
    'Your progress could not be saved on this device (storage is full or blocked, as in private browsing). It is kept only until this page is closed — Settings has "Export" for a backup.',
    'warn',
    { duration: 12000 },
  );
});
// Another tab or the installed app may have saved since this copy last looked.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) store.refresh();
});
window.addEventListener('hashchange', () => render());
// Stop audio / microphone when the page is put away; rebuild the view if the browser restores it from cache.
window.addEventListener('pagehide', runCleanup);
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  store.refresh();
  render();
});
render();
registerServiceWorker();
