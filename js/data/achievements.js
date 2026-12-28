// data/achievements.js — the badges shown on the Progress screen, and the logic that awards them.
//
//   ACHIEVEMENTS                         [{ id, title, description, group, progress(ctx) → [value, target] }]
//   achievementContext(state, data?)     numbers every badge is judged on (pure)
//   earnedAchievementIds(state, data?)   ids whose target is reached right now (pure)
//   syncAchievements(store, day?)        writes newly earned badges into store.achievements → newly earned defs
//   installAchievementWatcher(store, onUnlock)   keeps badges up to date whenever the store changes
//
// A badge, once earned, is never taken away (state.achievements[id] = day it was earned).

import { LEVELS, allLessons } from './curriculum.js';
import { SONGS } from './songs.js';
import { dayString } from '../core/store.js';
import { levelFromXp } from '../core/store.js';
import { secondsOn, totalPracticeSeconds } from '../core/plan.js';

const defaultData = () => ({ levels: LEVELS, lessons: allLessons(), songs: SONGS });

/** Everything the badges look at, worked out once from the saved state. */
export function achievementContext(state, data = defaultData(), today = dayString()) {
  const lessons = data.lessons ?? [];
  const levels = data.levels ?? [];
  const songs = data.songs ?? [];
  const lessonState = state?.lessons ?? {};
  const done = (id) => Boolean(lessonState[id]?.done) && !lessonState[id]?.read; // read through but not played does not count

  const levelsComplete = {};
  for (const lvl of levels) {
    const list = lvl.lessons ?? [];
    levelsComplete[lvl.level] = list.length > 0 && list.every((l) => done(l.id));
  }

  const customIds = new Set((state?.customSongs ?? []).map((s) => s.id));
  const songById = new Map(songs.map((s) => [s.id, s]));
  let songsPlayed = 0;
  let songStars = 0;
  let threeStarSongs = 0;
  const styleCounts = {};
  for (const [id, record] of Object.entries(state?.songs ?? {})) {
    const song = songById.get(id);
    if (!song && !customIds.has(id)) continue; // lesson exercises are stored here too; they are not songs
    if (!record || !(record.plays > 0)) continue;
    songsPlayed += 1;
    songStars += Number(record.stars) || 0;
    if (record.stars >= 3) threeStarSongs += 1;
    if (song) styleCounts[song.style] = (styleCounts[song.style] ?? 0) + 1;
  }

  let bestChanges = 0;
  let changeDrills = 0;
  for (const [key, drill] of Object.entries(state?.drills ?? {})) {
    if (!key.startsWith('changes:') || !drill) continue;
    changeDrills += 1;
    bestChanges = Math.max(bestChanges, Number(drill.best) || 0);
  }

  const goalSeconds = Math.max(1, Number(state?.settings?.dailyMinutes) || 20) * 60;

  return {
    lessonsDone: lessons.reduce((n, l) => n + (done(l.id) ? 1 : 0), 0),
    lessonsTotal: lessons.length,
    levelsComplete,
    streakBest: Math.max(Number(state?.streak?.best) || 0, Number(state?.streak?.count) || 0),
    songsPlayed,
    songStars,
    threeStarSongs,
    indianSongs: (styleCounts.indian ?? 0) + (styleCounts['bollywood-style'] ?? 0),
    popRockSongs: (styleCounts.pop ?? 0) + (styleCounts.rock ?? 0) + (styleCounts.blues ?? 0),
    rootsSongs: (styleCounts.traditional ?? 0) + (styleCounts.fingerstyle ?? 0),
    changeDrills,
    bestChanges,
    practiceSeconds: totalPracticeSeconds(state),
    todaySeconds: secondsOn(state, today),
    goalSeconds,
    xpLevel: levelFromXp(state?.xp ?? 0).level,
    customSongs: customIds.size,
  };
}

const LEVEL_BADGES = [
  ['Ready to play', 'Finish every lesson in "Start here".'],
  ['First notes, first chords', 'Finish Level 1: melodies, Em and Am.'],
  ['Open-chord player', 'Finish Level 2: E, A, D, G and C.'],
  ['Got rhythm', 'Finish Level 3: strumming and rhythm.'],
  ['Song crafter', 'Finish Level 4: colour chords, capo and song forms.'],
  ['Barre breaker', 'Finish Level 5: barre and power chords.'],
  ['Fingerpicker', 'Finish Level 6: fingerstyle.'],
  ['Lead player', 'Finish Level 7: scales and lead.'],
  ['The whole course', 'Finish Level 8: theory and playing by ear.'],
];

const count = (key, target) => (ctx) => [Math.min(ctx[key], target), target];

