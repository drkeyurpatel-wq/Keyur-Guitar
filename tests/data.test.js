// Validates ALL course content generically: every level, lesson, step, exercise chart, song and handbook
// entry. It passes with empty placeholder files and automatically covers content as it is written.
// When it fails, the message names the lesson / step / song and says exactly what to fix.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, allLessons, getLesson, nextLesson, isUnlocked } from '../js/data/curriculum.js';
import { SONGS, getSong } from '../js/data/songs.js';
import reference from '../js/data/reference.js';
import { expandChart, validateChart } from '../js/core/chart.js';
import { getChord, noteToPc, SCALES } from '../js/core/music.js';
import { KEY_NAMES, PROGRESSIONS } from '../js/tools/theory.js';
import store, { defaultState } from '../js/core/store.js';

const FIGURES = ['anatomy', 'posture', 'fretting-hand', 'strumming-hand', 'pick-grip', 'fretboard', 'tab-explained', 'chord-diagram-explained',
  'barre', 'palm-mute', 'fingerstyle-hand', 'capo', 'restring'];
const EAR_DRILL_MODES = ['higher-lower', 'major-minor', 'chord-id', 'interval', 'home', 'progression'];
const STEP_TYPES = ['text', 'figure', 'chord', 'strum', 'exercise', 'drill', 'quiz'];
const PLAYED_STEP_TYPES = ['chord', 'strum', 'exercise', 'drill'];
const SONG_ARTISTS = ['Traditional', 'Original'];
const SONG_STYLES = ['traditional', 'indian', 'bollywood-style', 'pop', 'rock', 'fingerstyle', 'blues'];
const ARRANGEMENTS = ['melody', 'chords', 'fingerstyle'];

const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const isTextList = (v) => Array.isArray(v) && v.length > 0 && v.every(isText);

