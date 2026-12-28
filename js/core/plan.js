// core/plan.js — builds "today's practice plan" and small practice statistics. Pure: no DOM, no storage, no clock.
//
//   buildPlan({ state, lessons, songs, minutes, today }) → { minutes, level, courseComplete, items: PlanItem[] }
//   PlanItem = { id, kind: 'tune'|'warmup'|'review'|'lesson'|'song', title, detail, minutes, href, cta }
//   (from Level 3 the review item is, in turn, chord changes, ear training, the strumming trainer and the note finder)
//
// `lessons` is allLessons() from data/curriculum.js, `songs` is SONGS from data/songs.js, `today` is a
// 'YYYY-MM-DD' string (store.dayString()). The routine is always: tune → warm-up → review → new lesson → song,
// with the shorter plans leaving out the review and the song so the lesson still gets real time.

export const PLAN_LENGTHS = [10, 20, 30];

// Minutes per part for each plan length.
const SPLITS = {
  10: { tune: 1, warmup: 2, review: 0, lesson: 7, song: 0 },
  20: { tune: 1, warmup: 2, review: 4, lesson: 9, song: 4 },
  30: { tune: 2, warmup: 3, review: 6, lesson: 12, song: 7 },
};

/** Snap any number of minutes to the nearest supported plan length (10, 20 or 30). */
export function planLength(minutes) {
  const m = Number(minutes);
  if (!Number.isFinite(m)) return 20;
  let best = PLAN_LENGTHS[0];
  for (const len of PLAN_LENGTHS) if (Math.abs(len - m) < Math.abs(best - m)) best = len;
  return best;
}

/** Course level (0..8) encoded in a lesson id such as 'l3-04'; NaN for anything else. */
export function levelOfLessonId(id) {
  const match = /^l(\d+)-\d+$/.exec(String(id || ''));
  return match ? Number(match[1]) : NaN;
}