export const ACHIEVEMENTS = [
  { id: 'first-lesson', group: 'Lessons', title: 'First step', description: 'Finish your first lesson.', progress: count('lessonsDone', 1) },
  { id: 'lessons-10', group: 'Lessons', title: 'Ten lessons in', description: 'Finish 10 lessons.', progress: count('lessonsDone', 10) },
  { id: 'lessons-25', group: 'Lessons', title: 'Twenty-five lessons', description: 'Finish 25 lessons.', progress: count('lessonsDone', 25) },
  { id: 'lessons-50', group: 'Lessons', title: 'Fifty lessons', description: 'Finish 50 lessons.', progress: count('lessonsDone', 50) },
  ...LEVEL_BADGES.map(([title, description], level) => ({
    id: `level-${level}`, group: 'Levels', title, description,
    progress: (ctx) => [ctx.levelsComplete[level] ? 1 : 0, 1],
  })),
  { id: 'streak-3', group: 'Habit', title: 'Three days running', description: 'Practise three days in a row.', progress: count('streakBest', 3) },
  { id: 'streak-7', group: 'Habit', title: 'A full week', description: 'Practise seven days in a row.', progress: count('streakBest', 7) },
  { id: 'streak-14', group: 'Habit', title: 'Two weeks strong', description: 'Practise fourteen days in a row.', progress: count('streakBest', 14) },
  { id: 'streak-30', group: 'Habit', title: 'A month of music', description: 'Practise thirty days in a row.', progress: count('streakBest', 30) },
  { id: 'goal-day', group: 'Habit', title: 'Goal met', description: 'Reach your daily practice goal.', progress: (ctx) => [Math.min(ctx.todaySeconds, ctx.goalSeconds), ctx.goalSeconds] },
  { id: 'practice-1h', group: 'Habit', title: 'First hour', description: 'Practise for one hour in total.', progress: count('practiceSeconds', 3600) },
  { id: 'practice-10h', group: 'Habit', title: 'Ten hours', description: 'Practise for ten hours in total.', progress: count('practiceSeconds', 36000) },
  { id: 'practice-50h', group: 'Habit', title: 'Fifty hours', description: 'Practise for fifty hours in total.', progress: count('practiceSeconds', 180000) },
  { id: 'first-song', group: 'Songs', title: 'First song', description: 'Play a song from the library all the way through.', progress: count('songsPlayed', 1) },
  { id: 'songs-10', group: 'Songs', title: 'Repertoire', description: 'Play 10 different songs.', progress: count('songsPlayed', 10) },
  { id: 'three-stars', group: 'Songs', title: 'Three stars', description: 'Earn all three stars on a song.', progress: count('threeStarSongs', 1) },
  { id: 'stars-10', group: 'Songs', title: 'Star collector', description: 'Collect 10 song stars.', progress: count('songStars', 10) },
  { id: 'stars-30', group: 'Songs', title: 'Constellation', description: 'Collect 30 song stars.', progress: count('songStars', 30) },
  { id: 'stars-75', group: 'Songs', title: 'Galaxy', description: 'Collect 75 song stars.', progress: count('songStars', 75) },
  { id: 'filmi', group: 'Songs', title: 'Filmi evening', description: 'Play 3 Indian or Bollywood-style songs.', progress: count('indianSongs', 3) },
  { id: 'pop-rock', group: 'Songs', title: 'Plugged into pop', description: 'Play 3 pop, rock or blues songs.', progress: count('popRockSongs', 3) },
  { id: 'roots', group: 'Songs', title: 'Old favourites', description: 'Play 3 traditional or fingerstyle pieces.', progress: count('rootsSongs', 3) },
  { id: 'own-song', group: 'Songs', title: 'Songwriter', description: 'Create a chart of your own in My Songs.', progress: count('customSongs', 1) },
  { id: 'first-changes', group: 'Skills', title: 'On the clock', description: 'Record a one-minute chord-change score.', progress: count('changeDrills', 1) },
  { id: 'changes-30', group: 'Skills', title: 'Smooth changes', description: 'Make 30 chord changes in a minute.', progress: count('bestChanges', 30) },
  { id: 'changes-60', group: 'Skills', title: 'Quick hands', description: 'Make 60 chord changes in a minute.', progress: count('bestChanges', 60) },
  { id: 'xp-5', group: 'Skills', title: 'Player level 5', description: 'Reach player level 5.', progress: count('xpLevel', 5) },
  { id: 'xp-10', group: 'Skills', title: 'Player level 10', description: 'Reach player level 10.', progress: count('xpLevel', 10) },
];

export function getAchievement(id) {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

/** Ids of every badge whose target is met by the current state (whether or not it was already awarded). */
export function earnedAchievementIds(state, data, today) {
  const ctx = achievementContext(state, data, today);
  return ACHIEVEMENTS.filter((a) => {
    const [value, target] = a.progress(ctx);
    return value >= target;
  }).map((a) => a.id);
}

/** Award anything newly earned. → the definitions that were just unlocked (empty when nothing changed). */
export function syncAchievements(store, today = dayString(), data) {
  const state = store.get();
  const fresh = earnedAchievementIds(state, data, today).filter((id) => !state.achievements?.[id]);
  if (!fresh.length) return [];
  store.update((s) => {
    if (!s.achievements || typeof s.achievements !== 'object') s.achievements = {};
    for (const id of fresh) s.achievements[id] = today;
  });
  return fresh.map(getAchievement);
}

let watching = null;

/**
 * Re-check the badges shortly after every store change. onUnlock(defs) is called with what was just earned.
 * Safe to call more than once: only the first call installs the watcher. → uninstall()
 */
export function installAchievementWatcher(store, onUnlock) {
  if (watching) return watching;
  let timer = null;
  let busy = false;
  const check = () => {
    timer = null;
    if (busy) return;
    busy = true;
    try {
      const unlocked = syncAchievements(store);
      if (unlocked.length && typeof onUnlock === 'function') onUnlock(unlocked);
    } catch (err) {
      console.error('Achievement check failed', err);
    } finally {
      busy = false;
    }
  };
  const unsubscribe = store.subscribe(() => {
    if (busy || timer !== null) return;
    timer = setTimeout(check, 600);
  });
  watching = () => {
    unsubscribe();
    if (timer !== null) clearTimeout(timer);
    watching = null;
  };
  return watching;
}