/** Problems with author-written HTML: it must be self-contained and inert. */
function htmlProblems(html) {
  const out = [];
  if (!isText(html)) return ['html must be a non-empty string'];
  if (/<\s*(script|iframe|object|embed|link|style|img|video|audio|source|form|input|button|meta|base)\b/i.test(html)) {
    out.push('html may not contain script, style, media, form or embed tags');
  }
  if (/\son[a-z]+\s*=/i.test(html)) out.push('html may not contain inline event handlers (on…=)');
  if (/javascript:/i.test(html)) out.push('html may not contain javascript: URLs');
  if (/(src|href)\s*=\s*["']?\s*(https?:)?\/\//i.test(html)) out.push('html may not link to external resources');
  if (/\b(TODO|FIXME|TBD|lorem ipsum)\b/i.test(html)) out.push('html contains placeholder text');
  return out;
}

/** Problems with a playable chart, beyond what validateChart checks. */
function chartProblems(chart) {
  const out = validateChart(chart);
  if (out.length) return out;
  let expanded;
  try {
    expanded = expandChart(chart);
  } catch (err) {
    return [`expandChart threw: ${err.message}`];
  }
  if (!expanded.events.length) out.push('chart expands to no events');
  if (!(expanded.totalBeats > 0)) out.push('chart has no length');
  for (const e of expanded.events) {
    if (e.type === 'note' && (e.midi < 40 || e.midi > 88)) out.push(`note at beat ${e.t} is outside the guitar's range`);
    if (e.t + e.dur > expanded.totalBeats + 1e-6) out.push(`event at beat ${e.t} runs past the end of the chart`);
  }
  const seconds = (expanded.totalBeats * 60) / expanded.bpm;
  if (seconds > 600) out.push(`chart lasts ${Math.round(seconds)}s, which is longer than 10 minutes`);
  return out;
}

function stepProblems(step) {
  const out = [];
  if (!step || typeof step !== 'object') return ['step must be an object'];
  if (!STEP_TYPES.includes(step.type)) return [`unknown step type "${step.type}"`];
  switch (step.type) {
    case 'text':
      if (!isText(step.title)) out.push('text step needs a title');
      out.push(...htmlProblems(step.html));
      break;
    case 'figure':
      if (!FIGURES.includes(step.figure)) out.push(`figure "${step.figure}" is not one of ${FIGURES.join(', ')}`);
      if (!isText(step.caption)) out.push('figure step needs a caption');
      if (step.markers !== undefined) {
        if (!Array.isArray(step.markers)) out.push('markers must be an array');
        else {
          step.markers.forEach((m, i) => {
            if (!m || !Number.isInteger(m.string) || m.string < 1 || m.string > 6) out.push(`markers[${i}].string must be 1..6`);
            if (!m || !Number.isInteger(m.fret) || m.fret < 0 || m.fret > 24) out.push(`markers[${i}].fret must be 0..24`);
          });
        }
      }
      break;
    case 'chord':
      if (!getChord(step.chord)) out.push(`chord "${step.chord}" is not in the chord database`);
      if (!isTextList(step.tips)) out.push('chord step needs a non-empty tips array');
      if (!isTextList(step.commonMistakes)) out.push('chord step needs a non-empty commonMistakes array');
      break;
    case 'strum':
      if (!isText(step.pattern) || !/^[DUx-]+$/.test(step.pattern) || !/[DUx]/.test(step.pattern)) out.push(`strum pattern "${step.pattern}" must use only D, U, x and - and contain a strum`);
      if (!Number.isInteger(step.beatsPerBar) || step.beatsPerBar < 1 || step.beatsPerBar > 12) out.push('strum step needs beatsPerBar (1..12)');
      if (!Number.isFinite(step.bpm) || step.bpm < 30 || step.bpm > 240) out.push('strum step needs a bpm between 30 and 240');
      if (!isTextList(step.tips)) out.push('strum step needs a non-empty tips array');
      break;
    case 'exercise':
      if (!isText(step.title)) out.push('exercise needs a title');
      if (!isText(step.instructions)) out.push('exercise needs instructions');
      if (!Number.isFinite(step.passAccuracy) || step.passAccuracy < 0.6 || step.passAccuracy > 0.85) out.push('exercise passAccuracy must be between 0.6 and 0.85');
      if (step.startMode !== undefined && !['wait', 'tempo'].includes(step.startMode)) out.push(`exercise startMode must be 'wait' or 'tempo'`);
      out.push(...chartProblems(step.chart).map((p) => `chart: ${p}`));
      break;
    case 'drill':
      if (step.drill === 'chord-change') {
        if (!Array.isArray(step.chords) || step.chords.length < 2) out.push('chord-change drill needs at least two chords');
        else for (const c of step.chords) if (!getChord(c)) out.push(`drill chord "${c}" is not in the chord database`);
        if (!Number.isFinite(step.seconds) || step.seconds < 10 || step.seconds > 300) out.push('chord-change drill needs seconds (10..300)');
        if (!Number.isFinite(step.target) || step.target < 1) out.push('chord-change drill needs a target >= 1');
      } else if (step.drill === 'tuner') {
        // no parameters
      } else if (step.drill === 'scale') {
        if (noteToPc(step.root) < 0) out.push(`scale drill root "${step.root}" is not a note name`);
        if (!SCALES[step.scale]) out.push(`scale drill scale "${step.scale}" is not one of ${Object.keys(SCALES).join(', ')}`);
        if (!Number.isFinite(step.bpm) || step.bpm < 30 || step.bpm > 240) out.push('scale drill needs a bpm between 30 and 240');
      } else if (step.drill === 'ear') {
        if (!EAR_DRILL_MODES.includes(step.mode)) out.push(`ear drill mode "${step.mode}" is not one of ${EAR_DRILL_MODES.join(', ')}`);
        if (!Number.isInteger(step.questions) || step.questions < 3 || step.questions > 20) out.push('ear drill needs questions (3..20)');
        if (!Number.isInteger(step.pass) || step.pass < 1 || step.pass > step.questions) out.push('ear drill needs a pass mark between 1 and the number of questions');
        if (step.chords !== undefined) {
          if (!Array.isArray(step.chords) || step.chords.length < 2) out.push('ear drill chords must list at least two chords');
          else for (const c of step.chords) if (!getChord(c)) out.push(`ear drill chord "${c}" is not a chord`);
        }
        if (!isText(step.title)) out.push('ear drill needs a title');
      } else if (step.drill === 'backing') {
        if (!KEY_NAMES.includes(step.key)) out.push(`backing drill key "${step.key}" is not one of ${KEY_NAMES.join(', ')}`);
        if (!PROGRESSIONS.some((p) => p.id === step.progression)) out.push(`backing drill progression "${step.progression}" is not a progression of the backing band`);
        if (!Number.isFinite(step.bpm) || step.bpm < 50 || step.bpm > 160) out.push('backing drill needs a bpm between 50 and 160');
        if (!isText(step.title)) out.push('backing drill needs a title');
      } else if (step.drill === 'record') {
        if (!isText(step.title)) out.push('record drill needs a title');
        if (!isTextList(step.listenFor)) out.push('record drill needs a listenFor list (what to listen for)');
        if (step.chart !== undefined) out.push(...chartProblems(step.chart).map((p) => `reference chart: ${p}`));
        if (step.seconds !== undefined && (!Number.isFinite(step.seconds) || step.seconds < 3 || step.seconds > 20)) out.push('record drill seconds must be 3..20');
      } else {
        out.push(`unknown drill "${step.drill}"`);
      }
      break;
    case 'quiz':
      if (!Array.isArray(step.questions) || step.questions.length === 0) {
        out.push('quiz needs at least one question');
        break;
      }
      step.questions.forEach((q, i) => {
        const at = `questions[${i}]`;
        if (!q || !isText(q.q)) out.push(`${at} needs question text (q)`);
        if (!q || !Array.isArray(q.options) || q.options.length < 2 || !q.options.every(isText)) {
          out.push(`${at} needs at least two text options`);
        } else {
          if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) out.push(`${at}.answer must be an index into options`);
          if (new Set(q.options).size !== q.options.length) out.push(`${at} has duplicate options`);
        }
        if (!q || !isText(q.explain)) out.push(`${at} needs an explanation (explain)`);
      });
      break;
    default:
      break;
  }
  return out;
}

function lessonProblems(lesson, levelNumber) {
  const out = [];
  if (!lesson || typeof lesson !== 'object') return ['lesson must be an object'];
  const id = String(lesson.id);
  const m = /^l(\d)-(\d\d)$/.exec(id);
  if (!m) out.push(`lesson id "${id}" must look like l<level>-<nn>, e.g. l2-03`);
  else if (Number(m[1]) !== levelNumber) out.push(`lesson ${id} is in level ${levelNumber} but its id says level ${m[1]}`);
  if (!isText(lesson.title)) out.push(`${id}: needs a title`);
  if (!isText(lesson.summary)) out.push(`${id}: needs a summary`);
  if (!Number.isFinite(lesson.minutes) || lesson.minutes < 3 || lesson.minutes > 45) out.push(`${id}: minutes must be between 3 and 45`);
  if (!isTextList(lesson.goals)) out.push(`${id}: needs a non-empty goals array`);
  if (!Array.isArray(lesson.steps) || lesson.steps.length === 0) {
    out.push(`${id}: needs at least one step`);
    return out;
  }
  lesson.steps.forEach((step, i) => {
    for (const p of stepProblems(step)) out.push(`${id} step ${i + 1} (${step?.type}): ${p}`);
  });
  if (!lesson.steps.some((s) => PLAYED_STEP_TYPES.includes(s?.type))) {
    out.push(`${id}: every lesson must include something to play and hear (a chord, strum, exercise or drill step)`);
  }
  return out;
}

function levelProblems(level, index) {
  const out = [];
  if (!level || typeof level !== 'object') return [`level ${index} must be an object`];
  if (level.level !== index) out.push(`LEVELS[${index}].level is ${level.level}, expected ${index}`);
  if (!isText(level.title)) out.push(`level ${index}: needs a title`);
  if (!isText(level.description)) out.push(`level ${index}: needs a description`);
  if (!Array.isArray(level.lessons)) return [...out, `level ${index}: lessons must be an array`];
  for (const lesson of level.lessons) out.push(...lessonProblems(lesson, index));
  return out;
}

function songProblems(song) {
  const out = [];
  if (!song || typeof song !== 'object') return ['song must be an object'];
  const id = String(song.id);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) out.push(`song id "${id}" must be lowercase letters, digits and dashes (it is used in the URL)`);
  out.push(...chartProblems(song).map((p) => `${id}: ${p}`));
  if (!SONG_ARTISTS.includes(song.artist)) out.push(`${id}: artist must be 'Traditional' or 'Original' (no copyrighted songs)`);
  if (!SONG_STYLES.includes(song.style)) out.push(`${id}: style "${song.style}" is not one of ${SONG_STYLES.join(', ')}`);
  if (!Number.isInteger(song.difficulty) || song.difficulty < 1 || song.difficulty > 5) out.push(`${id}: difficulty must be 1..5`);
  if (!Number.isInteger(song.level) || song.level < 0 || song.level > 8) out.push(`${id}: level must be 0..8`);
  if (!isText(song.about)) out.push(`${id}: needs an about text`);
  if (!isTextList(song.tips)) out.push(`${id}: needs a non-empty tips array`);
  if (!ARRANGEMENTS.includes(song.arrangement)) out.push(`${id}: arrangement must be one of ${ARRANGEMENTS.join(', ')}`);
  if (song.arrangement === 'melody' && song.kind === 'chords') out.push(`${id}: a melody arrangement cannot be a chords chart`);
  if (song.arrangement === 'chords' && song.kind === 'notes') out.push(`${id}: a chords arrangement cannot be a notes chart`);
  if (/^custom-/.test(id)) out.push(`${id}: the "custom-" prefix is reserved for the learner's own songs`);
  return out;
}

