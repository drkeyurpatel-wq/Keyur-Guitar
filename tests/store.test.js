import { test } from 'node:test';
import assert from 'node:assert/strict';
import defaultStore, { createStore, levelFromXp, dayString, defaultState, STORAGE_KEY } from '../js/core/store.js';

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    writes: 0,
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { this.writes++; map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}

function clock(start = '2026-03-10T10:00:00') {
  let current = new Date(start);
  const now = () => new Date(current);
  now.set = (iso) => { current = new Date(iso); };
  return now;
}

test('default state matches the contract', () => {
  const s = createStore(fakeStorage()).get();
  assert.deepEqual(s.settings, {
    leftHanded: false, a4: 440, latencyMs: 0, guideSound: true, metronome: true, volume: 0.8,
    micDeviceId: null, dailyMinutes: 20, reducedMotion: false, unlockAll: false,
  });
  assert.equal(s.xp, 0);
  assert.deepEqual(s.streak, { count: 0, lastDay: null, best: 0 });
  for (const key of ['lessons', 'steps', 'songs', 'drills', 'achievements']) assert.deepEqual(s[key], {});
  assert.deepEqual(s.practiceLog, []);
  assert.deepEqual(s.customSongs, []);
  assert.equal(STORAGE_KEY, 'kg.v1');
});

test('the singleton works without localStorage (node)', () => {
  assert.equal(typeof defaultStore.get, 'function');
  assert.equal(defaultStore.get().settings.a4, 440);
});

test('update persists and a new store reads it back', () => {
  const storage = fakeStorage();
  const a = createStore(storage);
  a.update((s) => { s.settings.leftHanded = true; s.settings.a4 = 442; });
  assert.ok(storage.map.has('kg.v1'));
  const b = createStore(storage);
  assert.equal(b.get().settings.leftHanded, true);
  assert.equal(b.get().settings.a4, 442);
  assert.equal(b.get().settings.volume, 0.8);
});

test('subscribe is notified on every change and can unsubscribe', () => {
  const store = createStore(fakeStorage());
  let calls = 0;
  let seen = null;
  const off = store.subscribe((s) => { calls++; seen = s; });
  store.addXp(10);
  assert.equal(calls, 1);
  assert.equal(seen.xp, 10);
  store.update((s) => { s.settings.volume = 0.5; });
  assert.equal(calls, 2);
  off();
  store.addXp(5);
  assert.equal(calls, 2);
  // A throwing subscriber must not break the store or other subscribers.
  let reached = false;
  const errors = console.error;
  console.error = () => {};
  try {
    store.subscribe(() => { throw new Error('boom'); });
    store.subscribe(() => { reached = true; });
    assert.doesNotThrow(() => store.addXp(1));
  } finally {
    console.error = errors;
  }
  assert.ok(reached);
});

test('corrupt or hostile saved data falls back to safe defaults', () => {
  assert.equal(createStore(fakeStorage({ 'kg.v1': '{not json' })).get().xp, 0);
  assert.equal(createStore(fakeStorage({ 'kg.v1': '[1,2,3]' })).get().xp, 0);
  assert.equal(createStore(fakeStorage({ 'kg.v1': 'null' })).get().settings.a4, 440);
  const s = createStore(fakeStorage({
    'kg.v1': JSON.stringify({ settings: { a4: 'loud', volume: 0.3, extra: 1 }, xp: -5, lessons: [], streak: { count: 3 }, practiceLog: 'x', customSongs: [{ nope: 1 }, { id: 'c1', title: 'Mine' }] }),
  })).get();
  assert.equal(s.settings.a4, 440);
  assert.equal(s.settings.volume, 0.3);
  assert.equal('extra' in s.settings, false);
  assert.equal(s.xp, 0);
  assert.deepEqual(s.lessons, {});
  assert.deepEqual(s.streak, { count: 3, lastDay: null, best: 3 });
  assert.deepEqual(s.practiceLog, []);
  assert.deepEqual(s.customSongs.map((c) => c.id), ['c1']);
  // A storage that throws must not crash the app.
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('denied'); } };
  const st = createStore(broken);
  assert.doesNotThrow(() => st.addXp(5));
  assert.equal(st.get().xp, 5);
  assert.doesNotThrow(() => st.reset());
  // No storage at all → in-memory.
  assert.equal(createStore(null).get().xp, 0);
});

