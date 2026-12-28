// views/learn.js — the course path: nine levels, each a list of lessons that are done, current, open or locked.

import { el, toast, progressRing } from '../core/dom.js';
import store from '../core/store.js';
import { LEVELS, allLessons, isUnlocked, firstIncompleteLesson, previousLesson } from '../data/curriculum.js';
import { ensureShellStyles, icon, percent } from './shell-common.js';

function lessonNode(lesson, number, state, currentId) {
  const record = state.lessons[lesson.id];
  const done = Boolean(record?.done);
  const unlocked = isUnlocked(lesson.id, state);
  const current = lesson.id === currentId;
  const reached = Number(state.steps[lesson.id]) || 0;
  const started = !done && reached > 0;

  let end;
  if (done && record.read) end = [el('span', { class: 'badge badge--warn' }, lesson.steps.some((s) => s.type === 'exercise') ? 'Read, not played yet' : 'Skimmed')];
  else if (done) end = [el('span', { class: 'badge badge--ok' }, 'Done'), record.best > 0 && record.best < 1 ? el('span', {}, `Score ${percent(record.best)}`) : null];
  else if (!unlocked) end = [el('span', { class: 'row gap-1' }, icon('lock'), 'Locked')];
  else if (current) end = [el('span', { class: 'badge badge--primary' }, started ? 'Continue' : 'Start here')];
  else end = [el('span', { class: 'badge' }, started ? 'Started' : 'Open')];

  const inner = [
    el('span', { class: 'sh-node-num', 'aria-hidden': 'true' }, done ? icon('check') : String(number)),
    el('span', { class: 'sh-node-main' },
      el('span', { class: 'sh-node-title' }, lesson.title),
      el('span', { class: 'sh-node-sub' }, started ? `Step ${reached + 1} of ${lesson.steps.length} · ${lesson.minutes || 10} min` : `${lesson.minutes || 10} min · ${lesson.summary || ''}`)),
    el('span', { class: 'sh-node-end' }, end),
  ];
  const cls = ['path-node', done && 'is-done', current && 'is-current', !unlocked && 'is-locked'];
  if (unlocked) return el('a', { class: cls, href: `#/lesson/${lesson.id}`, dataset: { lesson: lesson.id }, 'aria-current': current ? 'step' : null }, inner);
  return el('button', {
    type: 'button', class: cls, dataset: { lesson: lesson.id }, 'aria-disabled': 'true',
    'aria-label': `${lesson.title}. Locked.`,
    onClick: () => {
      const prev = previousLesson(lesson.id);
      toast(prev ? `Finish "${prev.title}" first. (Settings has an "unlock all lessons" switch.)` : 'Finish the earlier lessons first.', 'info');
    },
  }, inner);
}

export default {
  id: 'learn',
  title: 'Learn',

  mount(container) {
    ensureShellStyles();
    const state = store.get();
    const lessons = allLessons();
    const doneCount = lessons.filter((l) => state.lessons[l.id]?.done).length;
    const current = firstIncompleteLesson(state);
    const currentLevel = current ? Number(/^l(\d+)-/.exec(current.id)?.[1] ?? 0) : -1;

    const path = el('div', { class: 'path' });
    for (const level of LEVELS) {
      const list = level.lessons || [];
      const done = list.filter((l) => state.lessons[l.id]?.done).length;
      const complete = list.length > 0 && done === list.length;
      const open = level.level === currentLevel || (currentLevel === -1 && level.level === 0);
      const details = el('details', { class: 'sh-level path-level', open, dataset: { level: String(level.level) } },
        el('summary', {},
          progressRing(list.length ? done / list.length : 0, { size: 52, stroke: 6, label: complete ? '✓' : `${done}/${list.length}`, class: complete ? 'ring--ok' : '', title: `Level ${level.level}: ${done} of ${list.length} lessons done` }),
          el('span', { class: 'sh-level-main' },
            el('span', { class: 'tag' }, `Level ${level.level}`),
            el('span', { class: 'sh-level-title' }, level.title),
            el('span', { class: 'sh-level-desc' }, level.description || '')),
          el('span', { class: 'sh-level-chevron', 'aria-hidden': 'true' }, '›')),
        el('div', { class: 'sh-level-body' },
          list.length
            ? list.map((lesson, i) => lessonNode(lesson, i + 1, state, current?.id))
            : el('p', { class: 'text-dim' }, 'Lessons for this level are on their way.')));
      path.append(details);
    }

    container.append(
      el('header', { class: 'page-header' },
        el('h1', { class: 'page-title' }, 'Learn'),
        el('p', { class: 'page-subtitle' }, `A complete course from your first note to playing by ear. ${doneCount} of ${lessons.length} lessons done.`)),
      el('div', { class: 'progress', role: 'img', 'aria-label': `Course progress: ${doneCount} of ${lessons.length} lessons` },
        el('div', { class: 'progress-bar', style: { width: `${lessons.length ? (doneCount / lessons.length) * 100 : 0}%` } })),
      current
        ? el('div', { class: 'cluster' }, el('a', { class: 'btn btn--primary btn--lg', href: `#/lesson/${current.id}` }, icon('play', { filled: true }),
          doneCount === 0 && !(state.steps[current.id] > 0) ? `Start: ${current.title}` : `Continue: ${current.title}`))
        : el('div', { class: 'callout callout--ok' }, el('strong', {}, 'Course complete. '), 'Every lesson stays open, so revisit anything you like.'),
      path,
      state.settings.unlockAll
        ? el('p', { class: 'text-sm text-faint' }, 'All lessons are unlocked (Settings). The course still works best in order.')
        : el('p', { class: 'text-sm text-faint' }, 'Lessons open one at a time so nothing is skipped. Already play a little? Settings has a switch that unlocks everything.'),
    );

    // Bring the current lesson into view on a long page.
    const node = current ? path.querySelector(`[data-lesson="${current.id}"]`) : null;
    if (node && doneCount > 2) requestAnimationFrame(() => node.scrollIntoView({ block: 'center' }));
    return null;
  },
};