function referenceProblems(entry) {
  const out = [];
  if (!entry || typeof entry !== 'object') return ['handbook entry must be an object'];
  const id = String(entry.id);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) out.push(`handbook id "${id}" must be lowercase letters, digits and dashes`);
  if (!isText(entry.title)) out.push(`${id}: needs a title`);
  if (!isText(entry.category)) out.push(`${id}: needs a category`);
  out.push(...htmlProblems(entry.html).map((p) => `${id}: ${p}`));
  if (entry.figure !== undefined && !FIGURES.includes(entry.figure)) out.push(`${id}: figure "${entry.figure}" is not a known illustration`);
  if (entry.keywords !== undefined && !isText(entry.keywords)) out.push(`${id}: keywords must be text`);
  return out;
}

function duplicates(ids) {
  const seen = new Set();
  const dupes = new Set();
  for (const id of ids) (seen.has(id) ? dupes : seen).add(id);
  return [...dupes];
}

const exerciseCharts = () => allLessons().flatMap((l) => (l.steps || []).filter((s) => s?.type === 'exercise' && s.chart).map((s) => s.chart));

// ---------------------------------------------------------------------------------------------
// The real content
// ---------------------------------------------------------------------------------------------

test('curriculum: nine levels, in order, all valid', () => {
  assert.equal(LEVELS.length, 9);
  const problems = LEVELS.flatMap((level, i) => levelProblems(level, i));
  assert.deepEqual(problems, []);
});