test('completeLesson awards XP once and keeps the best accuracy', () => {
  const store = createStore(fakeStorage(), { now: clock() });
  const first = store.completeLesson('l0-01', 0.7);
  assert.deepEqual(first, { firstTime: true, xpGained: 50 });
  assert.equal(store.get().xp, 50);
  assert.equal(store.get().lessons['l0-01'].done, true);
  assert.equal(store.get().lessons['l0-01'].best, 0.7);
  const completedAt = store.get().lessons['l0-01'].completedAt;
  assert.ok(!Number.isNaN(Date.parse(completedAt)));

  assert.deepEqual(store.completeLesson('l0-01', 0.5), { firstTime: false, xpGained: 0 });
  assert.equal(store.get().lessons['l0-01'].best, 0.7);
  store.completeLesson('l0-01', 0.95);
  assert.equal(store.get().lessons['l0-01'].best, 0.95);
  assert.equal(store.get().lessons['l0-01'].completedAt, completedAt);
  assert.equal(store.get().xp, 50);

  store.completeLesson('l0-02');
  assert.equal(store.get().lessons['l0-02'].best, 1);
  store.completeLesson('l0-03', 7);
  assert.equal(store.get().lessons['l0-03'].best, 1);
  assert.equal(store.get().streak.count, 1);
});

test('setStep only moves forward', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  store.setStep('l1-01', 3);
  store.setStep('l1-01', 1);
  assert.equal(store.get().steps['l1-01'], 3);
  const writes = storage.writes;
  store.setStep('l1-01', 3);
  assert.equal(storage.writes, writes, 'no write when nothing changed');
  store.setStep('l1-01', 5);
  assert.equal(store.get().steps['l1-01'], 5);
});

test('recordPlay tracks plays, bests, stars and XP', () => {
  const store = createStore(fakeStorage(), { now: clock() });
  const r1 = store.recordPlay('song-a', { accuracy: 0.6, score: 1200, stars: 1 });
  assert.deepEqual(r1, { newBest: true, newStars: 1, xpGained: 5 + 12 + 10 });
  const r2 = store.recordPlay('song-a', { accuracy: 0.5, score: 900, stars: 1 });
  assert.deepEqual(r2, { newBest: false, newStars: 0, xpGained: 5 + 10 });
  const r3 = store.recordPlay('song-a', { accuracy: 0.97, score: 3000, stars: 3 });
  assert.equal(r3.newStars, 2);
  assert.equal(r3.newBest, true);
  const rec = store.get().songs['song-a'];
  assert.equal(rec.plays, 3);
  assert.equal(rec.bestAccuracy, 0.97);
  assert.equal(rec.bestScore, 3000);
  assert.equal(rec.stars, 3);
  assert.ok(!Number.isNaN(Date.parse(rec.lastPlayed)));
  assert.equal(store.get().xp, r1.xpGained + r2.xpGained + r3.xpGained);
  // Junk summaries are clamped, never NaN.
  store.recordPlay('song-b', { accuracy: 'x', score: -4, stars: 9 });
  assert.deepEqual({ ...store.get().songs['song-b'], lastPlayed: 0 }, { plays: 1, bestAccuracy: 0, bestScore: 0, stars: 3, lastPlayed: 0 });
  assert.doesNotThrow(() => store.recordPlay('song-c'));
});

test('recordDrill keeps the best and one history entry per day', () => {
  const now = clock('2026-03-10T09:00:00');
  const store = createStore(fakeStorage(), { now });
  assert.deepEqual(store.recordDrill('changes:Em-Am', 12), { isBest: true, best: 12 });
  assert.deepEqual(store.recordDrill('changes:Em-Am', 9), { isBest: false, best: 12 });
  assert.deepEqual(store.recordDrill('changes:Em-Am', 15), { isBest: true, best: 15 });
  assert.deepEqual(store.get().drills['changes:Em-Am'].history, [{ day: '2026-03-10', value: 15 }]);
  now.set('2026-03-11T09:00:00');
  store.recordDrill('changes:Em-Am', 14);
  assert.deepEqual(store.get().drills['changes:Em-Am'], {
    best: 15,
    history: [{ day: '2026-03-10', value: 15 }, { day: '2026-03-11', value: 14 }],
  });
});

test('addXp ignores junk', () => {
  const store = createStore(fakeStorage());
  store.addXp(25);
  store.addXp(-10);
  store.addXp('abc');
  store.addXp(0.6);
  assert.equal(store.get().xp, 26);
});

