// core/store.js — persistent learner state (localStorage key `kg.v1`). No DOM access.
//
//   import store from './core/store.js';          // singleton (localStorage, or in-memory when unavailable)
//   import { createStore } from './core/store.js'; // createStore(storageLike, { now }) for tests
//
// store.get() returns the live state object — treat it as read-only and change it only through
// store.update(fn) or the helper methods, all of which save and notify subscribers.

export const STORAGE_KEY = 'kg.v1';

export function defaultState() {
  return {
    settings: {
      leftHanded: false,
      a4: 440,
      latencyMs: 0,
      guideSound: true,
      metronome: true,
      volume: 0.8,
      micDeviceId: null,
      dailyMinutes: 20,
      reducedMotion: false,
      unlockAll: false, // Settings → "Unlock all lessons" (read by curriculum.isUnlocked)
    },
    xp: 0,
    streak: { count: 0, lastDay: null, best: 0 },
    lessons: {}, // { [lessonId]: { done:true, best:0..1, completedAt, read?:true (read through, nothing played yet) } }
    steps: {}, // { [lessonId]: furthest step index reached }
    songs: {}, // { [chartId]: { plays, bestAccuracy, bestScore, stars, lastPlayed } }
    drills: {}, // { [drillKey]: { best, history:[{day, value}] } }
    practiceLog: [], // [{ day, seconds }]
    customSongs: [], // [ compact chart ]
    achievements: {}, // { [id]: dayUnlocked }
  };
}

const pad = (n) => String(n).padStart(2, '0');

/** Local calendar day as 'YYYY-MM-DD'. */
export function dayString(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function previousDay(day) {
  const [y, m, d] = day.split('-').map(Number);
  return dayString(new Date(y, m - 1, d - 1));
}

/** XP → level. Level 1 needs 100 XP, each further level needs 50 more than the one before. */
export function levelFromXp(xp) {
  let remaining = Math.max(0, Math.floor(Number(xp) || 0));
  let level = 1;
  let needed = 100;
  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = 100 + 50 * (level - 1);
  }
  return { level, into: remaining, needed };
}

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
  };
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const clamp01 = (n) => Math.min(1, Math.max(0, Number(n) || 0));

/** Merge untrusted saved data onto the defaults so missing or wrongly-typed fields can never crash the app. */
function sanitize(raw) {
  const base = defaultState();
  if (!isPlainObject(raw)) return base;
  if (isPlainObject(raw.settings)) {
    for (const key of Object.keys(base.settings)) {
      const value = raw.settings[key];
      const dflt = base.settings[key];
      if (value === undefined) continue;
      if (dflt === null ? value === null || typeof value === 'string' : typeof value === typeof dflt) {
        base.settings[key] = value;
      }
    }
  }
  if (Number.isFinite(raw.xp) && raw.xp >= 0) base.xp = Math.floor(raw.xp);
  if (isPlainObject(raw.streak)) {
    if (Number.isFinite(raw.streak.count)) base.streak.count = Math.max(0, Math.floor(raw.streak.count));
    if (typeof raw.streak.lastDay === 'string') base.streak.lastDay = raw.streak.lastDay;
    if (Number.isFinite(raw.streak.best)) base.streak.best = Math.max(0, Math.floor(raw.streak.best));
    base.streak.best = Math.max(base.streak.best, base.streak.count);
  }
  // Every saved entry is rebuilt in its expected shape: a half-written or hand-edited entry must not turn
  // XP into NaN or make a drill throw.
  const num = (v, dflt = 0) => (Number.isFinite(v) ? v : dflt);
  const entries = (v) => (isPlainObject(v) ? Object.entries(v) : []);
  for (const [id, v] of entries(raw.lessons)) {
    if (!isPlainObject(v)) continue;
    base.lessons[id] = { done: v.done === true, best: clamp01(v.best), completedAt: typeof v.completedAt === 'string' ? v.completedAt : null };
    if (v.read === true) base.lessons[id].read = true;
  }
  for (const [id, v] of entries(raw.steps)) {
    if (Number.isFinite(v)) base.steps[id] = Math.max(0, Math.floor(v));
  }
  for (const [id, v] of entries(raw.songs)) {
    if (!isPlainObject(v)) continue;
    base.songs[id] = {
      plays: Math.max(0, Math.floor(num(v.plays))),
      bestAccuracy: clamp01(v.bestAccuracy),
      bestScore: Math.max(0, Math.round(num(v.bestScore))),
      stars: Math.min(3, Math.max(0, Math.round(num(v.stars)))),
      lastPlayed: typeof v.lastPlayed === 'string' ? v.lastPlayed : null,
    };
  }
  for (const [key, v] of entries(raw.drills)) {
    if (!isPlainObject(v)) continue;
    const history = (Array.isArray(v.history) ? v.history : [])
      .filter((h) => isPlainObject(h) && typeof h.day === 'string' && Number.isFinite(h.value))
      .map((h) => ({ day: h.day, value: h.value }));
    base.drills[key] = { best: num(v.best, history.reduce((m, h) => Math.max(m, h.value), 0)), history };
  }
  for (const [id, v] of entries(raw.achievements)) {
    if (typeof v === 'string') base.achievements[id] = v;
  }
  if (Array.isArray(raw.practiceLog)) {
    base.practiceLog = raw.practiceLog.filter((e) => isPlainObject(e) && typeof e.day === 'string' && Number.isFinite(e.seconds));
  }
  if (Array.isArray(raw.customSongs)) {
    base.customSongs = raw.customSongs.filter((c) => isPlainObject(c) && typeof c.id === 'string');
  }
  return base;
}