test('curriculum: lesson ids are unique and numbered in order within each level', () => {
  assert.deepEqual(duplicates(allLessons().map((l) => l.id)), []);
  for (const level of LEVELS) {
    const ids = level.lessons.map((l) => l.id);
    assert.deepEqual(ids, [...ids].sort(), `level ${level.level} lessons are out of order`);
  }
});

test('curriculum: lookup and linear unlocking', () => {
  const lessons = allLessons();
  assert.equal(lessons.length, LEVELS.reduce((n, l) => n + l.lessons.length, 0));
  assert.equal(getLesson('no-such-lesson'), undefined);
  assert.equal(nextLesson('no-such-lesson'), null);
  assert.equal(isUnlocked('no-such-lesson', defaultState()), false);

  const state = defaultState();
  lessons.forEach((lesson, i) => {
    assert.equal(getLesson(lesson.id), lesson);
    assert.equal(nextLesson(lesson.id), lessons[i + 1] ?? null);
    assert.equal(isUnlocked(lesson.id, state), true, `${lesson.id} should be unlocked once the previous lesson is done`);
    if (lessons[i + 1]) assert.equal(isUnlocked(lessons[i + 1].id, state), false, `${lessons[i + 1].id} should be locked until ${lesson.id} is done`);
    state.lessons[lesson.id] = { done: true, best: 1, completedAt: '2026-01-01T00:00:00.000Z' };
  });

  const fresh = defaultState();
  if (lessons.length) assert.equal(isUnlocked(lessons[0].id, undefined), true, 'the first lesson is always open');
  fresh.settings.unlockAll = true;
  for (const lesson of lessons) assert.equal(isUnlocked(lesson.id, fresh), true);
});

