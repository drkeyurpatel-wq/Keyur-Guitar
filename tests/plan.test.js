// tests/plan.test.js — today's practice plan (core/plan.js) against the real curriculum and song library.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPlan, planLength, pickRevisionLesson, courseProgress, knownChangeDrills, pickReviewDrill, pickSkill, pickSong, pickWarmup,
  practiceToday, recentDays, shiftDay, dayNumber, formatDuration, levelOfLessonId, changeDrillKey, totalPracticeSeconds,
} from '../js/core/plan.js';
import { defaultState } from '../js/core/store.js';
import { allLessons, getLesson } from '../js/data/curriculum.js';
import { SONGS, getSong } from '../js/data/songs.js';

const lessons = allLessons();
const TODAY = '2026-03-10';

function stateWithDone(count, extra = {}) {
  const state = defaultState();
  for (const lesson of lessons.slice(0, count)) state.lessons[lesson.id] = { done: true, best: 0.8, completedAt: '2026-03-01T10:00:00.000Z' };
  return Object.assign(state, extra);
}
const kinds = (plan) => plan.items.map((i) => i.kind);

test('planLength snaps to 10, 20 or 30', () => {
  assert.equal(planLength(10), 10);
  assert.equal(planLength(14), 10);
  assert.equal(planLength(16), 20);
  assert.equal(planLength(27), 30);
  assert.equal(planLength(90), 30);
  assert.equal(planLength(undefined), 20);
  assert.equal(planLength('abc'), 20);
});