/**
 * @param storage  anything with getItem/setItem/removeItem (localStorage-like)
 * @param options  { now: () => Date } — injectable clock for tests
 *                 { events } — where 'storage' events arrive (the window); defaults to none
 *
 * Two copies of the app (two tabs, or the installed app and a tab) share one saved state. Each copy keeps
 * it in memory, so before every change the saved text is compared with what this copy last read or wrote:
 * if another copy saved in between, its state is adopted first and the change is applied on top. Without
 * that, a stale tab would write its old picture of everything over the other tab's progress. The window's
 * 'storage' event does the same as soon as the other copy saves, so what is on screen follows too.
 */
export function createStore(storage, { now = () => new Date(), events = null } = {}) {
  const backing = storage && typeof storage.getItem === 'function' ? storage : memoryStorage();
  const subscribers = new Set();
  const errorHandlers = new Set();
  let lastText = null; // the saved text as this copy last read or wrote it
  let saveFailing = false;
  let state = load();

  function read() {
    try {
      return backing.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function load() {
    const text = read();
    lastText = text;
    try {
      return text ? sanitize(JSON.parse(text)) : defaultState();
    } catch {
      return defaultState();
    }
  }

  /** Adopt what another copy of the app saved since this one last looked. → true when the state changed */
  function sync() {
    if (saveFailing) return false; // nothing of ours reached the storage: what is there is older, not newer
    const text = read();
    if (text === lastText || text === null) return false;
    try {
      state = sanitize(JSON.parse(text));
      lastText = text;
      return true;
    } catch {
      return false; // not ours, or half-written: keep what we have (the next save repairs it)
    }
  }

  function save() {
    const text = JSON.stringify(state);
    try {
      backing.setItem(STORAGE_KEY, text);
      lastText = text;
      saveFailing = false;
    } catch (error) {
      // Storage full or blocked (private mode): keep working from memory, and say so once.
      const first = !saveFailing;
      saveFailing = true;
      if (first) {
        for (const fn of [...errorHandlers]) {
          try {
            fn(error);
          } catch (err) {
            console.error('store error handler failed', err);
          }
        }
      }
    }
  }

  function notify() {
    for (const fn of [...subscribers]) {
      try {
        fn(state);
      } catch (err) {
        console.error('store subscriber failed', err);
      }
    }
  }

  if (events && typeof events.addEventListener === 'function') {
    events.addEventListener('storage', (e) => {
      if (e && e.key !== undefined && e.key !== null && e.key !== STORAGE_KEY) return;
      if (sync()) notify();
    });
  }

  function commit() {
    save();
    for (const fn of [...subscribers]) {
      try {
        fn(state);
      } catch (err) {
        console.error('store subscriber failed', err);
      }
    }
  }

  const today = () => dayString(now());

  function bumpStreak() {
    const day = today();
    const s = state.streak;
    if (s.lastDay === day) return;
    s.count = s.lastDay === previousDay(day) ? s.count + 1 : 1;
    s.lastDay = day;
    s.best = Math.max(s.best, s.count);
  }

  const api = {
    get: () => state,

    update(mutator) {
      sync();
      mutator(state);
      commit();
      return state;
    },

    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },

    /** fn(error) is called when saving stops working (storage full or blocked) — once, until it works again. */
    onSaveError(fn) {
      if (typeof fn !== 'function') return () => {};
      errorHandlers.add(fn);
      return () => errorHandlers.delete(fn);
    },

    /** true while changes are only held in memory because the last save failed. */
    get saveFailing() {
      return saveFailing;
    },

    /** Pick up what another copy of the app saved (also done before every change). → true when it changed */
    refresh() {
      const changed = sync();
      if (changed) notify();
      return changed;
    },

    /**
     * Mark a lesson finished. First completion earns 50 XP. → { firstTime, xpGained }
     * With { played: false } the lesson was only read through: it counts as done (the next lesson opens) and
     * is flagged `read`, but earns no XP and no streak day until it is completed again with something played.
     */
    completeLesson(id, accuracy = 1, { played = true } = {}) {
      sync();
      const prev = state.lessons[id];
      const earned = Boolean(prev && prev.done && !prev.read);
      const firstTime = !earned && played;
      const xpGained = firstTime ? 50 : 0;
      const record = {
        done: true,
        best: Math.max(prev?.best ?? 0, clamp01(accuracy)),
        completedAt: prev?.completedAt ?? now().toISOString(),
      };
      if (!earned && !played) record.read = true;
      state.lessons[id] = record;
      state.xp += xpGained;
      if (played) bumpStreak();
      commit();
      return { firstTime, xpGained };
    },

    /** Remember the furthest step reached in a lesson (never moves backwards). */
    setStep(id, idx) {
      sync();
      const next = Math.max(state.steps[id] ?? 0, Math.max(0, Math.floor(Number(idx) || 0)));
      if (state.steps[id] === next) return;
      state.steps[id] = next;
      commit();
    },

    /**
     * Record one play-through of a chart. summary = { accuracy 0..1, score, stars 0..3 } (from scoring.summarize).
     * Earns 5–25 XP for the play plus 10 XP per newly earned star. → { newBest, newStars, xpGained }
     */
    recordPlay(chartId, summary = {}) {
      sync();
      const accuracy = clamp01(summary.accuracy);
      const score = Math.max(0, Math.round(Number(summary.score) || 0));
      const stars = Math.min(3, Math.max(0, Math.round(Number(summary.stars) || 0)));
      const prev = state.songs[chartId] ?? { plays: 0, bestAccuracy: 0, bestScore: 0, stars: 0, lastPlayed: null };
      const newStars = Math.max(0, stars - prev.stars);
      const newBest = accuracy > prev.bestAccuracy || score > prev.bestScore;
      const xpGained = 5 + Math.round(accuracy * 20) + newStars * 10;
      state.songs[chartId] = {
        plays: prev.plays + 1,
        bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
        bestScore: Math.max(prev.bestScore, score),
        stars: Math.max(prev.stars, stars),
        lastPlayed: now().toISOString(),
      };
      state.xp += xpGained;
      bumpStreak();
      commit();
      return { newBest, newStars, xpGained };
    },

    /** Record a drill result (e.g. 'changes:Em-Am' → changes per minute). One history entry per day. → { isBest, best } */
    recordDrill(key, value) {
      sync();
      const v = Number(value) || 0;
      const day = today();
      const drill = state.drills[key] ?? { best: 0, history: [] };
      const isBest = drill.history.length === 0 || v > drill.best;
      drill.best = drill.history.length === 0 ? v : Math.max(drill.best, v);
      const last = drill.history[drill.history.length - 1];
      if (last && last.day === day) last.value = Math.max(last.value, v);
      else drill.history.push({ day, value: v });
      if (drill.history.length > 180) drill.history.splice(0, drill.history.length - 180);
      state.drills[key] = drill;
      bumpStreak();
      commit();
      return { isBest, best: drill.best };
    },

    addXp(n) {
      sync();
      const amount = Math.max(0, Math.round(Number(n) || 0));
      if (!amount) return state.xp;
      state.xp += amount;
      commit();
      return state.xp;
    },

    /** Add practice time to today's entry in the log. */
    logPractice(seconds) {
      sync();
      const secs = Math.max(0, Math.round(Number(seconds) || 0));
      if (!secs) return;
      const day = today();
      const last = state.practiceLog[state.practiceLog.length - 1];
      if (last && last.day === day) last.seconds += secs;
      else state.practiceLog.push({ day, seconds: secs });
      if (state.practiceLog.length > 730) state.practiceLog.splice(0, state.practiceLog.length - 730);
      bumpStreak();
      commit();
    },

    /** Count today towards the streak (idempotent within a day). → streak */
    touchStreak() {
      sync();
      const before = state.streak.lastDay;
      bumpStreak();
      if (before !== state.streak.lastDay) commit();
      return state.streak;
    },

    /** Insert or replace a custom chart (matched by id; an id is created when missing). → id */
    saveCustomSong(chart) {
      sync();
      if (!isPlainObject(chart)) throw new TypeError('saveCustomSong: chart must be an object');
      const id = typeof chart.id === 'string' && chart.id.trim()
        ? chart.id
        : `custom-${now().getTime().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      const copy = JSON.parse(JSON.stringify({ ...chart, id, custom: true }));
      const idx = state.customSongs.findIndex((c) => c.id === id);
      if (idx >= 0) state.customSongs[idx] = copy;
      else state.customSongs.push(copy);
      commit();
      return id;
    },

    deleteCustomSong(id) {
      sync();
      const before = state.customSongs.length;
      state.customSongs = state.customSongs.filter((c) => c.id !== id);
      if (state.customSongs.length === before) return false;
      delete state.songs[id];
      commit();
      return true;
    },

    exportJSON() {
      return JSON.stringify({ app: 'guitar-teacher', version: 1, exportedAt: now().toISOString(), state }, null, 2);
    },

    /** Replace all data with a previous export. Throws an Error with a readable message when the text is not valid. */
    importJSON(str) {
      let parsed;
      try {
        parsed = JSON.parse(str);
      } catch {
        throw new Error('That is not valid JSON, so nothing was imported.');
      }
      const raw = isPlainObject(parsed) && isPlainObject(parsed.state) ? parsed.state : parsed;
      if (!isPlainObject(raw) || !isPlainObject(raw.settings) || !('xp' in raw)) {
        throw new Error('That does not look like a Guitar Teacher backup, so nothing was imported.');
      }
      state = sanitize(JSON.parse(JSON.stringify(raw)));
      commit();
      return state;
    },

    reset() {
      state = defaultState();
      try {
        backing.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      commit();
      return state;
    },
  };

  return api;
}

function browserStorage() {
  try {
    const ls = globalThis.localStorage;
    if (!ls || typeof ls.getItem !== 'function') return null;
    const probe = '__kg_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return null;
  }
}

const realStorage = browserStorage();
const store = createStore(realStorage, {
  events: realStorage && typeof globalThis.addEventListener === 'function' ? globalThis : null,
});
export default store;