test('songs: every song is valid', () => {
  assert.ok(Array.isArray(SONGS));
  assert.deepEqual(SONGS.flatMap(songProblems), []);
});

test('chart ids are unique across songs and lesson exercises', () => {
  const ids = [...SONGS.map((s) => s.id), ...exerciseCharts().map((c) => c.id)];
  assert.deepEqual(duplicates(ids), [], 'progress is stored per chart id, so ids must be unique everywhere');
});

test('songs: getSong resolves built-in and custom songs', () => {
  for (const song of SONGS) assert.equal(getSong(song.id), song);
  assert.equal(getSong('no-such-song'), undefined);
  const id = store.saveCustomSong({ title: 'My own tune', kind: 'chords', bars: ['Em', 'Am'] });
  try {
    assert.equal(getSong(id).title, 'My own tune');
  } finally {
    store.deleteCustomSong(id);
  }
  assert.equal(getSong(id), undefined);
});

test('handbook: every entry is valid and ids are unique', () => {
  assert.ok(Array.isArray(reference));
  assert.deepEqual(reference.flatMap(referenceProblems), []);
  assert.deepEqual(duplicates(reference.map((r) => r.id)), []);
});

test('every chord named anywhere in the content exists', () => {
  const names = new Set();
  for (const chart of [...SONGS, ...exerciseCharts()]) {
    if (validateChart(chart).length === 0) for (const name of expandChart(chart).chordsUsed) names.add(name);
  }
  for (const lesson of allLessons()) {
    for (const step of lesson.steps || []) {
      if (step?.type === 'chord') names.add(step.chord);
      if (step?.type === 'drill' && Array.isArray(step.chords)) step.chords.forEach((c) => names.add(c));
    }
  }
  assert.deepEqual([...names].filter((n) => !getChord(n)), []);
});

// ---------------------------------------------------------------------------------------------
// The validators themselves (so the checks above are meaningful even while the content is empty)
// ---------------------------------------------------------------------------------------------