test('day helpers', () => {
  assert.equal(shiftDay('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDay('2024-02-28', 1), '2024-02-29');
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
  assert.equal(dayNumber('2026-03-11') - dayNumber('2026-03-10'), 1);
  assert.equal(dayNumber('nonsense'), 0);
  assert.equal(levelOfLessonId('l3-04'), 3);
  assert.ok(Number.isNaN(levelOfLessonId('custom')));
  assert.equal(changeDrillKey(['Em', 'Am']), 'changes:Em-Am');
});

test('formatDuration', () => {
  assert.equal(formatDuration(0), '0 sec');
  assert.equal(formatDuration(45), '45 sec');
  assert.equal(formatDuration(12 * 60), '12 min');
  assert.equal(formatDuration(65 * 60), '1 h 05 min');
  assert.equal(formatDuration(-5), '0 sec');
});

test('a brand-new learner gets tune → warm-up → Lesson 1, at every plan length', () => {
  for (const minutes of [10, 20, 30]) {
    const plan = buildPlan({ state: defaultState(), lessons, songs: SONGS, minutes, today: TODAY });
    assert.deepEqual(kinds(plan), ['tune', 'warmup', 'lesson'], `${minutes} minutes`);
    assert.equal(plan.minutes, minutes, 'spare time goes to the lesson');
    assert.equal(plan.items[2].href, `#/lesson/${lessons[0].id}`);
    assert.match(plan.items[2].title, /^New lesson: /);
    assert.equal(plan.level, 0);
    assert.equal(plan.courseComplete, false);
  }
});

test('plan minutes always add up to the chosen length, wherever the learner is', () => {
  for (let done = 0; done <= lessons.length; done += 3) {
    for (const minutes of [10, 20, 30]) {
      const plan = buildPlan({ state: stateWithDone(done), lessons, songs: SONGS, minutes, today: TODAY });
      assert.equal(plan.minutes, minutes, `${done} lessons done, ${minutes} minutes`);
      for (const item of plan.items) {
        assert.ok(item.minutes > 0, `${item.id} has time`);
        assert.ok(item.title && item.detail, `${item.id} has text`);
        if (item.href) assert.match(item.href, /^#\//);
      }
      assert.equal(new Set(plan.items.map((i) => i.id)).size, plan.items.length, 'item ids are unique');
    }
  }
});

test('every plan link points at something that exists', () => {
  for (let done = 0; done <= lessons.length; done += 1) {
    const plan = buildPlan({ state: stateWithDone(done), lessons, songs: SONGS, minutes: 30, today: TODAY });
    for (const item of plan.items) {
      if (item.lessonId) assert.ok(getLesson(item.lessonId), item.lessonId);
      if (item.songId) assert.ok(getSong(item.songId), item.songId);
    }
  }
});

test('the 20 and 30 minute plans add a review and a song once there is something to review and play', () => {
  const state = stateWithDone(30);
  // From Level 3 the review slot rotates over four days: chord changes, ear training, strumming trainer, note finder.
  const CHANGES_DAY = '2026-03-08';
  assert.equal(dayNumber(CHANGES_DAY) % 4, 0);
  const plan = buildPlan({ state, lessons, songs: SONGS, minutes: 20, today: CHANGES_DAY });
  assert.deepEqual(kinds(plan), ['tune', 'warmup', 'review', 'lesson', 'song']);
  assert.match(plan.items[2].href, /^#\/tools\/changes\//);
  assert.match(plan.items[4].href, /^#\/song\//);
  const rotation = [1, 2, 3].map((d) => buildPlan({ state, lessons, songs: SONGS, minutes: 20, today: shiftDay(CHANGES_DAY, d) }).items[2]);
  assert.deepEqual(rotation.map((i) => i.href), ['#/tools/ear', '#/tools/strum', '#/tools/fretboard']);
  assert.deepEqual(rotation.map((i) => i.kind), ['review', 'review', 'review']);
  assert.equal(pickSkill(2, shiftDay(CHANGES_DAY, 1)), null, 'before Level 3 the review slot is always chord changes or revision');
  assert.equal(pickSkill(3, CHANGES_DAY), null);
  const short = buildPlan({ state, lessons, songs: SONGS, minutes: 10, today: TODAY });
  assert.deepEqual(kinds(short), ['tune', 'warmup', 'lesson']);
});

test('a started lesson is offered as "Continue"', () => {
  const state = stateWithDone(4);
  state.steps[lessons[4].id] = 3;
  const plan = buildPlan({ state, lessons, songs: SONGS, minutes: 20, today: TODAY });
  const item = plan.items.find((i) => i.kind === 'lesson');
  assert.match(item.title, /^Continue: /);
  assert.equal(item.cta, 'Continue lesson');
});

test('review prefers a change never practised, then the one furthest below its target', () => {
  const state = stateWithDone(lessons.length);
  const drills = knownChangeDrills(state, lessons);
  assert.ok(drills.length >= 10, 'the course has plenty of chord-change drills');
  assert.equal(new Set(drills.map((d) => [...d.chords].sort().join('|'))).size, drills.length, 'no duplicates');
  assert.equal(pickReviewDrill(state, lessons).lastDay, null);

  // Record every drill at its target, except one that is far below.
  drills.forEach((d, i) => {
    state.drills[changeDrillKey(d.chords)] = { best: i === 5 ? 2 : d.target, history: [{ day: '2026-03-01', value: 1 }] };
  });
  const weakest = pickReviewDrill(state, lessons);
  assert.deepEqual(weakest.chords, drills[5].chords);
  assert.equal(weakest.best, 2);
});

test('a drill recorded with the chords in the other order still counts', () => {
  const state = stateWithDone(lessons.length);
  const first = knownChangeDrills(state, lessons)[0];
  state.drills[changeDrillKey([...first.chords].reverse())] = { best: 17, history: [{ day: '2026-03-02', value: 17 }] };
  assert.equal(knownChangeDrills(state, lessons)[0].best, 17);
});

test('no chord-change review before any chord-change lesson is finished; a finished lesson is revised instead', () => {
  const state = stateWithDone(2);
  assert.equal(pickReviewDrill(state, lessons), null);
  const plan = buildPlan({ state, lessons, songs: SONGS, minutes: 30, today: TODAY });
  const review = plan.items.find((i) => i.kind === 'review');
  assert.ok(review, 'there is a review item');
  assert.match(review.href, /^#\/lesson\//);
  assert.ok(state.lessons[review.lessonId].done);
});

test('songs are only suggested once the learner has reached their level', () => {
  const none = courseProgress(defaultState(), lessons);
  assert.equal(pickSong(defaultState(), SONGS, none, TODAY), null);
  for (let done = 1; done <= lessons.length; done += 2) {
    const state = stateWithDone(done);
    const progress = courseProgress(state, lessons);
    const song = pickSong(state, SONGS, progress, TODAY);
    if (song) assert.ok(progress.courseComplete || song.level <= progress.level, `${song.id} at ${done} lessons`);
  }
});

test('the suggested song changes from day to day and favours songs without stars', () => {
  const state = stateWithDone(40);
  const progress = courseProgress(state, lessons);
  const picks = new Set();
  for (let i = 0; i < 6; i++) picks.add(pickSong(state, SONGS, progress, shiftDay(TODAY, i)).id);
  assert.ok(picks.size >= 2, 'rotates');
  for (const id of picks) state.songs[id] = { plays: 3, bestAccuracy: 1, bestScore: 999, stars: 3, lastPlayed: null };
  const next = pickSong(state, SONGS, progress, TODAY);
  assert.ok(!picks.has(next.id), 'moves on from three-star songs');
});

test('warm-ups never come from above the learner level', () => {
  for (let level = 0; level <= 8; level++) {
    for (let i = 0; i < 8; i++) {
      const warmup = pickWarmup(level, shiftDay(TODAY, i));
      assert.ok(warmup && warmup.level <= level);
      assert.ok(warmup.title && warmup.detail);
    }
  }
});

test('when the course is finished the plan revisits a lesson and still ends with a song', () => {
  const state = stateWithDone(lessons.length);
  const plan = buildPlan({ state, lessons, songs: SONGS, minutes: 30, today: TODAY });
  assert.equal(plan.courseComplete, true);
  assert.deepEqual(kinds(plan), ['tune', 'warmup', 'review', 'lesson', 'song']);
  assert.match(plan.items[3].title, /^Revisit: /);
});

test('courseProgress counts lessons and finds the current level', () => {
  const p = courseProgress(stateWithDone(10), lessons);
  assert.equal(p.doneCount, 10);
  assert.equal(p.total, lessons.length);
  assert.equal(p.next.id, lessons[10].id);
  assert.equal(p.level, levelOfLessonId(lessons[10].id));
  assert.ok(p.levelTotal > 0 && p.levelDone < p.levelTotal);
  const empty = courseProgress(defaultState(), []);
  assert.equal(empty.next, null);
  assert.equal(empty.courseComplete, false);
});

test('buildPlan survives missing or odd input', () => {
  const plan = buildPlan({ state: defaultState(), lessons: [], songs: [], today: TODAY });
  assert.deepEqual(kinds(plan), ['tune', 'warmup']);
  assert.doesNotThrow(() => buildPlan({ state: {}, lessons, songs: SONGS, minutes: 20, today: '' }));
  assert.doesNotThrow(() => buildPlan());
});

test('practice statistics', () => {
  const state = defaultState();
  state.settings.dailyMinutes = 10;
  state.practiceLog = [{ day: '2026-03-08', seconds: 300 }, { day: TODAY, seconds: 240 }, { day: TODAY, seconds: 60 }];
  assert.deepEqual(practiceToday(state, TODAY), { seconds: 300, goalSeconds: 600, fraction: 0.5, done: false });
  state.practiceLog.push({ day: TODAY, seconds: 900 });
  assert.equal(practiceToday(state, TODAY).done, true);
  assert.equal(practiceToday(state, TODAY).fraction, 1);
  const week = recentDays(state, TODAY, 7);
  assert.equal(week.length, 7);
  assert.equal(week[6].day, TODAY);
  assert.equal(week[4].seconds, 300);
  assert.equal(week[0].day, '2026-03-04');
  assert.equal(totalPracticeSeconds(state), 1500);
});

test('revision never sends the learner to "replay an exercise" in a lesson that has none', () => {
  const lessons = [
    { id: 'a', title: 'Reading only', steps: [{ type: 'text' }, { type: 'quiz' }] },
    { id: 'b', title: 'With playing', steps: [{ type: 'text' }, { type: 'exercise' }] },
  ];
  const onlyReading = { lessons: { a: { done: true, best: 1 } } };
  assert.equal(pickRevisionLesson(onlyReading, lessons, '2026-01-05'), null);
  const both = { lessons: { a: { done: true, best: 0 }, b: { done: true, best: 0.9 } } };
  for (const day of ['2026-01-05', '2026-01-06', '2026-01-07']) assert.equal(pickRevisionLesson(both, lessons, day).id, 'b');
});