test('logPractice accumulates per day', () => {
  const now = clock('2026-03-10T09:00:00');
  const store = createStore(fakeStorage(), { now });
  store.logPractice(300);
  store.logPractice(120.4);
  store.logPractice(0);
  store.logPractice(-50);
  now.set('2026-03-12T23:30:00');
  store.logPractice(60);
  assert.deepEqual(store.get().practiceLog, [{ day: '2026-03-10', seconds: 420 }, { day: '2026-03-12', seconds: 60 }]);
});

test('streak counts consecutive days and resets after a gap', () => {
  const now = clock('2026-02-27T20:00:00');
  const store = createStore(fakeStorage(), { now });
  assert.deepEqual(store.touchStreak(), { count: 1, lastDay: '2026-02-27', best: 1 });
  store.touchStreak();
  assert.equal(store.get().streak.count, 1, 'same day counts once');
  now.set('2026-02-28T07:00:00');
  store.touchStreak();
  now.set('2026-03-01T23:59:00'); // across a month boundary
  store.touchStreak();
  assert.deepEqual(store.get().streak, { count: 3, lastDay: '2026-03-01', best: 3 });
  now.set('2026-03-04T08:00:00'); // missed two days
  store.touchStreak();
  assert.deepEqual(store.get().streak, { count: 1, lastDay: '2026-03-04', best: 3 });
  now.set('2026-03-05T08:00:00');
  store.logPractice(60); // practising also counts
  assert.equal(store.get().streak.count, 2);
});