const goodChart = { id: 'ex-good', title: 'Good', bpm: 70, kind: 'chords', bars: ['Em', 'Am'], pattern: 'D-D-' };
const goodLesson = () => ({
  id: 'l1-01',
  title: 'First chords',
  summary: 'Two chords.',
  minutes: 10,
  goals: ['Play Em'],
  steps: [
    { type: 'text', title: 'Hello', html: '<p>Press <strong>firmly</strong>.</p><ul><li>One</li></ul>' },
    { type: 'figure', figure: 'fretboard', caption: 'The fretboard', markers: [{ string: 6, fret: 3, label: 'G' }] },
    { type: 'chord', chord: 'Em', tips: ['Arch your fingers'], commonMistakes: ['Muting the G string'] },
    { type: 'strum', pattern: 'D-DU-UDU', beatsPerBar: 4, bpm: 70, tips: ['Keep the hand moving'] },
    { type: 'exercise', title: 'Change', instructions: 'Play along.', chart: goodChart, passAccuracy: 0.7, startMode: 'wait' },
    { type: 'drill', drill: 'chord-change', chords: ['Em', 'Am'], seconds: 60, target: 20 },
    { type: 'drill', drill: 'tuner' },
    { type: 'drill', drill: 'scale', root: 'A', scale: 'minorPentatonic', bpm: 60 },
    { type: 'quiz', questions: [{ q: 'Which string is thickest?', options: ['6', '1'], answer: 0, explain: 'String 6 is the low E.' }] },
  ],
});
const goodSong = () => ({
  id: 'trad-good-song', title: 'Good Song', bpm: 90, kind: 'notes', notes: [[1, 0, 1], [1, 3, 1], ['r', 2]],
  artist: 'Traditional', style: 'traditional', difficulty: 1, level: 1, about: 'A tune.', tips: ['Slowly.'], arrangement: 'melody',
});

test('validators accept well-formed content', () => {
  assert.deepEqual(lessonProblems(goodLesson(), 1), []);
  assert.deepEqual(levelProblems({ level: 1, title: 'T', description: 'D', lessons: [goodLesson()] }, 1), []);
  assert.deepEqual(songProblems(goodSong()), []);
  assert.deepEqual(referenceProblems({ id: 'changing-strings', title: 'Changing strings', category: 'Care', html: '<p>Loosen the old string.</p>' }), []);
});

test('validators catch broken lessons', () => {
  const broken = (mutate, pattern) => {
    const lesson = goodLesson();
    mutate(lesson);
    const problems = lessonProblems(lesson, 1);
    assert.ok(problems.some((p) => pattern.test(p)), `${JSON.stringify(problems)} should match ${pattern}`);
  };
  broken((l) => { l.id = 'lesson1'; }, /must look like/);
  broken((l) => { l.id = 'l2-01'; }, /level 1 but its id says level 2/);
  broken((l) => { l.title = ''; }, /title/);
  broken((l) => { l.minutes = 90; }, /minutes/);
  broken((l) => { l.goals = []; }, /goals/);
  broken((l) => { l.steps = []; }, /at least one step/);
  broken((l) => { l.steps = [l.steps[0], l.steps[8]]; }, /something to play and hear/);
  broken((l) => { l.steps[0] = { type: 'video' }; }, /unknown step type/);
  broken((l) => { l.steps[0].html = '<script>alert(1)</script>'; }, /script/);
  broken((l) => { l.steps[0].html = '<p onclick="x()">hi</p>'; }, /event handlers/);
  broken((l) => { l.steps[0].html = '<a href="https://example.com">x</a>'; }, /external/);
  broken((l) => { l.steps[0].html = '<p>TODO write this</p>'; }, /placeholder/);
  broken((l) => { l.steps[1].figure = 'selfie'; }, /figure "selfie"/);
  broken((l) => { l.steps[1].markers = [{ string: 7, fret: 0 }]; }, /markers\[0\]\.string/);
  broken((l) => { l.steps[2].chord = 'Hm'; }, /"Hm" is not in the chord database/);
  broken((l) => { l.steps[2].tips = []; }, /tips/);
  broken((l) => { l.steps[2].commonMistakes = undefined; }, /commonMistakes/);
  broken((l) => { l.steps[3].pattern = 'DUDQ'; }, /strum pattern/);
  broken((l) => { l.steps[3].bpm = 500; }, /bpm/);
  broken((l) => { l.steps[4].passAccuracy = 0.99; }, /passAccuracy/);
  broken((l) => { l.steps[4].startMode = 'listen'; }, /startMode/);
  broken((l) => { l.steps[4].chart = { ...goodChart, bars: ['Xm'] }; }, /chart: .*"Xm"/);
  broken((l) => { l.steps[4].chart = { ...goodChart, id: '' }; }, /chart: id/);
  broken((l) => { l.steps[5].chords = ['Em']; }, /at least two chords/);
  broken((l) => { l.steps[5].chords = ['Em', 'Q']; }, /drill chord "Q"/);
  broken((l) => { l.steps[5].target = 0; }, /target/);
  broken((l) => { l.steps[6].drill = 'juggling'; }, /unknown drill/);
  broken((l) => { l.steps[7].scale = 'phrygian'; }, /scale drill scale/);
  broken((l) => { l.steps[7].root = 'H'; }, /root/);
  broken((l) => { l.steps[8].questions[0].answer = 2; }, /answer must be an index/);
  broken((l) => { l.steps[8].questions[0].options = ['only one']; }, /at least two/);
  broken((l) => { l.steps[8].questions[0].options = ['same', 'same']; }, /duplicate options/);
  broken((l) => { l.steps[8].questions[0].explain = ''; }, /explain/);
  broken((l) => { l.steps[8].questions = []; }, /at least one question/);
});

