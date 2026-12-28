// views/progress.js — how the learner is doing: player level, streak calendar, practice time, lessons,
// song stars, drill bests and badges.

import { el, svg, progressRing } from '../core/dom.js';
import store, { dayString, levelFromXp } from '../core/store.js';
import { LEVELS, allLessons } from '../data/curriculum.js';
import { SONGS, customSongs } from '../data/songs.js';
import { ACHIEVEMENTS, achievementContext, syncAchievements } from '../data/achievements.js';
import { recentDays, shiftDay, secondsOn, totalPracticeSeconds, formatDuration, practiceToday } from '../core/plan.js';
import { chordLabel } from '../ui/diagrams.js';
import { ensureShellStyles, icon, starRow, percent, safely } from './shell-common.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function weekdayOf(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
function niceDay(day) {
  const [, m, d] = day.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** Days with any recorded activity: the practice log plus the day the streak was last counted. */
function activeDays(state) {
  const map = new Map();
  for (const entry of state.practiceLog) map.set(entry.day, (map.get(entry.day) || 0) + entry.seconds);
  if (state.streak.lastDay && !map.has(state.streak.lastDay)) map.set(state.streak.lastDay, 1);
  for (const drill of Object.values(state.drills)) for (const h of drill?.history ?? []) if (!map.has(h.day)) map.set(h.day, 1);
  return map;
}

function statCard(value, label, sub) {
  return el('div', { class: 'card card--tight' }, el('div', { class: 'stat' }, el('span', { class: 'stat-value' }, value), el('span', { class: 'stat-label' }, label)), sub ? el('p', { class: 'text-sm text-dim' }, sub) : null);
}

/** Twelve weeks of practice, one column per week, Monday at the top. Darker = longer. */
function calendar(state, today) {
  const WEEKS = 12;
  const days = activeDays(state);
  const goal = Math.max(1, state.settings.dailyMinutes) * 60;
  const mondayOffset = (weekdayOf(today) + 6) % 7; // days since Monday
  const firstDay = shiftDay(today, -(mondayOffset + (WEEKS - 1) * 7));
  const grid = el('div', { class: 'sh-cal', style: { '--weeks': String(WEEKS) }, role: 'img', 'aria-label': `Practice calendar for the last ${WEEKS} weeks. ${[...days.keys()].filter((d) => d >= firstDay).length} days practised.` });
  for (let row = 0; row < 7; row++) {
    grid.append(el('span', { class: 'sh-cal-day', 'aria-hidden': 'true' }, row % 2 === 0 ? WEEKDAYS[(row + 1) % 7] : ''));
    for (let week = 0; week < WEEKS; week++) {
      const day = shiftDay(firstDay, week * 7 + row);
      const seconds = days.get(day) || 0;
      const level = seconds <= 0 ? 0 : seconds >= goal ? 3 : seconds >= goal / 2 ? 2 : 1;
      const future = day > today;
      grid.append(el('span', {
        class: ['sh-cal-cell', future && 'is-future', day === today && 'is-today'],
        dataset: { level: String(level), day },
        title: future ? niceDay(day) : `${niceDay(day)}: ${seconds > 1 ? formatDuration(seconds) : seconds === 1 ? 'practised' : 'no practice'}`,
      }));
    }
  }
  return el('div', { class: 'stack stack--sm' },
    grid,
    el('div', { class: 'sh-cal-legend' }, 'Less',
      [0, 1, 2, 3].map((l) => el('span', { class: 'sh-cal-cell', dataset: { level: String(l) } })), 'More',
      el('span', { class: 'text-faint' }, '· the outlined square is today')));
}

/** Minutes per day for the last 14 days. One series; the days that met the goal are marked with a tick. */
function minutesChart(state, today) {
  const days = recentDays(state, today, 14);
  const goal = Math.max(1, state.settings.dailyMinutes);
  const mins = days.map((d) => Math.round(d.seconds / 60));
  const max = Math.max(goal, ...mins, 1);
  const cols = days.map((d, i) => {
    const m = mins[i];
    const met = m >= goal;
    const dow = WEEKDAYS[weekdayOf(d.day)][0];
    return el('div', { class: ['sh-bar-col', d.day === today && 'is-today'], title: `${niceDay(d.day)}: ${m} min${met ? ' (goal reached)' : ''}` },
      el('span', { class: 'sh-bar-value' }, m > 0 ? `${m}${met ? '✓' : ''}` : ''),
      el('span', { class: ['sh-bar', m === 0 && 'is-empty', met && 'is-goal'], style: { height: `${m === 0 ? 2 : Math.max(4, (m / max) * 100)}%` } }),
      el('span', { class: 'sh-bar-label' }, d.day === today ? 'Today' : dow));
  });
  const table = el('table', { class: 'sr-only' },
    el('caption', {}, 'Minutes practised per day, last 14 days'),
    el('tbody', {}, days.map((d, i) => el('tr', {}, el('th', { scope: 'row' }, niceDay(d.day)), el('td', {}, `${mins[i]} minutes`)))));
  return el('div', { class: 'stack stack--sm' },
    el('div', { class: 'sh-bars', style: { '--bars': String(days.length) }, 'aria-hidden': 'true' }, cols),
    table,
    el('div', { class: 'sh-chart-key' },
      el('span', {}, el('span', { class: 'sh-key-swatch', style: { background: 'var(--primary)' } }), 'Minutes practised'),
      el('span', {}, el('span', { class: 'sh-key-swatch', style: { background: 'var(--ok)' } }), `✓ Reached your ${goal}-minute goal`)));
}

/** A small line of a drill's history (one point per day). */
function sparkline(history, label) {
  const values = history.map((h) => Number(h.value) || 0);
  const W = 240;
  const H = 44;
  const pad = 5;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const x = (i) => (values.length === 1 ? W / 2 : pad + (i * (W - 2 * pad)) / (values.length - 1));
  const y = (v) => H - pad - ((v - min) / (max - min || 1)) * (H - 2 * pad);
  const points = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return svg('svg', { class: 'sh-spark', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': `${label}: ${values.join(', ')}` },
    values.length > 1 ? svg('polyline', { class: 'sh-spark-line', points, 'vector-effect': 'non-scaling-stroke' }) : null,
    svg('circle', { class: 'sh-spark-dot', cx: x(values.length - 1), cy: y(values[values.length - 1]), r: 3.5 }));
}

const SCALE_WORDS = { minorPentatonic: 'minor pentatonic', majorPentatonic: 'major pentatonic', naturalMinor: 'natural minor', major: 'major', blues: 'blues' };

/** Human name and unit for a drill key written by the tools ('changes:Em-Am', 'scale:A-minorPentatonic', 'ear:…', 'strum:…'). */
function describeDrill(key) {
  const [kind, ...restParts] = key.split(':');
  const rest = restParts.join(':');
  if (kind === 'changes') return { group: 'Chord changes', title: rest.split('-').map(chordLabel).join(' → '), unit: 'per minute' };
  if (kind === 'scale') {
    const [root, scale] = rest.split('-');
    return { group: 'Scales', title: `${root} ${SCALE_WORDS[scale] || scale || ''}`.trim(), unit: 'notes per minute' };
  }
  const groups = { ear: 'Ear training', strum: 'Strumming', fretboard: 'Fretboard', tuner: 'Tuning' };
  const pretty = rest.replace(/[-_:]+/g, ' ').trim();
  return { group: groups[kind] || 'Other drills', title: pretty ? pretty.charAt(0).toUpperCase() + pretty.slice(1) : kind, unit: 'score' };
}

function drillSection(state) {
  const entries = Object.entries(state.drills).filter(([, d]) => d && Array.isArray(d.history) && d.history.length);
  if (!entries.length) {
    return el('div', { class: 'card card--flat' },
      el('p', { class: 'text-dim' }, 'Your best scores from the one-minute chord changes, scale practice and the other trainers will be charted here.'),
      el('div', { class: 'cluster' }, el('a', { class: 'btn btn--secondary', href: '#/tools' }, 'Open the practice tools')));
  }
  entries.sort((a, b) => String(b[1].history.at(-1).day).localeCompare(String(a[1].history.at(-1).day)));
  const card = ([key, drill]) => {
    const info = describeDrill(key);
    const last = drill.history.at(-1);
    return el('div', { class: 'card card--tight', dataset: { drill: key } },
      el('span', { class: 'card-kicker' }, info.group),
      el('div', { class: 'spread' }, el('span', { class: 'bold' }, info.title), el('span', { class: 'stat-value' }, String(Math.round(drill.best)))),
      sparkline(drill.history.slice(-30), `${info.title} history`),
      el('div', { class: 'spread text-xs text-dim' },
        el('span', {}, `Best, ${info.unit}`),
        el('span', {}, `${drill.history.length} ${drill.history.length === 1 ? 'day' : 'days'} · last ${niceDay(last.day)}: ${Math.round(last.value)}`)));
  };
  return withMore(entries.map(card), 6, (n) => `Show ${n} more drill${n === 1 ? '' : 's'}`);
}

/** A grid of the first `limit` cards, with the rest folded away behind a "show more" disclosure. */
function withMore(cards, limit, label) {
  const first = el('div', { class: 'grid grid--auto' }, cards.slice(0, limit));
  if (cards.length <= limit) return first;
  return el('div', { class: 'stack' }, first,
    el('details', { class: 'sh-more' }, el('summary', { class: 'btn btn--secondary' }, label(cards.length - limit)), el('div', { class: 'grid grid--auto mt-3' }, cards.slice(limit))));
}

function badgeGrid(state, today) {
  const ctx = achievementContext(state, undefined, today);
  const earned = state.achievements || {};
  const sorted = ACHIEVEMENTS.map((a, order) => ({ a, order, day: earned[a.id] || null, progress: a.progress(ctx) }))
    .sort((x, y) => (x.day ? 0 : 1) - (y.day ? 0 : 1) || (y.progress[0] / y.progress[1]) - (x.progress[0] / x.progress[1]) || x.order - y.order);
  const earnedTotal = sorted.filter((x) => x.day).length;
  const cards = sorted.map(({ a, day, progress: [value, target] }) => {
    const fraction = Math.max(0, Math.min(1, value / target));
    const timeBased = a.id.startsWith('practice-') || a.id === 'goal-day';
    const progressText = timeBased ? `${formatDuration(value)} of ${formatDuration(target)}` : `${Math.floor(value)} of ${target}`;
    return el('div', { class: ['sh-badge', day && 'is-earned'], dataset: { badge: a.id } },
      el('span', { class: 'sh-badge-mark', 'aria-hidden': 'true' }, icon(day ? 'star' : 'lock', { filled: Boolean(day) })),
      el('div', { class: 'sh-badge-main' },
        el('span', { class: 'sh-badge-title' }, a.title),
        el('span', { class: 'sh-badge-desc' }, a.description),
        day
          ? el('span', { class: 'text-xs text-ok' }, `Earned ${niceDay(day)}`)
          : [target > 1 ? el('div', { class: 'progress', 'aria-hidden': 'true' }, el('div', { class: 'progress-bar', style: { width: `${fraction * 100}%` } })) : null,
            el('span', { class: 'text-xs text-dim' }, target > 1 ? progressText : 'Not yet earned')]));
  });
  // Show what has been earned plus the three closest; the rest stays one tap away.
  return withMore(cards, Math.max(6, earnedTotal + 3), (n) => `Show ${n} more to earn`);
}

export default {
  id: 'progress',
  title: 'Progress',

  mount(container) {
    ensureShellStyles();
    safely(() => syncAchievements(store));
    const state = store.get();
    const today = dayString();
    const lessons = allLessons();
    const xp = levelFromXp(state.xp);
    const doneCount = lessons.filter((l) => state.lessons[l.id]?.done).length;
    const practice = practiceToday(state, today);
    const weekSeconds = recentDays(state, today, 7).reduce((n, d) => n + d.seconds, 0);
    const playable = [...SONGS, ...customSongs()];
    const played = playable.map((song) => ({ song, record: state.songs[song.id] })).filter((x) => x.record?.plays > 0);
    const stars = SONGS.reduce((n, s) => n + (state.songs[s.id]?.stars ?? 0), 0);
    const earnedCount = ACHIEVEMENTS.filter((a) => state.achievements?.[a.id]).length;
    const practisedToday = state.streak.lastDay === today || secondsOn(state, today) > 0;

    container.append(
      el('header', { class: 'page-header' },
        el('h1', { class: 'page-title' }, 'Progress'),
        el('p', { class: 'page-subtitle' }, doneCount === 0 && state.xp === 0 ? 'Everything you play is counted here. Start with Lesson 1.' : 'Small, regular practice adds up. Here is the proof.')),

      el('section', { class: 'card' },
        el('div', { class: 'row gap-4' },
          progressRing(xp.into / xp.needed, { size: 84, stroke: 9, label: String(xp.level), title: `Player level ${xp.level}` }),
          el('div', { class: 'stack stack--sm grow' },
            el('h2', { class: 'card-title' }, `Player level ${xp.level}`),
            el('p', { class: 'text-dim' }, `${state.xp} XP in total · ${xp.needed - xp.into} XP to level ${xp.level + 1}`),
            el('div', { class: 'progress', role: 'img', 'aria-label': `${xp.into} of ${xp.needed} XP towards the next level` }, el('div', { class: 'progress-bar', style: { width: `${(xp.into / xp.needed) * 100}%` } })),
            el('p', { class: 'text-sm text-faint' }, 'You earn XP by finishing lessons and by playing exercises and songs.')))),

      el('div', { class: 'grid grid--4' },
        statCard(String(state.streak.count), state.streak.count === 1 ? 'Day streak' : 'Days in a row', practisedToday ? `Today counted · best ${state.streak.best}` : `Play today to keep it · best ${state.streak.best}`),
        statCard(`${doneCount}/${lessons.length}`, 'Lessons done', `${Math.round((doneCount / Math.max(1, lessons.length)) * 100)}% of the course`),
        statCard(String(stars), 'Song stars', `${played.length} ${played.length === 1 ? 'song' : 'songs'} played`),
        statCard(formatDuration(totalPracticeSeconds(state)), 'Total practice', `${formatDuration(weekSeconds)} in the last 7 days`)),

      el('section', { class: 'section' },
        el('h2', { class: 'section-title' }, 'Practice'),
        el('div', { class: 'split' },
          el('div', { class: 'card' },
            el('div', { class: 'spread' }, el('h3', { class: 'card-title' }, 'Minutes per day'), el('span', { class: 'text-sm text-dim' }, 'Last 14 days')),
            minutesChart(state, today),
            el('p', { class: 'text-sm text-dim' }, practice.done ? `Today: ${formatDuration(practice.seconds)}. Goal reached.` : `Today: ${formatDuration(practice.seconds)} of your ${state.settings.dailyMinutes}-minute goal.`)),
          el('div', { class: 'card' },
            el('div', { class: 'spread' }, el('h3', { class: 'card-title' }, 'Practice calendar'), el('span', { class: 'text-sm text-dim' }, 'Last 12 weeks')),
            calendar(state, today)))),

      el('section', { class: 'section' },
        el('h2', { class: 'section-title' }, 'Course'),
        el('div', { class: 'card stack' }, LEVELS.map((level) => {
          const list = level.lessons || [];
          const done = list.filter((l) => state.lessons[l.id]?.done).length;
          return el('div', { class: 'sh-levelrow' },
            el('span', { class: 'truncate' }, el('span', { class: 'text-dim' }, `Level ${level.level} · `), level.title),
            el('span', { class: 'text-sm text-dim nowrap' }, `${done} of ${list.length}`),
            el('div', { class: ['progress', done === list.length && list.length > 0 && 'progress--ok'], role: 'img', 'aria-label': `Level ${level.level}: ${done} of ${list.length} lessons done` },
              el('div', { class: 'progress-bar', style: { width: `${list.length ? (done / list.length) * 100 : 0}%` } })));
        }), el('div', { class: 'cluster' }, el('a', { class: 'btn btn--secondary', href: '#/learn' }, 'Open the course')))),

      el('section', { class: 'section' },
        el('div', { class: 'spread' }, el('h2', { class: 'section-title' }, 'Songs'), el('span', { class: 'text-sm text-dim' }, `${stars} of ${SONGS.length * 3} stars`)),
        played.length
          ? el('div', { class: 'list' }, played
            .sort((a, b) => String(b.record.lastPlayed || '').localeCompare(String(a.record.lastPlayed || '')))
            .slice(0, 8)
            .map(({ song, record }) => el('a', { class: 'list-item', href: `#/song/${encodeURIComponent(song.id)}` },
              el('span', { class: 'list-item-main' }, el('span', { class: 'list-item-title' }, song.title || 'Untitled'), el('span', { class: 'list-item-sub' }, `Best ${percent(record.bestAccuracy)} · played ${record.plays}×`)),
              el('span', { class: 'list-item-end' }, starRow(record.stars)))))
          : el('div', { class: 'card card--flat' }, el('p', { class: 'text-dim' }, 'No songs played yet. Each song gives up to three stars for accuracy.'), el('div', { class: 'cluster' }, el('a', { class: 'btn btn--secondary', href: '#/songs' }, 'Browse songs')))),

      el('section', { class: 'section' },
        el('h2', { class: 'section-title' }, 'Drill bests'),
        drillSection(state)),

      el('section', { class: 'section' },
        el('div', { class: 'spread' }, el('h2', { class: 'section-title' }, 'Badges'), el('span', { class: 'text-sm text-dim' }, `${earnedCount} of ${ACHIEVEMENTS.length} earned`)),
        badgeGrid(state, today)),
    );
    return null;
  },
};