/** Whole days since 1970-01-01 for a 'YYYY-MM-DD' string (used to rotate suggestions from day to day). */
export function dayNumber(day) {
  const [y, m, d] = String(day || '').split('-').map(Number);
  if (!y || !m || !d) return 0;
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

/** The day `offset` days away from `day`, as 'YYYY-MM-DD'. */
export function shiftDay(day, offset) {
  const date = new Date(dayNumber(day) * 86400000 + offset * 86400000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

const isDone = (state, id) => Boolean(state?.lessons?.[id]?.done);

/**
 * Where the learner is in the course.
 * → { next (first lesson not done, or null), level (its level; the last level when everything is done),
 *     doneCount, total, courseComplete, levelDone (lessons done in `level`), levelTotal }
 */
export function courseProgress(state, lessons = []) {
  const next = lessons.find((l) => !isDone(state, l.id)) ?? null;
  const doneCount = lessons.reduce((n, l) => n + (isDone(state, l.id) ? 1 : 0), 0);
  const last = lessons[lessons.length - 1];
  const levelRaw = levelOfLessonId(next ? next.id : last?.id);
  const level = Number.isFinite(levelRaw) ? levelRaw : 0;
  const inLevel = lessons.filter((l) => levelOfLessonId(l.id) === level);
  return {
    next,
    level,
    doneCount,
    total: lessons.length,
    courseComplete: lessons.length > 0 && !next,
    levelDone: inLevel.reduce((n, l) => n + (isDone(state, l.id) ? 1 : 0), 0),
    levelTotal: inLevel.length,
  };
}

/** Store key for a chord-change drill, e.g. ['Em','Am'] → 'changes:Em-Am'. */
export function changeDrillKey(chords) {
  return `changes:${(chords || []).join('-')}`;
}

function drillRecord(state, chords) {
  const drills = state?.drills ?? {};
  return drills[changeDrillKey(chords)] ?? drills[changeDrillKey([...chords].reverse())] ?? null;
}

/**
 * Every chord-change drill the learner has met in finished lessons (latest lesson first, duplicates removed).
 * → [{ chords, target, seconds, lessonId, best (0 when never recorded), lastDay }]
 */
export function knownChangeDrills(state, lessons = []) {
  const seen = new Set();
  const out = [];
  for (let i = lessons.length - 1; i >= 0; i--) {
    const lesson = lessons[i];
    if (!isDone(state, lesson.id)) continue;
    for (const step of lesson.steps || []) {
      if (step.type !== 'drill' || step.drill !== 'chord-change' || !Array.isArray(step.chords)) continue;
      const signature = [...step.chords].sort().join('|');
      if (seen.has(signature)) continue;
      seen.add(signature);
      const record = drillRecord(state, step.chords);
      const history = record?.history ?? [];
      out.push({
        chords: step.chords.slice(),
        target: Number(step.target) || 20,
        seconds: Number(step.seconds) || 60,
        lessonId: lesson.id,
        best: Number(record?.best) || 0,
        lastDay: history.length ? history[history.length - 1].day : null,
      });
    }
  }
  return out;
}

/** The chord change that most needs work: never practised first, then the furthest below its target, then the stalest. */
export function pickReviewDrill(state, lessons = []) {
  const drills = knownChangeDrills(state, lessons);
  if (!drills.length) return null;
  const never = drills.find((d) => !d.lastDay);
  if (never) return never;
  return drills
    .slice()
    .sort((a, b) => a.best / a.target - b.best / b.target || String(a.lastDay).localeCompare(String(b.lastDay)))[0];
}

/** The finished lesson with the weakest result, for revision (null when nothing is finished). */
export function pickRevisionLesson(state, lessons = [], today = '') {
  // "Replay one exercise" only makes sense for a lesson that has one (the very first lesson is reading only).
  const done = lessons.filter((l) => isDone(state, l.id) && (!Array.isArray(l.steps) || l.steps.some((s) => s.type === 'exercise')));
  if (!done.length) return null;
  const weakest = done.slice().sort((a, b) => (state.lessons[a.id].best ?? 0) - (state.lessons[b.id].best ?? 0));
  const pool = weakest.slice(0, Math.min(3, weakest.length));
  return pool[dayNumber(today) % pool.length];
}

const WARMUPS = [
  { level: 0, title: 'Wake up your hands', detail: 'Shake your hands loose, then pluck each open string four times, thickest to thinnest, slowly and evenly.', href: null, cta: '' },
  { level: 0, title: 'Open strings with a steady beat', detail: 'Set the metronome to 60 and pluck one open string per click. Change string every four clicks.', href: '#/tools/metronome', cta: 'Open metronome' },
  { level: 1, title: 'Finger walk', detail: 'On string 1 play frets 1, 2, 3, 4 with fingers 1, 2, 3, 4, one note per slow count. Then do the same on string 2.', href: null, cta: '' },
  { level: 2, title: 'Slow chord squeezes', detail: 'Form each chord you know, strum it once, check every string rings, then let go completely. Five slow rounds.', href: '#/chords', cta: 'Open chord library' },
  { level: 3, title: 'Strumming hand only', detail: 'Rest your fretting hand across the strings to mute them and strum down-up eighth notes for a minute, loose wrist.', href: '#/tools/strum', cta: 'Open strumming trainer' },
  { level: 3, title: 'Two minutes for your ears', detail: 'Open ear training and answer ten "major or minor" questions. Ears warm up too.', href: '#/tools/ear', cta: 'Open ear training' },
  { level: 5, title: 'Barre squeezes', detail: 'Lay finger 1 flat across fret 5, pick the six strings one by one, release and shake out. Six gentle repeats, no pain.', href: null, cta: '' },
  { level: 6, title: 'Thumb and fingers', detail: 'Hold any chord and pick thumb, index, middle, ring (p-i-m-a) slowly and evenly for a minute.', href: null, cta: '' },
  { level: 7, title: 'Pentatonic up and down', detail: 'Play the A minor pentatonic box up and back down with strict down-up picking, as slowly as you need.', href: '#/tools/scales', cta: 'Open scale explorer' },
];

// The other skills that share the review slot with chord changes (four-day cycle, from Level 3).
const SKILLS = [
  null, // day 0 of the cycle: chord changes
  { id: 'ear', level: 3, title: 'Ear training: major or minor, and which chord', detail: 'A few minutes of listening. Hum what you hear before you answer. Later in the course, try "Find the key" as well.', href: '#/tools/ear', cta: 'Open ear training' },
  { id: 'strum', level: 3, title: 'Strumming trainer: lock in with the click', detail: 'Pick the pattern from your current lesson, start slow, and watch where your strums land against the beat.', href: '#/tools/strum', cta: 'Open strumming trainer' },
  { id: 'fretboard', level: 3, title: 'Note finder: learn the neck', detail: 'One 60-second round of finding notes. Start with strings 6 and 5: they give barre chords their names.', href: '#/tools/fretboard', cta: 'Open note finder' },
];

/** The skill that takes the review slot today, or null on a chord-change day (and always before Level 3). */
export function pickSkill(level, today = '') {
  if (!(level >= 3)) return null;
  const skill = SKILLS[dayNumber(today) % SKILLS.length];
  return skill && level >= skill.level ? skill : null;
}

/** A warm-up that suits the level; it changes from day to day. */
export function pickWarmup(level, today = '') {
  const eligible = WARMUPS.filter((w) => w.level <= level);
  // Favour the warm-ups closest to the learner's level: the latest four that apply.
  const pool = eligible.slice(-4);
  return pool[dayNumber(today) % pool.length];
}

/**
 * A song the learner can manage: its minimum level must be below the current level, or equal to it once at
 * least half of that level is done. Songs with the fewest stars come first; the pick rotates daily among the top three.
 */
export function pickSong(state, songs = [], progress, today = '') {
  const halfWay = progress.levelTotal > 0 && progress.levelDone * 2 >= progress.levelTotal;
  const eligible = songs.filter((s) => {
    const min = Number(s.level) || 0;
    return progress.courseComplete || min < progress.level || (min === progress.level && halfWay);
  });
  if (!eligible.length) return null;
  const record = (s) => state?.songs?.[s.id] ?? { stars: 0, plays: 0 };
  const ranked = eligible
    .map((song, order) => ({ song, order }))
    .sort((a, b) =>
      record(a.song).stars - record(b.song).stars
      || (Number(b.song.level) || 0) - (Number(a.song.level) || 0)
      || record(a.song).plays - record(b.song).plays
      || a.order - b.order);
  const pool = ranked.slice(0, Math.min(3, ranked.length));
  return pool[dayNumber(today) % pool.length].song;
}

const joinChords = (chords) => chords.map((c) => String(c).replace(/_.*$/, '')).join(' → ');

/** Build today's routine. See the top of this file for the result shape. */
export function buildPlan({ state, lessons = [], songs = [], minutes, today = '' } = {}) {
  const length = planLength(minutes ?? state?.settings?.dailyMinutes ?? 20);
  const split = { ...SPLITS[length] };
  const progress = courseProgress(state, lessons);
  const items = [];

  items.push({
    id: 'tune', kind: 'tune', title: 'Tune up',
    detail: 'A guitar that is in tune makes everything you play sound right. Check all six strings.',
    minutes: split.tune, href: '#/tuner', cta: 'Open tuner',
  });

  const warmup = pickWarmup(progress.level, today);
  items.push({ id: 'warmup', kind: 'warmup', title: `Warm-up: ${warmup.title}`, detail: warmup.detail, minutes: split.warmup, href: warmup.href, cta: warmup.cta });

  let spare = 0;

  // From Level 3 the review slot takes turns: chord changes one day, then the ear, the strumming hand and
  // the fretboard, so no skill a teacher would keep coming back to is left to chance.
  const skill = split.review > 0 ? pickSkill(progress.level, today) : null;
  if (skill) {
    items.push({ id: 'review', kind: 'review', title: skill.title, detail: skill.detail, minutes: split.review, href: skill.href, cta: skill.cta, skill: skill.id });
  } else if (split.review > 0) {
    const drill = pickReviewDrill(state, lessons);
    const revision = drill ? null : progress.courseComplete ? null : pickRevisionLesson(state, lessons, today);
    if (drill) {
      const detail = drill.lastDay
        ? drill.best >= drill.target
          ? `One-minute changes. Your best is ${drill.best} per minute, past the goal of ${drill.target}. Keep it smooth and see if you can top it.`
          : `One-minute changes. Your best is ${drill.best} per minute; the goal is ${drill.target}. Slow and clean beats fast and messy.`
        : `One-minute changes: switch between these chords as many times as you can in a minute. Aim for ${drill.target}.`;
      items.push({
        id: 'review', kind: 'review', title: `Chord changes: ${joinChords(drill.chords)}`, detail, minutes: split.review,
        href: `#/tools/changes/${drill.chords.map(encodeURIComponent).join('-')}`, cta: 'Start drill', chords: drill.chords,
      });
    } else if (revision) {
      items.push({
        id: 'review', kind: 'review', title: `Review: ${revision.title}`,
        detail: 'Replay one exercise from a lesson you have finished. Going back over things is how they become easy.',
        minutes: split.review, href: `#/lesson/${revision.id}`, cta: 'Open lesson', lessonId: revision.id,
      });
    } else {
      spare += split.review;
    }
  }

  const song = split.song > 0 ? pickSong(state, songs, progress, today) : null;
  if (split.song > 0 && !song) spare += split.song;

  if (progress.next) {
    const started = Number(state?.steps?.[progress.next.id]) > 0;
    items.push({
      id: 'lesson', kind: 'lesson', title: `${started ? 'Continue' : 'New lesson'}: ${progress.next.title}`,
      detail: progress.next.summary || '', minutes: split.lesson + spare,
      href: `#/lesson/${progress.next.id}`, cta: started ? 'Continue lesson' : 'Start lesson', lessonId: progress.next.id,
    });
  } else {
    const revisit = pickRevisionLesson(state, lessons, today);
    if (revisit) {
      items.push({
        id: 'lesson', kind: 'lesson', title: `Revisit: ${revisit.title}`,
        detail: 'You have finished the course. Pick one idea from this lesson and polish it.',
        minutes: split.lesson + spare, href: `#/lesson/${revisit.id}`, cta: 'Open lesson', lessonId: revisit.id,
      });
    }
  }

  if (song) {
    const stars = state?.songs?.[song.id]?.stars ?? 0;
    items.push({
      id: 'song', kind: 'song', title: `Song: ${song.title}`,
      detail: stars > 0 ? `You have ${stars} of 3 stars. Play it through and try for one more.` : 'Finish by playing real music. Use "Wait for me" mode if the tempo feels fast.',
      minutes: split.song, href: `#/song/${song.id}`, cta: 'Play song', songId: song.id,
    });
  }

  return { minutes: items.reduce((n, item) => n + item.minutes, 0), length, level: progress.level, courseComplete: progress.courseComplete, items };
}

/** Seconds practised on one day according to the practice log. */
export function secondsOn(state, day) {
  let total = 0;
  for (const entry of state?.practiceLog ?? []) if (entry.day === day) total += Number(entry.seconds) || 0;
  return total;
}

/** Today's practice against the daily goal. → { seconds, goalSeconds, fraction 0..1, done } */
export function practiceToday(state, today) {
  const seconds = secondsOn(state, today);
  const goalSeconds = Math.max(1, Number(state?.settings?.dailyMinutes) || 20) * 60;
  return { seconds, goalSeconds, fraction: Math.min(1, seconds / goalSeconds), done: seconds >= goalSeconds };
}

/** The last `days` days ending today, oldest first. → [{ day, seconds }] */
export function recentDays(state, today, days = 7) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = shiftDay(today, -i);
    out.push({ day, seconds: secondsOn(state, day) });
  }
  return out;
}

/** Total seconds in the practice log. */
export function totalPracticeSeconds(state) {
  return (state?.practiceLog ?? []).reduce((n, e) => n + (Number(e.seconds) || 0), 0);
}

/** "45 sec", "12 min", "1 h 05 min" — for showing practice time. */
export function formatDuration(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (s < 60) return `${s} sec`;
  const mins = Math.round(s / 60);
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, '0')} min`;
}