test('dayString uses the local calendar day', () => {
  assert.equal(dayString(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(dayString(new Date(2026, 11, 31, 0, 0)), '2026-12-31');
  assert.match(dayString(), /^\d{4}-\d{2}-\d{2}$/);
});

test('custom songs: save, update, delete', () => {
  const store = createStore(fakeStorage());
  const chart = { title: 'My tune', kind: 'chords', bars: ['G', 'C'] };
  const id = store.saveCustomSong(chart);
  assert.match(id, /^custom-/);
  assert.equal(chart.id, undefined, 'the input is not mutated');
  assert.equal(store.get().customSongs.length, 1);
  assert.equal(store.get().customSongs[0].custom, true);
  chart.bars.push('D');
  assert.deepEqual(store.get().customSongs[0].bars, ['G', 'C'], 'stored copy is independent');

  assert.equal(store.saveCustomSong({ ...chart, id, title: 'Renamed' }), id);
  assert.equal(store.get().customSongs.length, 1);
  assert.equal(store.get().customSongs[0].title, 'Renamed');

  const id2 = store.saveCustomSong({ id: 'my-id', title: 'Second', kind: 'notes', notes: [[1, 0, 1]] });
  assert.equal(id2, 'my-id');
  assert.notEqual(store.saveCustomSong({ title: 'Third' }), id);
  assert.equal(store.get().customSongs.length, 3);

  store.recordPlay(id, { accuracy: 1, score: 10, stars: 3 });
  assert.equal(store.deleteCustomSong(id), true);
  assert.equal(store.get().songs[id], undefined);
  assert.equal(store.deleteCustomSong('missing'), false);
  assert.deepEqual(store.get().customSongs.map((c) => c.title), ['Second', 'Third']);
  assert.throws(() => store.saveCustomSong(null), TypeError);
});

test('export → import round-trips into a fresh store', () => {
  const a = createStore(fakeStorage(), { now: clock() });
  a.completeLesson('l0-01', 0.9);
  a.recordPlay('s1', { accuracy: 0.8, score: 500, stars: 2 });
  a.saveCustomSong({ id: 'c1', title: 'Mine', kind: 'chords', bars: ['Em'] });
  a.update((s) => { s.settings.leftHanded = true; s.achievements.first = '2026-03-10'; });
  const text = a.exportJSON();
  assert.equal(typeof text, 'string');
  assert.equal(JSON.parse(text).version, 1);

  const storage = fakeStorage();
  const b = createStore(storage);
  let notified = 0;
  b.subscribe(() => notified++);
  b.importJSON(text);
  assert.deepEqual(b.get(), a.get());
  assert.equal(notified, 1);
  assert.deepEqual(createStore(storage).get(), a.get(), 'import is persisted');

  // A raw state object (without the wrapper) is accepted too.
  const c = createStore(fakeStorage());
  c.importJSON(JSON.stringify(a.get()));
  assert.equal(c.get().xp, a.get().xp);
});

test('importJSON rejects junk without touching current data', () => {
  const store = createStore(fakeStorage());
  store.addXp(40);
  for (const bad of ['', 'not json', '42', '[]', '{}', '{"hello":"world"}', '{"state":{"foo":1}}']) {
    assert.throws(() => store.importJSON(bad), Error, bad);
  }
  assert.equal(store.get().xp, 40);
});

test('reset clears everything', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  store.completeLesson('l0-01');
  store.update((s) => { s.settings.volume = 0.1; });
  let notified = 0;
  store.subscribe(() => notified++);
  store.reset();
  assert.deepEqual(store.get(), defaultState());
  assert.equal(notified, 1);
  assert.deepEqual(createStore(storage).get(), defaultState());
});

test('levelFromXp', () => {
  assert.deepEqual(levelFromXp(0), { level: 1, into: 0, needed: 100 });
  assert.deepEqual(levelFromXp(99), { level: 1, into: 99, needed: 100 });
  assert.deepEqual(levelFromXp(100), { level: 2, into: 0, needed: 150 });
  assert.deepEqual(levelFromXp(249), { level: 2, into: 149, needed: 150 });
  assert.deepEqual(levelFromXp(250), { level: 3, into: 0, needed: 200 });
  assert.deepEqual(levelFromXp(-20), { level: 1, into: 0, needed: 100 });
  assert.deepEqual(levelFromXp(undefined), { level: 1, into: 0, needed: 100 });
  let last = 0;
  for (let xp = 0; xp < 20000; xp += 137) {
    const l = levelFromXp(xp);
    assert.ok(l.level >= last && l.into < l.needed && l.into >= 0);
    last = l.level;
  }
});

test('two open copies share one saved state: a stale tab does not erase the other tab\'s progress', () => {
  const storage = fakeStorage();
  const now = clock();
  const tabA = createStore(storage, { now });
  const tabB = createStore(storage, { now }); // opened at the same time, then left in the background
  tabA.completeLesson('l0-01', 0.9);
  tabA.completeLesson('l0-02', 1);
  tabA.recordPlay('trad-happy-birthday', { accuracy: 0.9, score: 1200, stars: 2 });
  const xp = tabA.get().xp;
  assert.ok(xp > 100);
  // The stale tab saves something small…
  tabB.logPractice(30);
  // …and everything is still there, in the storage and in both tabs.
  const fresh = createStore(storage, { now }).get();
  assert.equal(fresh.xp, xp);
  assert.deepEqual(Object.keys(fresh.lessons), ['l0-01', 'l0-02']);
  assert.equal(fresh.songs['trad-happy-birthday'].stars, 2);
  assert.equal(fresh.practiceLog[0].seconds, 30);
  assert.equal(tabB.get().xp, xp, 'the stale tab adopted the newer state before changing it');
  tabA.addXp(5);
  assert.equal(tabA.get().practiceLog[0].seconds, 30, 'and the first tab sees what the second one added');
  assert.equal(createStore(storage, { now }).get().xp, xp + 5);
  // update(fn) goes through the same door
  tabB.update((s) => { s.settings.leftHanded = true; });
  assert.equal(createStore(storage, { now }).get().xp, xp + 5);
});

test('the window "storage" event refreshes a background copy and tells its subscribers', () => {
  const storage = fakeStorage();
  const listeners = [];
  const events = { addEventListener: (type, fn) => type === 'storage' && listeners.push(fn) };
  const tabA = createStore(storage);
  const tabB = createStore(storage, { events });
  let seen = 0;
  tabB.subscribe(() => { seen++; });
  tabA.addXp(40);
  listeners.forEach((fn) => fn({ key: 'something-else' }));
  assert.equal(seen, 0, 'other keys are none of our business');
  listeners.forEach((fn) => fn({ key: STORAGE_KEY }));
  assert.equal(seen, 1);
  assert.equal(tabB.get().xp, 40);
  listeners.forEach((fn) => fn({ key: STORAGE_KEY }));
  assert.equal(seen, 1, 'nothing new, nothing announced');
  assert.equal(tabB.refresh(), false);
});

test('a save that fails is reported once, and progress is kept in memory meanwhile', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  store.completeLesson('l0-01', 1);
  const errors = [];
  store.onSaveError((e) => errors.push(e.name));
  let full = true;
  const realSet = storage.setItem;
  storage.setItem = function (k, v) {
    if (full) throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' });
    return realSet.call(this, k, v);
  };
  assert.deepEqual(store.completeLesson('l0-02', 1), { firstTime: true, xpGained: 50 });
  store.addXp(10);
  store.logPractice(60);
  assert.deepEqual(errors, ['QuotaExceededError'], 'one warning, not one per change');
  assert.equal(store.saveFailing, true);
  assert.equal(store.get().xp, 110, 'nothing is lost while the page stays open');
  assert.deepEqual(Object.keys(JSON.parse(storage.map.get(STORAGE_KEY)).lessons), ['l0-01']);
  // Space is freed: the next change saves everything, and a later failure is reported again.
  full = false;
  store.addXp(1);
  assert.equal(store.saveFailing, false);
  assert.equal(JSON.parse(storage.map.get(STORAGE_KEY)).xp, 111);
  full = true;
  store.addXp(1);
  assert.equal(errors.length, 2);
});

