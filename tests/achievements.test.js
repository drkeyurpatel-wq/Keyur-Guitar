// tests/achievements.test.js — badge rules (data/achievements.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS, achievementContext, earnedAchievementIds, syncAchievements, getAchievement } from '../js/data/achievements.js';
import { createStore, defaultState } from '../js/core/store.js';
import { LEVELS, allLessons } from '../js/data/curriculum.js';
import { SONGS } from '../js/data/songs.js';

const TODAY = '2026-03-10';
const lessons = allLessons();

test('badge definitions are complete and unique', () => {
  const ids = new Set();
  const ctx = achievementContext(defaultState(), undefined, TODAY);
  for (const a of ACHIEVEMENTS) {
    assert.match(a.id, /^[a-z0-9-]+$/);
    assert.ok(!ids.has(a.id), `duplicate ${a.id}`);
    ids.add(a.id);
    assert.ok(a.title && a.description && a.group, a.id);
    const [value, target] = a.progress(ctx);
    assert.ok(Number.isFinite(value) && Number.isFinite(target) && target > 0, a.id);
    assert.ok(value < target, `${a.id} must not be earned by an empty profile`);
  }
  assert.equal(LEVELS.length, ACHIEVEMENTS.filter((a) => a.group === 'Levels').length, 'one badge per course level');
  assert.equal(getAchievement('first-lesson').title, 'First step');
});

test('a new learner has earned nothing', () => {
  assert.deepEqual(earnedAchievementIds(defaultState(), undefined, TODAY), []);
});

test('lesson and level badges', () => {
  const state = defaultState();
  state.lessons[lessons[0].id] = { done: true, best: 1 };
  assert.deepEqual(earnedAchievementIds(state, undefined, TODAY), ['first-lesson']);
  for (const l of LEVELS[0].lessons) state.lessons[l.id] = { done: true, best: 1 };
  assert.ok(earnedAchievementIds(state, undefined, TODAY).includes('level-0'));
  assert.ok(!earnedAchievementIds(state, undefined, TODAY).includes('level-1'));
  for (const l of lessons) state.lessons[l.id] = { done: true, best: 1 };
  const all = earnedAchievementIds(state, undefined, TODAY);
  for (let n = 0; n < LEVELS.length; n++) assert.ok(all.includes(`level-${n}`));
  assert.ok(all.includes('lessons-50'));
});

test('song badges ignore lesson exercises stored alongside songs', () => {
  const state = defaultState();
  state.songs['l1-05-em-whole'] = { plays: 4, bestAccuracy: 1, bestScore: 100, stars: 3 };
  let ctx = achievementContext(state, undefined, TODAY);
  assert.equal(ctx.songsPlayed, 0);
  assert.equal(ctx.songStars, 0);
  const bolly = SONGS.filter((s) => s.style === 'bollywood-style' || s.style === 'indian').slice(0, 3);
  for (const s of bolly) state.songs[s.id] = { plays: 1, bestAccuracy: 0.9, bestScore: 100, stars: 3 };
  state.customSongs.push({ id: 'custom-abc', title: 'Mine' });
  state.songs['custom-abc'] = { plays: 1, bestAccuracy: 0.5, bestScore: 10, stars: 1 };
  ctx = achievementContext(state, undefined, TODAY);
  assert.equal(ctx.songsPlayed, 4);
  assert.equal(ctx.songStars, 10);
  const ids = earnedAchievementIds(state, undefined, TODAY);
  for (const id of ['first-song', 'three-stars', 'stars-10', 'filmi', 'own-song']) assert.ok(ids.includes(id), id);
  assert.ok(!ids.includes('pop-rock'));
});

test('habit and skill badges', () => {
  const state = defaultState();
  state.streak = { count: 2, lastDay: TODAY, best: 7 };
  state.practiceLog = [{ day: '2026-03-01', seconds: 3000 }, { day: TODAY, seconds: 1200 }];
  state.drills['changes:Em-Am'] = { best: 31, history: [{ day: TODAY, value: 31 }] };
  state.drills['scale:A-minorPentatonic'] = { best: 99, history: [] };
  state.xp = 5000;
  const ids = earnedAchievementIds(state, undefined, TODAY);
  for (const id of ['streak-3', 'streak-7', 'goal-day', 'practice-1h', 'first-changes', 'changes-30', 'xp-5']) assert.ok(ids.includes(id), id);
  for (const id of ['streak-14', 'practice-10h', 'changes-60']) assert.ok(!ids.includes(id), id);
  assert.ok(!earnedAchievementIds(state, undefined, '2026-03-11').includes('goal-day'), 'the goal is per day');
});

test('syncAchievements writes each badge once and keeps the day it was earned', () => {
  const store = createStore(null);
  assert.deepEqual(syncAchievements(store, TODAY), []);
  store.completeLesson(lessons[0].id, 1);
  const first = syncAchievements(store, TODAY);
  assert.deepEqual(first.map((a) => a.id), ['first-lesson']);
  assert.equal(store.get().achievements['first-lesson'], TODAY);
  assert.deepEqual(syncAchievements(store, '2026-03-11'), []);
  assert.equal(store.get().achievements['first-lesson'], TODAY);
  // Badges are kept even if the condition stops being true.
  store.update((s) => { s.lessons = {}; });
  syncAchievements(store, '2026-03-12');
  assert.equal(store.get().achievements['first-lesson'], TODAY);
});
