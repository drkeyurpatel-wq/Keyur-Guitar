// data/curriculum.js — aggregates the nine course levels and answers "what comes next / is it unlocked".
import level0 from './lessons/level0.js';
import level1 from './lessons/level1.js';
import level2 from './lessons/level2.js';
import level3 from './lessons/level3.js';
import level4 from './lessons/level4.js';
import level5 from './lessons/level5.js';
import level6 from './lessons/level6.js';
import level7 from './lessons/level7.js';
import level8 from './lessons/level8.js';

/** Level modules in course order: { level, title, description, lessons: Lesson[] }. */
export const LEVELS = [level0, level1, level2, level3, level4, level5, level6, level7, level8];

let cache = null;
function index() {
  if (!cache) {
    const list = [];
    const byId = new Map();
    for (const lvl of LEVELS) {
      for (const lesson of lvl.lessons || []) {
        byId.set(lesson.id, { lesson, level: lvl, position: list.length });
        list.push(lesson);
      }
    }
    cache = { list, byId };
  }
  return cache;
}

/** Every lesson of the course in order. */
export function allLessons() {
  return index().list.slice();
}

export function getLesson(id) {
  return index().byId.get(id)?.lesson;
}

/** The level module a lesson belongs to. */
export function levelOf(id) {
  return index().byId.get(id)?.level;
}

/** The lesson after this one in the course, or null at the end (or for an unknown id). */
export function nextLesson(id) {
  const { list, byId } = index();
  const entry = byId.get(id);
  if (!entry) return null;
  return list[entry.position + 1] ?? null;
}

/** The lesson before this one, or null for the first lesson. */
export function previousLesson(id) {
  const { list, byId } = index();
  const entry = byId.get(id);
  if (!entry || entry.position === 0) return null;
  return list[entry.position - 1];
}

/**
 * Linear unlock: the first lesson is always open; any other lesson opens when the one before it is done.
 * A finished lesson stays open, and Settings → "Unlock all lessons" (state.settings.unlockAll) opens everything.
 */
export function isUnlocked(id, state) {
  const { list, byId } = index();
  const entry = byId.get(id);
  if (!entry) return false;
  if (entry.position === 0) return true;
  if (state?.settings?.unlockAll) return true;
  const lessons = state?.lessons ?? {};
  if (lessons[id]?.done) return true;
  return Boolean(lessons[list[entry.position - 1].id]?.done);
}

/** The first lesson that is not done yet (what "Continue" should open), or null when the course is complete. */
export function firstIncompleteLesson(state) {
  const lessons = state?.lessons ?? {};
  return index().list.find((l) => !lessons[l.id]?.done) ?? null;
}