test('saved entries with missing or wrong fields are repaired on load, not trusted', () => {
  const storage = fakeStorage({
    [STORAGE_KEY]: JSON.stringify({
      settings: {},
      xp: 20,
      songs: { x: {}, y: { plays: 'many', bestAccuracy: 7, bestScore: -5, stars: 9 }, z: 'nope' },
      drills: { 'changes:Em-Am': { best: 12 }, bad: { history: [{ day: 3 }, { day: '2026-01-01', value: 20 }] }, worse: 5 },
      lessons: { 'l0-01': { done: 'yes', best: 4 }, 'l0-02': null },
      steps: { 'l0-01': 2.7, 'l0-02': 'three' },
      achievements: { first: '2026-01-01', broken: {} },
    }),
  });
  const store = createStore(storage, { now: clock() });
  const s = store.get();
  assert.deepEqual(s.songs.x, { plays: 0, bestAccuracy: 0, bestScore: 0, stars: 0, lastPlayed: null });
  assert.deepEqual(s.songs.y, { plays: 0, bestAccuracy: 1, bestScore: 0, stars: 3, lastPlayed: null });
  assert.equal('z' in s.songs, false);
  assert.deepEqual(s.drills['changes:Em-Am'], { best: 12, history: [] });
  assert.deepEqual(s.drills.bad, { best: 20, history: [{ day: '2026-01-01', value: 20 }] });
  assert.equal('worse' in s.drills, false);
  assert.deepEqual(s.lessons, { 'l0-01': { done: false, best: 1, completedAt: null } });
  assert.deepEqual(s.steps, { 'l0-01': 2 });
  assert.deepEqual(s.achievements, { first: '2026-01-01' });
  // …so the helpers work on them: no NaN XP, no exception.
  const played = store.recordPlay('x', { accuracy: 0.5, score: 100, stars: 1 });
  assert.ok(Number.isFinite(played.xpGained));
  assert.ok(Number.isFinite(store.get().xp) && store.get().xp > 20);
  assert.deepEqual(store.recordDrill('changes:Em-Am', 15), { isBest: true, best: 15 });
  assert.equal(JSON.parse(storage.map.get(STORAGE_KEY)).xp, store.get().xp);
});

test('a lesson that was only read through earns its XP when something is played', () => {
  const store = createStore(fakeStorage());
  const read = store.completeLesson('l0-02', 0, { played: false });
  assert.deepEqual(read, { firstTime: false, xpGained: 0 });
  assert.equal(store.get().lessons['l0-02'].done, true, 'the next lesson still opens');
  assert.equal(store.get().lessons['l0-02'].read, true);
  assert.equal(store.get().xp, 0);
  assert.equal(store.get().streak.count, 0, 'tapping Next is not a practice day');
  // reading it again changes nothing
  assert.equal(store.completeLesson('l0-02', 0, { played: false }).xpGained, 0);
  // playing an exercise completes it for real, once
  assert.deepEqual(store.completeLesson('l0-02', 0.8, { played: true }), { firstTime: true, xpGained: 50 });
  assert.equal(store.get().lessons['l0-02'].read, undefined);
  assert.equal(store.get().xp, 50);
  assert.equal(store.get().streak.count, 1);
  assert.equal(store.completeLesson('l0-02', 0.9).xpGained, 0);
  // the flag survives a reload
  const storage = fakeStorage();
  const a = createStore(storage);
  a.completeLesson('l0-03', 0, { played: false });
  assert.equal(createStore(storage).get().lessons['l0-03'].read, true);
});