test('validators catch broken songs, levels and handbook entries', () => {
  const brokenSong = (mutate, pattern) => {
    const song = goodSong();
    mutate(song);
    const problems = songProblems(song);
    assert.ok(problems.some((p) => pattern.test(p)), `${JSON.stringify(problems)} should match ${pattern}`);
  };
  brokenSong((s) => { s.id = 'Bad Id'; }, /lowercase/);
  brokenSong((s) => { s.id = 'custom-1'; }, /reserved/);
  brokenSong((s) => { s.artist = 'Some Famous Band'; }, /artist/);
  brokenSong((s) => { s.style = 'jazz-fusion'; }, /style/);
  brokenSong((s) => { s.difficulty = 6; }, /difficulty/);
  brokenSong((s) => { s.level = 9; }, /level/);
  brokenSong((s) => { s.about = ''; }, /about/);
  brokenSong((s) => { s.tips = []; }, /tips/);
  brokenSong((s) => { s.arrangement = 'orchestral'; }, /arrangement/);
  brokenSong((s) => { s.arrangement = 'chords'; }, /cannot be a notes chart/);
  brokenSong((s) => { s.notes = [[1, 30, 1]]; }, /fret/);
  brokenSong((s) => { s.notes = [[1, 24, 1]]; s.capo = 5; }, /outside the guitar's range/);
  brokenSong((s) => { s.bpm = 30; s.repeat = 64; s.notes = Array(40).fill([1, 0, 4]); }, /longer than 10 minutes/);

  assert.ok(levelProblems({ level: 3, title: 'T', description: 'D', lessons: [] }, 2).some((p) => /expected 2/.test(p)));
  assert.ok(levelProblems({ level: 2, title: 'T', description: 'D' }, 2).some((p) => /lessons must be an array/.test(p)));
  assert.ok(levelProblems({ level: 2, title: '', description: 'D', lessons: [] }, 2).some((p) => /title/.test(p)));
  assert.ok(referenceProblems({ id: 'Bad Id', title: 'x', category: 'y', html: '<p>x</p>' }).some((p) => /lowercase/.test(p)));
  assert.ok(referenceProblems({ id: 'ok', title: 'x', category: '', html: '<p>x</p>' }).some((p) => /category/.test(p)));
  assert.ok(referenceProblems({ id: 'ok', title: 'x', category: 'y', html: '<img src="x.png">' }).some((p) => /media/.test(p)));
  assert.deepEqual(duplicates(['a', 'b', 'a', 'c', 'b']), ['a', 'b']);
});
