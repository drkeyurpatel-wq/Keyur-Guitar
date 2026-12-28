// tools/theory.js — pure logic behind the practice tools (no DOM, no audio), unit-tested in tests/tools.test.js.
//
// Tuner maths, capo / transpose calculator, chord progressions for the backing tracks, ear-training and
// fretboard questions, scale boxes, strum-timing judgement, chord-change counting, fingering tips and
// validation of imported song charts.

import {
  CHORDS, NOTE_NAMES, STANDARD_TUNING, STRING_NAMES, SCALES,
  chordNotes, chordsInKey, fretToMidi, freqToMidi, getChord, midiToName, noteToPc, parseChordName, pcOf,
  scaleFretboard, theoreticalPitchClasses, transposeChordName, transposeChords, keyNoteNames, normalizeChordName,
} from '../core/music.js';
import { validateChart } from '../core/chart.js';

// ---------------------------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------------------------

/** Deterministic random number generator (0 ≤ x < 1) for tests; the tools pass Math.random. */
export function seededRng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rng, list) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

export function shuffle(list, rng = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function median(values) {
  if (!values || values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Keys offered in pickers, spelled the way guitar music usually spells them. */
export const KEY_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** 'C', 'F# / Gb' … for a pitch class. */
export function pcLabel(pc, both = false) {
  const p = ((pc % 12) + 12) % 12;
  const sharp = NOTE_NAMES[p];
  if (!both || !sharp.includes('#')) return sharp;
  return `${sharp} / ${NOTE_NAMES[(p + 1) % 12]}b`;
}

/** "the low E string (string 6)" style names. */
export function stringLabel(string) {
  const names = { 6: 'low E', 5: 'A', 4: 'D', 3: 'G', 2: 'B', 1: 'high e' };
  return `${names[string] || '?'} string`;
}

// ---------------------------------------------------------------------------------------------
// Tuner
// ---------------------------------------------------------------------------------------------

export const IN_TUNE_CENTS = 5;

/** The open string closest in pitch to a (fractional) MIDI note. */
export function nearestString(midi) {
  let best = null;
  STANDARD_TUNING.forEach((open, idx) => {
    const d = midi - open;
    if (!best || Math.abs(d) < Math.abs(best.semitones)) best = { string: 6 - idx, midi: open, semitones: d };
  });
  return best;
}

/**
 * Turn a detected frequency into what the tuner shows.
 * targetString: 1..6 to tune that string, or null to detect the string automatically.
 * → { string, targetMidi, targetName, heardName, cents (unclamped), semitones, status, far, title, detail }
 *   status: 'in-tune' | 'low' | 'high'. `far` is true when the pitch is more than a semitone from the target.
 */
export function tunerReading(freq, a4 = 440, targetString = null) {
  if (!(freq > 0)) return null;
  const midi = freqToMidi(freq, a4);
  const target = targetString >= 1 && targetString <= 6
    ? { string: targetString, midi: STANDARD_TUNING[6 - targetString] }
    : nearestString(midi);
  const semitones = midi - target.midi;
  const cents = semitones * 100;
  const abs = Math.abs(cents);
  const status = abs <= IN_TUNE_CENTS ? 'in-tune' : cents < 0 ? 'low' : 'high';
  const far = abs > 100;
  let title;
  let detail;
  if (status === 'in-tune') {
    title = 'In tune';
    detail = 'Leave this string alone and move to the next one.';
  } else if (status === 'low') {
    title = 'Too low — tune up';
    detail = far
      ? `About ${Math.round(abs / 100)} semitone${Math.round(abs / 100) === 1 ? '' : 's'} flat. Tighten slowly, and check you are turning the peg for this string.`
      : abs <= 15 ? 'Nearly there: tighten the string a tiny amount.' : 'Tighten the string a little and pluck again.';
  } else {
    title = 'Too high — tune down';
    detail = far
      ? `About ${Math.round(abs / 100)} semitone${Math.round(abs / 100) === 1 ? '' : 's'} sharp. Loosen the string until it is below the note, then come back up.`
      : 'Loosen until the note is just below, then tighten back up to it. Strings hold their pitch better when tuned upwards.';
  }
  return {
    string: target.string,
    targetMidi: target.midi,
    targetName: midiToName(target.midi),
    heardName: midiToName(midi),
    cents,
    semitones,
    status,
    far,
    title,
    detail,
  };
}

/** "12 cents flat" / "3 cents sharp" / "spot on". */
export function centsText(cents) {
  const c = Math.round(cents);
  if (c === 0) return 'spot on';
  const n = Math.abs(c);
  return `${n} cent${n === 1 ? '' : 's'} ${c < 0 ? 'flat' : 'sharp'}`;
}

// ---------------------------------------------------------------------------------------------
// Chord lists, capo and transposing
// ---------------------------------------------------------------------------------------------

/** Split typed chords ("G, D  Em C | Am") into names. → { chords: string[], unknown: string[] } */
export function parseChordList(text) {
  const chords = [];
  const unknown = [];
  for (const raw of String(text || '').split(/[\s,|;]+/)) {
    const token = raw.trim();
    if (!token) continue;
    const fixed = token.charAt(0).toUpperCase() + token.slice(1);
    const parsed = parseChordName(fixed);
    if (parsed && !parsed.variant) chords.push(fixed);
    else unknown.push(token);
  }
  return { chords, unknown };
}

export function transposeAll(chords, semitones) {
  return transposeChords(chords, semitones);
}

/** Shapes played with a capo on fret `capo` sound as these chords. */
export function shapesToSounding(shapes, capo) {
  return transposeAll(shapes, capo);
}

/** To sound these chords with a capo on fret `capo`, play these shapes. */
export function soundingToShapes(chords, capo) {
  return transposeAll(chords, -capo);
}

/** How hard a chord shape is, 1 (easy) … 5 (hard); 7 when the shape is not in the library at all. */
export function chordDifficulty(name) {
  const shape = getChord(name);
  return shape ? shape.difficulty : 7;
}

/**
 * Every capo position 0..maxCapo for a set of sounding chords, easiest first.
 * → [{ capo, shapes, total, hardest, barres, missing, verdict }]
 */
export function capoOptions(chords, maxCapo = 7) {
  const unique = [...new Set(chords)];
  if (unique.length === 0) return [];
  const options = [];
  for (let capo = 0; capo <= maxCapo; capo++) {
    const shapes = soundingToShapes(unique, capo);
    const diffs = shapes.map(chordDifficulty);
    const missing = shapes.filter((s) => !getChord(s));
    const barres = shapes.filter((s) => {
      const shape = getChord(s);
      return shape && (shape.category === 'barre' || Boolean(shape.barre && shape.difficulty >= 4));
    });
    const total = diffs.reduce((a, b) => a + b, 0);
    const hardest = Math.max(...diffs);
    let verdict = 'Mostly easy open shapes';
    if (missing.length) verdict = 'Uses shapes that are not in the chord library';
    else if (barres.length === 0 && hardest <= 2) verdict = 'All easy open shapes';
    else if (barres.length === 1) verdict = 'One barre chord';
    else if (barres.length > 1) verdict = `${barres.length} barre chords`;
    options.push({ capo, shapes, total, hardest, barres, missing, verdict, score: total + missing.length * 6 + capo * 0.15 });
  }
  return options.sort((a, b) => a.score - b.score || a.capo - b.capo);
}

// ---------------------------------------------------------------------------------------------
// Progressions for the backing-track jammer
// ---------------------------------------------------------------------------------------------

// degrees are 0-based scale steps; { d, q } forces a quality suffix (e.g. dominant sevenths in the blues).
export const PROGRESSIONS = [
  { id: 'pop', mode: 'major', name: 'I – V – vi – IV', hint: 'The four-chord pop progression', degrees: [0, 4, 5, 3] },
  { id: 'three', mode: 'major', name: 'I – IV – V – I', hint: 'Three-chord folk, country and rock', degrees: [0, 3, 4, 0] },
  { id: 'fifties', mode: 'major', name: 'I – vi – IV – V', hint: 'Doo-wop / old-school ballad', degrees: [0, 5, 3, 4] },
  { id: 'ballad', mode: 'major', name: 'vi – IV – I – V', hint: 'Emotional film-ballad feel', degrees: [5, 3, 0, 4] },
  { id: 'gentle', mode: 'major', name: 'I – IV – vi – V', hint: 'Bright and open', degrees: [0, 3, 5, 4] },
  { id: 'jazzy', mode: 'major', name: 'ii – V – I – I', hint: 'Smooth turnaround', degrees: [1, 4, 0, 0] },
  {
    id: 'blues', mode: 'major', name: '12-bar blues', hint: 'Dominant sevenths, twelve bars',
    degrees: [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 4].map((d) => ({ d, q: '7' })),
  },
  { id: 'minor-pop', mode: 'minor', name: 'i – VI – III – VII', hint: 'Dramatic minor pop and rock', degrees: [0, 5, 2, 6] },
  { id: 'minor-sad', mode: 'minor', name: 'i – iv – v – i', hint: 'Plain, sad minor', degrees: [0, 3, 4, 0] },
  { id: 'andalusian', mode: 'minor', name: 'i – VII – VI – VII', hint: 'Driving minor rock', degrees: [0, 6, 5, 6] },
  { id: 'minor-ballad', mode: 'minor', name: 'i – VI – iv – VII', hint: 'Slow minor ballad', degrees: [0, 5, 3, 6] },
];

/** Chord names, one per bar, for a progression in a key. Unknown ids return []. */
export function buildProgression(key, progressionId) {
  const prog = PROGRESSIONS.find((p) => p.id === progressionId);
  if (!prog) return [];
  const family = chordsInKey(key, prog.mode);
  if (family.length !== 7) return [];
  return prog.degrees.map((deg) => {
    if (typeof deg === 'number') return family[deg].name;
    const parsed = parseChordName(family[deg.d].name);
    return parsed.root + deg.q;
  });
}

/**
 * MIDI notes (low → high) to sound any chord name: the library shape when there is one, otherwise a
 * simple guitar-range voicing built from the chord's notes. [] when the name is not a chord.
 */
export function voicingFor(name, capo = 0) {
  const notes = chordNotes(name, capo);
  if (notes.length) return notes.map((n) => n.midi);
  const parsed = parseChordName(name);
  if (!parsed) return [];
  const pcs = theoreticalPitchClasses(name);
  const rootPc = noteToPc(parsed.root);
  let bass = 40 + ((rootPc - 4 + 12) % 12); // root between E2 and D#3
  bass += capo;
  const intervals = pcs.map((pc) => (pc - rootPc + 12) % 12).filter((i) => i > 0).sort((a, b) => a - b);
  const fifth = intervals.includes(7) ? 7 : intervals[intervals.length - 1] ?? 7;
  const out = [bass, bass + fifth, bass + 12];
  for (const i of intervals) out.push(bass + 12 + i);
  return [...new Set(out)].sort((a, b) => a - b).filter((m) => m <= 76);
}

/**
 * The scale to solo with over a progression: minor pentatonic for minor keys, major pentatonic for major
 * keys, and the blues scale (the minor pentatonic box plus one note) for the 12-bar blues, whose seventh
 * chords clash with the major pentatonic.
 * → { rootPc, scale, also: a second scale worth trying, or null }
 */
export function jamScale(key, mode, progressionId = '') {
  const rootPc = noteToPc(key);
  if (progressionId === 'blues') return { rootPc, scale: 'blues', also: 'majorPentatonic' };
  return { rootPc, scale: mode === 'minor' ? 'minorPentatonic' : 'majorPentatonic', also: null };
}

/** "A minor", "Db major (written C# in the list)": the name of the key a progression is played in. */
export function keyLabel(key, mode) {
  const tonic = keyNoteNames(key, mode)[0] || key;
  return `${tonic} ${mode === 'minor' ? 'minor' : 'major'}`;
}

// ---------------------------------------------------------------------------------------------
// Scales
// ---------------------------------------------------------------------------------------------

export const SCALE_INFO = {
  minorPentatonic: {
    label: 'Minor pentatonic', formula: '1 – b3 – 4 – 5 – b7',
    use: 'The first lead scale for almost everybody. Five notes, no wrong ones: rock, blues and pop solos live here.',
  },
  majorPentatonic: {
    label: 'Major pentatonic', formula: '1 – 2 – 3 – 5 – 6',
    use: 'Bright and sweet. Country, folk and a great many film melodies are built from these five notes.',
  },
  major: {
    label: 'Major scale', formula: '1 – 2 – 3 – 4 – 5 – 6 – 7',
    use: 'Do-re-mi (Sa-Re-Ga-Ma). The scale that chords, keys and most melodies are measured against.',
  },
  naturalMinor: {
    label: 'Natural minor', formula: '1 – 2 – b3 – 4 – 5 – b6 – b7',
    use: 'The sad or serious sibling of the major scale; the full version of the minor pentatonic.',
  },
  blues: {
    label: 'Blues scale', formula: '1 – b3 – 4 – b5 – 5 – b7',
    use: 'Minor pentatonic plus one spicy "blue note". Pass through that extra note, do not rest on it.',
  },
};

const MINOR_FAMILY = new Set(['minorPentatonic', 'blues']);

/**
 * One comfortable four-or-five-fret position ("box") of a scale with its root on the low E string.
 * → { fromFret, toFret, rootFret, positions:[{string,fret,midi,degree,isRoot}] (low → high pitch),
 *     sequence: positions up to the top note and back down to the root }
 */
export function scaleBox(rootPc, scaleName) {
  if (!SCALES[scaleName]) return { fromFret: 0, toFret: 3, rootFret: 0, positions: [], sequence: [] };
  const root = ((rootPc % 12) + 12) % 12;
  const rootFret = (root - 4 + 12) % 12; // fret of the root on string 6
  let fromFret;
  let toFret;
  if (MINOR_FAMILY.has(scaleName)) {
    fromFret = rootFret;
    toFret = rootFret + 3;
  } else if (scaleName === 'naturalMinor') {
    fromFret = Math.max(0, rootFret - 1);
    toFret = rootFret + 3;
  } else {
    fromFret = Math.max(0, rootFret - 1);
    toFret = rootFret === 0 ? 4 : rootFret + 2;
  }
  const lowestRoot = fretToMidi(6, rootFret);
  const byMidi = new Map();
  for (const pos of scaleFretboard(root, scaleName, { fromFret, toFret })) {
    if (pos.midi < lowestRoot) continue;
    const prev = byMidi.get(pos.midi);
    if (!prev || pos.fret < prev.fret) byMidi.set(pos.midi, pos); // the same note twice: keep the lower fret
  }
  const positions = [...byMidi.values()].sort((a, b) => a.midi - b.midi);
  const sequence = [...positions, ...positions.slice(0, -1).reverse()];
  return { fromFret, toFret, rootFret, positions, sequence };
}

// ---------------------------------------------------------------------------------------------
// Ear training
// ---------------------------------------------------------------------------------------------

export const INTERVALS = [
  { semitones: 1, name: 'Minor 2nd', hint: 'One fret. Tense, like a film shark approaching.' },
  { semitones: 2, name: 'Major 2nd', hint: 'Two frets. The first step of a scale: do–re, Sa–Re.' },
  { semitones: 3, name: 'Minor 3rd', hint: 'Three frets. The sad step that makes a chord minor.' },
  { semitones: 4, name: 'Major 3rd', hint: 'Four frets. The happy step that makes a chord major.' },
  { semitones: 5, name: 'Perfect 4th', hint: 'Five frets, or the next string at the same fret. "Here comes the bride".' },
  { semitones: 7, name: 'Perfect 5th', hint: 'Seven frets. Strong and open: the power-chord sound.' },
  { semitones: 9, name: 'Major 6th', hint: 'Nine frets. Warm and wide.' },
  { semitones: 12, name: 'Octave', hint: 'Twelve frets. The same note, higher.' },
];

export const INTERVAL_LEVELS = [
  { id: 'easy', label: 'Starter: 2nd, 5th, octave', semitones: [2, 7, 12] },
  { id: 'medium', label: 'Thirds and fourths too', semitones: [2, 3, 4, 5, 7, 12] },
  { id: 'all', label: 'All eight intervals', semitones: [1, 2, 3, 4, 5, 7, 9, 12] },
];

export const CHORD_SETS = [
  { id: 'em-am', label: 'Em and Am', chords: ['Em', 'Am'] },
  { id: 'gcd', label: 'G, C and D', chords: ['G', 'C', 'D'] },
  { id: 'gcdem', label: 'G, C, D and Em', chords: ['G', 'C', 'D', 'Em'] },
  { id: 'ade', label: 'A, D and E', chords: ['A', 'D', 'E'] },
  { id: 'open8', label: 'All eight open chords', chords: ['E', 'A', 'D', 'G', 'C', 'Em', 'Am', 'Dm'] },
  { id: 'sevenths', label: 'Major or seventh: A, A7, D, D7, E, E7', chords: ['A', 'A7', 'D', 'D7', 'E', 'E7'] },
];

const MAJOR_MINOR_PAIRS = [['E', 'Em'], ['A', 'Am'], ['D', 'Dm'], ['G', 'Gm'], ['C', 'Cm'], ['F', 'Fm'], ['B', 'Bm']];

export const EAR_MODES = [
  { id: 'higher-lower', label: 'Higher or lower', intro: 'Two notes, one after the other. Is the second note higher or lower than the first?' },
  { id: 'major-minor', label: 'Major or minor', intro: 'One chord. Does it sound bright and settled (major) or darker and sadder (minor)?' },
  { id: 'chord-id', label: 'Which chord', intro: 'One chord from a small set. Which one was it? Tap a chord name any time to hear it for comparison.' },
  { id: 'interval', label: 'Intervals', intro: 'Two notes going up. How far apart are they?' },
  { id: 'home', label: 'Find the key', intro: 'Four chords from one key. Which chord is "home": the one the music wants to come to rest on? That chord names the key.' },
  { id: 'progression', label: 'Which progression', intro: 'Four chords. Which of the common progressions was it? Listen to the bass notes: do they step, leap up, or fall?' },
];

// Progressions for "find the key": degrees of the key, always including the tonic (which is the answer).
const HOME_SHAPES = {
  // (shapes that could equally be heard in the relative key, such as vi–IV–I–V, are left out on purpose)
  major: [[0, 3, 4, 0], [3, 4, 0, 0], [0, 5, 3, 4], [3, 0, 4, 0], [0, 4, 5, 3], [1, 4, 0, 0]],
  minor: [[0, 3, 4, 0], [5, 6, 0, 0], [0, 5, 6, 0], [3, 4, 0, 0]],
};
const HOME_KEYS = { major: ['G', 'C', 'D', 'A', 'E'], minor: ['A', 'E', 'D'] };
const PROGRESSION_QUIZ = ['three', 'pop', 'fifties', 'ballad'];

/**
 * One ear-training question.
 * → { play: {type:'notes', midis:[a,b]} | {type:'chord', name}, options: string[], answer: index, explain: string }
 * opts: hard (higher-lower: allow steps of 1–2 semitones), chords (chord-id set), semitones (interval set).
 */
export function earQuestion(mode, rng = Math.random, opts = {}) {
  if (mode === 'higher-lower') {
    const first = 52 + Math.floor(rng() * 17); // E3 … G#4
    const steps = opts.hard ? [1, 2, 3, 4] : [3, 4, 5, 7, 9, 12];
    const step = pick(rng, steps);
    const up = rng() < 0.5;
    const second = first + (up ? step : -step);
    return {
      play: { type: 'notes', midis: [first, second] },
      options: ['Higher', 'Lower'],
      answer: up ? 0 : 1,
      explain: `The second note (${midiToName(second)}) is ${step} semitone${step === 1 ? '' : 's'} ${up ? 'higher' : 'lower'} than the first (${midiToName(first)}). On one string that is ${step} fret${step === 1 ? '' : 's'} ${up ? 'towards the body' : 'towards the headstock'}.`,
    };
  }
  if (mode === 'major-minor') {
    const pair = pick(rng, MAJOR_MINOR_PAIRS);
    const minor = rng() < 0.5;
    const name = pair[minor ? 1 : 0];
    return {
      play: { type: 'chord', name },
      options: ['Major', 'Minor'],
      answer: minor ? 1 : 0,
      explain: `That was ${name}. ${minor ? 'Minor chords have a lowered third, which gives the darker, sadder colour.' : 'Major chords have a raised third, which gives the bright, settled colour.'} Compare it with ${pair[minor ? 0 : 1]}: only one note changes.`,
    };
  }
  if (mode === 'chord-id') {
    const chords = Array.isArray(opts.chords) && opts.chords.length >= 2 ? opts.chords : CHORD_SETS[0].chords;
    const pool = opts.avoid && chords.length > 2 ? chords.filter((c) => c !== opts.avoid) : chords;
    const name = pick(rng, pool);
    return {
      play: { type: 'chord', name },
      options: [...chords],
      answer: chords.indexOf(name),
      explain: `That was ${name}. Listen for the lowest note: it is usually the note the chord is named after.`,
    };
  }
  if (mode === 'home') {
    const minor = rng() < 0.35;
    const m = minor ? 'minor' : 'major';
    let key = pick(rng, HOME_KEYS[m]);
    if (`${key}|${m}` === opts.avoid) key = HOME_KEYS[m][(HOME_KEYS[m].indexOf(key) + 1) % HOME_KEYS[m].length];
    const family = chordsInKey(key, m);
    const chords = pick(rng, HOME_SHAPES[m]).map((d) => family[d].name);
    const tonic = family[0].name;
    const options = [...new Set(chords)].sort();
    const landed = chords[chords.length - 1] === tonic;
    return {
      play: { type: 'progression', chords },
      options,
      answer: options.indexOf(tonic),
      avoidKey: `${key}|${m}`,
      explain: `${chords.join(' – ')}: the key is ${tonic.replace(/m$/, '')} ${m}. ${landed ? `The music comes to rest on ${tonic}.` : `It stops on ${chords[chords.length - 1]}, which leans back towards ${tonic}: hum the note you expect next and it is ${tonic.replace(/m$/, '')}.`} Test any guess by strumming that chord after the progression: home sounds finished.`,
    };
  }
  if (mode === 'progression') {
    let key = pick(rng, ['G', 'C', 'D', 'A']);
    if (key === opts.avoid) key = key === 'G' ? 'C' : 'G';
    const list = PROGRESSION_QUIZ.map((pid) => PROGRESSIONS.find((p) => p.id === pid));
    const chosen = pick(rng, list);
    const chords = buildProgression(key, chosen.id);
    return {
      play: { type: 'progression', chords },
      options: list.map((p) => p.name),
      answer: list.indexOf(chosen),
      avoidKey: key,
      explain: `That was ${chosen.name} in ${key}: ${chords.join(' – ')}. ${chosen.hint}.`,
    };
  }
  // interval
  const allowed = Array.isArray(opts.semitones) && opts.semitones.length >= 2 ? opts.semitones : INTERVAL_LEVELS[0].semitones;
  const list = INTERVALS.filter((i) => allowed.includes(i.semitones));
  const chosen = pick(rng, list);
  const first = 50 + Math.floor(rng() * 12); // D3 … C#4
  return {
    play: { type: 'notes', midis: [first, first + chosen.semitones] },
    options: list.map((i) => i.name),
    answer: list.indexOf(chosen),
    explain: `${midiToName(first)} up to ${midiToName(first + chosen.semitones)} is a ${chosen.name.toLowerCase()} (${chosen.semitones} semitone${chosen.semitones === 1 ? '' : 's'}). ${chosen.hint}`,
  };
}

// ---------------------------------------------------------------------------------------------
// Fretboard note-finding game
// ---------------------------------------------------------------------------------------------

const NATURAL_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);

/**
 * A random place on the neck. opts: maxFret (default 5), naturalsOnly (default true), strings (default all six),
 * avoid ({string, fret} of the previous question).
 * → { string, fret, midi, pc, note, options: 4 note names including the right one, answer: index }
 */
export function fretboardQuestion(rng = Math.random, opts = {}) {
  const maxFret = Number.isInteger(opts.maxFret) ? Math.max(1, Math.min(12, opts.maxFret)) : 5;
  const naturalsOnly = opts.naturalsOnly !== false;
  const strings = Array.isArray(opts.strings) && opts.strings.length ? opts.strings : [6, 5, 4, 3, 2, 1];
  const places = [];
  for (const string of strings) {
    for (let fret = 0; fret <= maxFret; fret++) {
      const midi = fretToMidi(string, fret);
      if (naturalsOnly && !NATURAL_PCS.has(pcOf(midi))) continue;
      if (opts.avoid && opts.avoid.string === string && opts.avoid.fret === fret) continue;
      places.push({ string, fret, midi });
    }
  }
  const place = pick(rng, places);
  const pc = pcOf(place.midi);
  const pool = [];
  for (let p = 0; p < 12; p++) if (p !== pc && (!naturalsOnly || NATURAL_PCS.has(p))) pool.push(p);
  const wrong = shuffle(pool, rng).slice(0, 3);
  const optionPcs = shuffle([pc, ...wrong], rng);
  return {
    ...place,
    pc,
    note: NOTE_NAMES[pc],
    options: optionPcs.map((p) => NOTE_NAMES[p]),
    answer: optionPcs.indexOf(pc),
  };
}

// ---------------------------------------------------------------------------------------------
// Strumming trainer
// ---------------------------------------------------------------------------------------------

export const STRUM_PRESETS = [
  { id: 'quarters', beatsPerBar: 4, pattern: 'DDDD', name: 'Four down-strums', hint: 'One strum on every beat. Where everyone starts.' },
  { id: 'eighths-down', beatsPerBar: 4, pattern: 'D-D-D-D-', name: 'Downs with a moving hand', hint: 'Same four strums, but the hand keeps swinging down-up.' },
  { id: 'down-down-up', beatsPerBar: 4, pattern: 'D-DUD-DU', name: 'Down, down-up', hint: 'A steady campfire rhythm.' },
  { id: 'all-eighths', beatsPerBar: 4, pattern: 'DUDUDUDU', name: 'All eighths', hint: 'Down on the beat, up on every "and".' },
  { id: 'island', beatsPerBar: 4, pattern: 'D-DU-UDU', name: 'The classic: D DU UDU', hint: 'The most used strum in pop. The hand misses the strings on beat 3.' },
  { id: 'ballad', beatsPerBar: 4, pattern: 'D-D-DUDU', name: 'Ballad build', hint: 'Calm first half, busier second half.' },
  { id: 'pop-rock', beatsPerBar: 4, pattern: 'D-DUDUDU', name: 'Pop-rock drive', hint: 'A push on every "and" after beat 2.' },
  { id: 'chuck', beatsPerBar: 4, pattern: 'D-xUD-xU', name: 'Strum and chuck', hint: 'A muted "chuck" on beats 2 and 4, like a snare drum.' },
  { id: 'sixteenths', beatsPerBar: 4, pattern: 'D-DUDUDUD-DUDUDU', name: 'Sixteenth groove', hint: 'Filmi 16th-note feel. Start slowly.' },
  { id: 'waltz', beatsPerBar: 3, pattern: 'DDD', name: 'Waltz: three downs', hint: '3/4 time. Lean on beat 1.' },
  { id: 'waltz-up', beatsPerBar: 3, pattern: 'D-DUDU', name: 'Waltz with ups', hint: '3/4 time: down, down-up, down-up.' },
  { id: 'six-eight', beatsPerBar: 6, pattern: 'DDDDDD', name: '6/8 sway', hint: 'Six quick beats in two groups of three: ONE two three FOUR five six.' },
  { id: 'six-eight-ballad', beatsPerBar: 6, pattern: 'D-DUDUD-DUDU', name: '6/8 ballad', hint: 'The slow, swaying film-ballad strum.' },
];

/** Problems with a typed strum pattern for a time signature; [] when it can be played. */
export function patternProblems(pattern, beatsPerBar = 4) {
  const problems = [];
  const text = String(pattern || '');
  if (!text.length) return ['Type a pattern using D, U, x and -.'];
  if (!/^[DUx-]+$/.test(text)) problems.push('Use only D (down), U (up), x (muted) and - (miss).');
  else if (!/[DUx]/.test(text)) problems.push('The pattern has no strums in it.');
  if (text.length > 32) problems.push('Keep it to 32 slots or fewer.');
  if (text.length % beatsPerBar !== 0) {
    problems.push(`Use a multiple of ${beatsPerBar} slots (${beatsPerBar}, ${beatsPerBar * 2} or ${beatsPerBar * 4}) so every beat is divided evenly.`);
  }
  return problems;
}

/**
 * Match the strums the microphone heard against the strums that were expected.
 * expected: [{ t (seconds), slot, bar }] sorted by t; onsets: seconds[]. Both on the same clock.
 * → { results:[{ slot, bar, t, delta|null, result:'perfect'|'good'|'miss' }], extras, hits, perfect, good, misses,
 *     accuracy 0..1, bias (average seconds, + = late; 0 with no hits) }
 */
export function judgeStrums(expected, onsets, { perfect = 0.08, good = 0.16 } = {}) {
  const times = [...onsets].sort((a, b) => a - b);
  const used = new Array(times.length).fill(false);
  const results = expected.map((e) => ({ slot: e.slot, bar: e.bar, t: e.t, delta: null, result: 'miss' }));
  // Closest pairs first, so one late strum cannot steal the onset that belongs to its neighbour.
  const pairs = [];
  expected.forEach((e, ei) => {
    times.forEach((t, oi) => {
      const d = t - e.t;
      if (Math.abs(d) <= good) pairs.push({ ei, oi, d });
    });
  });
  pairs.sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
  for (const p of pairs) {
    if (used[p.oi] || results[p.ei].delta !== null) continue;
    used[p.oi] = true;
    results[p.ei].delta = p.d;
    results[p.ei].result = Math.abs(p.d) <= perfect ? 'perfect' : 'good';
  }
  const first = expected.length ? expected[0].t - good : 0;
  const last = expected.length ? expected[expected.length - 1].t + good : 0;
  const extras = times.filter((t, i) => !used[i] && t >= first && t <= last).length;
  const nPerfect = results.filter((r) => r.result === 'perfect').length;
  const nGood = results.filter((r) => r.result === 'good').length;
  const hits = nPerfect + nGood;
  const n = results.length || 1;
  const accuracy = Math.max(0, Math.min(1, (nPerfect + 0.7 * nGood - 0.25 * extras) / n));
  const bias = hits ? results.reduce((s, r) => s + (r.delta ?? 0), 0) / hits : 0;
  return { results, extras, hits, perfect: nPerfect, good: nGood, misses: results.length - hits, accuracy, bias };
}

/** Kind, specific advice from a judgeStrums() result. slotsPerBar = pattern length; counts = label per slot. */
export function strumAdvice(judged, pattern, counts = []) {
  const tips = [];
  const total = judged.results.length;
  if (total === 0) return tips;
  if (judged.hits === 0) {
    return ['I did not hear any strums in time. Check the microphone is on and close to the guitar, then try a slower tempo.'];
  }
  const biasMs = Math.round(judged.bias * 1000);
  if (biasMs > 45) tips.push(`You are about ${biasMs} ms behind the click on average. Start each strum a touch earlier, or lower the tempo.`);
  else if (biasMs < -45) tips.push(`You are about ${-biasMs} ms ahead of the click on average. Relax and let the click lead; rushing is very common.`);
  else tips.push('Your timing sits nicely on the click on average.');

  const perSlot = new Map();
  for (const r of judged.results) {
    const s = perSlot.get(r.slot) || { n: 0, miss: 0 };
    s.n++;
    if (r.result === 'miss') s.miss++;
    perSlot.set(r.slot, s);
  }
  let worst = null;
  for (const [slot, s] of perSlot) {
    if (s.miss / s.n >= 0.5 && (!worst || s.miss / s.n > worst.rate)) worst = { slot, rate: s.miss / s.n };
  }
  if (worst) {
    const ch = pattern[worst.slot];
    const where = counts[worst.slot] ? `on "${counts[worst.slot]}"` : `in slot ${worst.slot + 1}`;
    if (ch === 'U') tips.push(`The up-strum ${where} often went missing. Up-strums only need to catch the thinnest two or three strings, but they do need to sound. (Soft up-strums are also the hardest thing for the microphone to hear.)`);
    else if (ch === 'x') tips.push(`The muted strum ${where} often went missing. Relax the fretting hand so the strings are damped, and strike firmly.`);
    else tips.push(`The down-strum ${where} often went missing. Keep the hand swinging like a pendulum, even through the gaps.`);
  }
  if (judged.extras >= Math.max(2, total * 0.2)) {
    tips.push(`I heard ${judged.extras} extra strums. In the gaps the hand should still move, but pass just above the strings without touching them.`);
  }
  if (judged.accuracy >= 0.85) tips.push('Solid. Raise the tempo by 5–10 bpm, or try the next pattern.');
  else if (judged.accuracy < 0.5) tips.push('Drop the tempo by 10–15 bpm. Slow and even beats fast and uneven, every time.');
  return tips;
}

// ---------------------------------------------------------------------------------------------
// One-minute chord changes
// ---------------------------------------------------------------------------------------------

/** Counts chord changes from a stream of recognised chord names. The first chord heard does not count. */
export function createChangeCounter(chords) {
  const allowed = new Set(chords);
  let current = null;
  let count = 0;
  return {
    get count() { return count; },
    get current() { return current; },
    /** The chord the player should move to next. */
    get expected() {
      if (current === null) return chords[0];
      return chords[(chords.indexOf(current) + 1) % chords.length];
    },
    /** → true when this strum completed a change. */
    feed(name) {
      if (!allowed.has(name)) return false;
      if (current === null) { current = name; return false; }
      if (name === current) return false;
      current = name;
      count++;
      return true;
    },
    /** A change counted by hand (tap), moving on to the expected chord. */
    bump() {
      current = this.expected;
      count++;
      return count;
    },
    reset() { current = null; count = 0; },
  };
}

export function drillKeyForChanges(chords) {
  return `changes:${chords.join('-')}`;
}

/** Friendly rating for changes per minute. */
export function changesVerdict(perMinute, target = 0) {
  if (target > 0 && perMinute >= target) return `Target reached: ${perMinute} changes a minute.`;
  if (perMinute >= 60) return 'One change a second or better: fast enough for almost any song.';
  if (perMinute >= 40) return 'Smooth. You can play most mid-tempo songs with this change.';
  if (perMinute >= 30) return 'Thirty a minute is the point where a change stops interrupting your strumming.';
  if (perMinute >= 15) return 'Coming along. Keep the fingers close to the strings when they lift.';
  return 'Everyone starts here. Go slowly, land all the fingers together, and the number will climb by itself.';
}

// ---------------------------------------------------------------------------------------------
// Chord library
// ---------------------------------------------------------------------------------------------

export const CHORD_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'beginner', label: 'First chords' },
  { id: 'major', label: 'Major' },
  { id: 'minor', label: 'Minor' },
  { id: 'seventh', label: 'Sevenths' },
  { id: 'colour', label: 'Sus / add' },
  { id: 'barre', label: 'Barre' },
  { id: 'power', label: 'Power' },
];

const SEVENTH_QUALITIES = new Set(['7', 'maj7', 'm7', '7sus4']);
const COLOUR_QUALITIES = new Set(['sus2', 'sus4', '7sus4', 'add9', 'dim']);

export function chordMatchesFilter(shape, filterId) {
  switch (filterId) {
    case 'beginner': return shape.difficulty <= 2 && shape.category !== 'power';
    case 'major': return shape.quality === 'maj';
    case 'minor': return shape.quality === 'min';
    case 'seventh': return SEVENTH_QUALITIES.has(shape.quality);
    case 'colour': return COLOUR_QUALITIES.has(shape.quality) || Boolean(shape.bass);
    case 'barre': return shape.category === 'barre' || Boolean(shape.barre);
    case 'power': return shape.category === 'power' || shape.quality === '5';
    default: return true;
  }
}

/** Filter + search the chord library. query matches the start of the name ("f#", "am", "sus"). */
export function filterChords(filterId = 'all', query = '') {
  const q = String(query).trim().toLowerCase().replace(/\s+/g, '');
  return Object.keys(CHORDS).filter((key) => {
    const shape = CHORDS[key];
    if (!chordMatchesFilter(shape, filterId)) return false;
    if (!q) return true;
    const name = key.toLowerCase();
    if (name.startsWith(q)) return true;
    // "f#" or "am" mean a chord name; longer or non-note words ("sus", "m7", "barre", "seventh") search everything.
    if (q.length < 3 && /^[a-g]/.test(q)) return false;
    return name.includes(q) || (QUALITY_WORDS[shape.quality] || '').toLowerCase().includes(q) || String(shape.category || '').includes(q);
  });
}

const QUALITY_WORDS = {
  maj: 'Major', min: 'Minor', 7: 'Dominant seventh', maj7: 'Major seventh', m7: 'Minor seventh', sus2: 'Suspended 2nd',
  sus4: 'Suspended 4th', '7sus4': 'Seventh suspended 4th', add9: 'Added ninth', 5: 'Power chord (fifth)', dim: 'Diminished',
  6: 'Sixth', m6: 'Minor sixth', 9: 'Ninth', dim7: 'Diminished seventh', aug: 'Augmented', m7b5: 'Half-diminished (minor seventh, flat five)',
};
const QUALITY_FEEL = {
  maj: 'Bright and settled.', min: 'Darker and sadder.', 7: 'Restless and bluesy: it wants to move on to another chord.',
  maj7: 'Soft and dreamy.', m7: 'Mellow and smooth.', sus2: 'Open and airy, neither happy nor sad.',
  sus4: 'Tense: it wants to fall back to the plain chord.', '7sus4': 'Open and unresolved.',
  add9: 'A major chord with extra sparkle.', 5: 'Just root and fifth: strong, neither major nor minor.',
  dim: 'Tense and unstable; a passing chord.',
  6: 'Sweet and old-fashioned.', m6: 'Bittersweet; common in old film songs.', 9: 'A seventh chord with extra colour: funky and warm.',
  dim7: 'Very tense; a passing chord that slides between two others.', aug: 'Unsettled and dreamlike; it wants to move up.', m7b5: 'Dark and unresolved; the ii chord of a minor key.',
};
const DEGREE_NAMES = { 0: 'root', 1: 'b2', 2: '2nd', 3: 'minor 3rd', 4: 'major 3rd', 5: '4th', 6: 'b5', 7: '5th', 8: 'b6', 9: '6th', 10: 'b7', 11: 'major 7th' };
const FINGER_NAMES = { 1: 'index', 2: 'middle', 3: 'ring', 4: 'little' };

export function chordDisplayName(key) {
  return String(key).split('_')[0];
}

/**
 * Everything the chord page says about a chord, generated from its shape.
 * → { title, qualityName, feel, strings:[{string, state:'muted'|'open'|'fretted', fret, finger, note, role}],
 *     fingering: string[], tips: string[], easier: string|null, variants: string[] }
 */
export function describeChord(key, capo = 0) {
  const shape = getChord(key);
  if (!shape) return null;
  const parsed = parseChordName(shape.name) || parseChordName(key);
  const rootPc = noteToPc(parsed.root);
  const strings = shape.frets.map((fret, idx) => {
    const string = 6 - idx;
    if (fret < 0) return { string, state: 'muted', fret, finger: 0, note: null, role: null };
    const midi = fretToMidi(string, fret, capo);
    return {
      string, state: fret === 0 ? 'open' : 'fretted', fret, finger: shape.fingers[idx],
      note: NOTE_NAMES[pcOf(midi)], role: DEGREE_NAMES[(pcOf(midi) - rootPc - capo + 24) % 12],
    };
  });

  const fingering = [];
  if (shape.barre) {
    fingering.push(`${cap(FINGER_NAMES[shape.barre.finger])} finger (${shape.barre.finger}) lies flat across fret ${shape.barre.fret}, from string ${shape.barre.fromString} to string ${shape.barre.toString}.`);
  }
  for (let finger = 1; finger <= 4; finger++) {
    const held = strings.filter((s) => s.state === 'fretted' && s.finger === finger);
    if (!held.length) continue;
    if (shape.barre && shape.barre.finger === finger) continue;
    const where = held.map((s) => `string ${s.string}`).join(' and ');
    fingering.push(`${cap(FINGER_NAMES[finger])} finger (${finger}): ${where}, fret ${held[0].fret}.`);
  }

  const tips = [];
  const muted = strings.filter((s) => s.state === 'muted').map((s) => s.string);
  const lowMuted = [];
  for (let s = 6; s >= 1 && muted.includes(s); s--) lowMuted.push(s);
  const first = strings.find((s) => s.state !== 'muted');
  if (lowMuted.length && first) {
    tips.push(`Leave out string${lowMuted.length > 1 ? 's' : ''} ${lowMuted.join(' and ')}: start your strum from the ${stringLabel(first.string)} (string ${first.string}). Resting your thumb or a fingertip against the unused string keeps it quiet.`);
  }
  const innerMuted = muted.filter((s) => !lowMuted.includes(s) && s !== 1);
  if (innerMuted.length) {
    tips.push(`String ${innerMuted.join(' and ')} is muted inside the chord: let the finger on the neighbouring string lean over and touch it lightly.`);
  }
  if (muted.includes(1) && !lowMuted.includes(1) && shape.category !== 'power') {
    tips.push('The thin high e string is not part of this shape: stop your strum before it, or let a finger rest on it.');
  }
  const open = strings.filter((s) => s.state === 'open').map((s) => s.string);
  if (open.length && strings.some((s) => s.state === 'fretted')) {
    tips.push(`The open string${open.length > 1 ? 's' : ''} (${open.join(', ')}) must ring too. Arch your fingers like a claw and press with the very tips so they do not lean on a neighbour.`);
  }
  if (shape.barre) {
    tips.push('For the barre, roll the index finger slightly onto its bony edge, keep it right behind the fret wire, and put your thumb low on the back of the neck, roughly opposite the middle finger.');
    if (shape.difficulty >= 4) tips.push('Squeeze only while you strum and relax between attempts. Barre strength arrives over weeks, in short daily tries, not by forcing it.');
  }
  if (shape.category === 'power') {
    tips.push('Play only the fretted strings. Let the underside of your index finger lie across the thinner strings so they stay silent, and strum with short, firm down-strokes.');
  }
  tips.push('Press just behind the fret wire, not on top of it and not in the middle of the fret. That needs the least pressure and gives the cleanest note.');
  tips.push('Pick the strings one at a time. A dull or buzzing string shows exactly which finger to adjust.');

  const base = chordDisplayName(key);
  const variants = Object.keys(CHORDS).filter((k) => k !== key && chordDisplayName(k) === base);
  let easier = null;
  const easyKey = `${base}_easy`;
  if (key !== easyKey && CHORDS[easyKey]) easier = easyKey;
  else if (key === 'F_barre') easier = 'F';
  else if (key === 'F') easier = 'Fmaj7';
  else if (key === 'Bm') easier = 'Bm7';
  else if (key === 'F#m') easier = 'F#m7';

  return {
    title: base,
    qualityName: QUALITY_WORDS[shape.quality] || shape.quality,
    feel: QUALITY_FEEL[shape.quality] || '',
    strings,
    fingering,
    tips,
    easier,
    variants,
  };
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Wording for one "Check my chord" verdict from listener.analyzeChord(). Always a hint, never a certainty.
 * → { kind:'ok'|'warn'|'error'|'info', title, lines: string[], quietStrings: number[], unjudgedStrings?: number[] }
 */
function wordList(items) {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function chordFeedback(key, verdict, capo = 0) {
  const name = chordDisplayName(key);
  if (!verdict || !verdict.heard) {
    const quiet = verdict && verdict.reason === 'too-quiet';
    return {
      kind: 'info',
      title: quiet ? 'That was too quiet to judge' : 'I could not hear that',
      lines: [quiet ? 'Strum a little more firmly, closer to the microphone.' : 'Check the microphone is on, then strum once and let the chord ring.'],
      quietStrings: [],
    };
  }
  const notes = chordNotes(key, capo);
  const quiet = (verdict.strings || []).filter((s) => !s.present && s.confident !== false).map((s) => s.string);
  const lines = quiet.map((string) => {
    const note = notes.find((n) => n.string === string);
    if (note && note.fret === 0) {
      return `The ${stringLabel(string)} (string ${string}, played open) sounds quiet. Check that a neighbouring finger is not touching it.`;
    }
    if (note && note.finger) {
      return `The ${stringLabel(string)} (string ${string}) sounds quiet. Check finger ${note.finger} is on its tip, pressing just behind fret ${note.fret}.`;
    }
    return `The ${stringLabel(string)} (string ${string}) sounds quiet. Check the finger holding it.`;
  });
  // Strings whose every sound is doubled by a lower string cannot be judged inside a strum: a dead one
  // often goes unnoticed. Say which, rather than let "sounds right" promise more than was heard.
  const hidden = (verdict.strings || []).filter((s) => s.confident === false).map((s) => s.string).sort((x, y) => y - x);
  if (verdict.matched) {
    if (lines.length === 0) {
      const judged = (verdict.strings || []).filter((s) => s.confident !== false && s.present).map((s) => s.string).sort((x, y) => y - x);
      const first = hidden.length
        ? `${judged.length ? `String${judged.length > 1 ? 's' : ''} ${wordList(judged.map(String))} ${judged.length > 1 ? 'are' : 'is'} ringing.` : 'The chord as a whole sounds right.'} String${hidden.length > 1 ? 's' : ''} ${wordList(hidden.map(String))} ${hidden.length > 1 ? 'were' : 'was'} not checked: inside a strum a lower string plays the same note${hidden.length > 1 ? 's' : ''}, so I cannot tell whether ${hidden.length > 1 ? 'they ring' : 'it rings'} or ${hidden.length > 1 ? 'are' : 'is'} muted.`
        : 'Every string is ringing. Strum it a few more times, then try lifting off and landing it again.';
      return {
        kind: 'ok',
        title: hidden.length ? `That sounds like ${name} (string${hidden.length > 1 ? 's' : ''} ${wordList(hidden.map(String))} not checked)` : `That sounds like ${name}`,
        lines: [first, ...(hidden.length ? ['"Check string by string" listens to each string on its own and is the exact check.'] : [])],
        quietStrings: [],
        unjudgedStrings: hidden,
      };
    }
    return { kind: 'warn', title: `That sounds like ${name}, with a quiet string`, lines, quietStrings: quiet, unjudgedStrings: hidden };
  }
  const best = verdict.best && verdict.best.name ? chordDisplayName(verdict.best.name) : null;
  const head = best && best !== name
    ? `That sounded closer to ${best} than ${name}. Compare your fingers with the diagram, one string at a time.`
    : `I could not clearly hear ${name} in that. Compare your fingers with the diagram, one string at a time.`;
  return {
    kind: 'error',
    title: `Not quite ${name} yet`,
    lines: [head, ...lines, 'Chord listening is approximate. If you are sure of the shape, use "Check string by string" for a more exact answer.'],
    quietStrings: quiet,
  };
}

// ---------------------------------------------------------------------------------------------
// My Songs
// ---------------------------------------------------------------------------------------------

export const TIME_SIGNATURES = [
  { id: '4/4', beatsPerBar: 4, label: '4/4', hint: 'Four beats in a bar. Most pop, rock and film songs.' },
  { id: '3/4', beatsPerBar: 3, label: '3/4', hint: 'Three beats in a bar: a waltz.' },
  { id: '6/8', beatsPerBar: 6, label: '6/8', hint: 'Six quick beats in a bar, felt as two groups of three. The tempo counts the quick beats.' },
  { id: '2/4', beatsPerBar: 2, label: '2/4', hint: 'Two beats in a bar: a march or a quick folk tune.' },
];

export function newSongDraft() {
  return {
    id: '', title: '', bpm: 90, beatsPerBar: 4, capo: 0, kind: 'chords', bars: [], pattern: 'D-DU-UDU', repeat: 1,
    artist: 'My song', style: 'custom', arrangement: 'chords', difficulty: 1, level: 0,
    about: 'A chart you wrote in My Songs.', tips: [],
  };
}

/** Chords of one authored bar as an array ([] for a silent bar). */
export function barChords(bar) {
  if (bar === null || bar === undefined || bar === '' || bar === '-') return [];
  if (typeof bar === 'string') return [bar];
  if (Array.isArray(bar)) return [...bar];
  if (typeof bar === 'object') return Array.isArray(bar.chords) ? [...bar.chords] : bar.chord ? [bar.chord] : [];
  return [];
}

/** The compact form of a bar from its chords. */
export function barFromChords(chords) {
  if (!chords || chords.length === 0) return '-';
  return chords.length === 1 ? chords[0] : [...chords];
}

/** Transpose every chord of a chords chart. → { bars, missing: chord names that have no shape in the library } */
export function transposeBars(bars, semitones) {
  const missing = [];
  // One spelling for the whole song: all flats or all sharps, whichever the new key uses.
  const all = [...new Set(bars.flatMap((bar) => barChords(bar)))];
  const spelled = new Map(transposeChords(all, semitones).map((t, i) => [all[i], t]));
  const out = bars.map((bar) => {
    const moved = barChords(bar).map((c) => {
      const t = spelled.get(c) ?? transposeChordName(c, semitones);
      if (!getChord(t) && !missing.includes(t)) missing.push(t);
      return t;
    });
    if (bar && typeof bar === 'object' && !Array.isArray(bar)) return { ...bar, chords: moved, chord: undefined };
    return barFromChords(moved);
  });
  return { bars: out, missing };
}

/** Every bar of a chords chart, whether it is written flat (`bars`) or in `sections`. */
export function allBars(chart) {
  if (chart && Array.isArray(chart.sections) && chart.sections.length) return chart.sections.flatMap((s) => (s && Array.isArray(s.bars) ? s.bars : []));
  return Array.isArray(chart && chart.bars) ? chart.bars : [];
}

/** 1..5 from the hardest chord in a chart. */
export function chartDifficulty(chart) {
  let hardest = 1;
  for (const bar of allBars(chart)) for (const c of barChords(bar)) hardest = Math.max(hardest, Math.min(5, chordDifficulty(c)));
  return hardest;
}

// ---- the editor's working form: a song is a list of sections -----------------------------------

export const SECTION_NAMES = ['Intro', 'Verse', 'Pre-chorus', 'Chorus', 'Bridge', 'Solo', 'Interlude', 'Outro'];

/**
 * A saved chart → the sections the editor works on:
 * [{ name, repeat, pattern ('' = the song's own strum), bars: [compact bar], lyrics: [string per bar] }]
 * A chart without sections becomes one unnamed section.
 */
export function chartToSections(chart) {
  const read = (sec) => {
    const bars = Array.isArray(sec.bars) ? sec.bars : [];
    return {
      name: typeof sec.name === 'string' ? sec.name : '',
      repeat: Number.isInteger(sec.repeat) && sec.repeat > 1 ? Math.min(16, sec.repeat) : 1,
      pattern: typeof sec.pattern === 'string' ? sec.pattern : '',
      bars: bars.map((b) => {
        if (b && typeof b === 'object' && !Array.isArray(b) && typeof b.pattern !== 'string') return barFromChords(barChords(b));
        return JSON.parse(JSON.stringify(b ?? '-'));
      }),
      lyrics: bars.map((b, k) => {
        if (b && typeof b === 'object' && !Array.isArray(b) && typeof b.lyric === 'string' && b.lyric) return b.lyric;
        return Array.isArray(sec.lyrics) && typeof sec.lyrics[k] === 'string' ? sec.lyrics[k] : '';
      }),
    };
  };
  if (chart && Array.isArray(chart.sections) && chart.sections.length) return chart.sections.filter((s) => s && typeof s === 'object').map(read);
  return [read({ name: '', bars: (chart && chart.bars) || [], lyrics: chart && chart.lyrics })];
}

/**
 * The editor's sections → what is saved in the chart. A song that is one plain unnamed section with no
 * words is saved the simple way ({ bars }); anything richer is saved as { sections }.
 */
export function sectionsToChart(sections) {
  const clean = (sections || []).filter((s) => s && Array.isArray(s.bars) && s.bars.length);
  const plain = clean.length <= 1 && clean.every((s) => !s.name && !(s.pattern || '') && (s.repeat || 1) === 1 && !(s.lyrics || []).some(Boolean));
  if (plain) return { bars: clean.length ? clean[0].bars : [], sections: undefined, lyrics: undefined };
  return {
    bars: undefined,
    lyrics: undefined,
    sections: clean.map((s, k) => {
      const out = { name: (s.name || '').trim() || `Part ${k + 1}`, bars: s.bars };
      if (s.pattern) out.pattern = s.pattern;
      if ((s.repeat || 1) > 1) out.repeat = s.repeat;
      const words = (s.lyrics || []).slice(0, s.bars.length).map((w) => (typeof w === 'string' ? w.trim() : ''));
      if (words.some(Boolean)) out.lyrics = s.bars.map((_, i) => words[i] || '');
      return out;
    }),
  };
}

// ---- "bring your own song": a chord sheet pasted as text ---------------------------------------

const SECTION_WORDS = /^(intro|verse|pre[- ]?chorus|chorus|refrain|hook|bridge|solo|interlude|instrumental|outro|ending|mukhda|antara|sthayi)\b/i;
const SHEET_SKIP = /^(n\.?c\.?|%|x\d+|\(?x\d+\)?|\d+x|-+|\.+|\(|\)|:|\|:|:\|)$/i;

function sheetChord(token, found) {
  const t = token.replace(/^[([{]+|[)\]},.;:]+$/g, '');
  if (!t || !/^[A-Ga-g]/.test(t)) return null;
  // "A" and "a" are words as well as chords: a lowercase lone letter inside a sentence is never a chord
  const n = normalizeChordName(/^[a-g]/.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  if (!n) return null;
  if (!n.exact && found) found.simplified.set(t, n.name);
  const shape = getChord(n.name);
  if (shape && shape.simplified && found) found.simplified.set(n.name, shape.simplified);
  return n.name;
}

/** Is this line made of chords only (with optional bar lines)? → [{ name, col }] or null. */
function chordLine(line, found) {
  const tokens = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(line))) tokens.push({ text: m[0], col: m.index });
  const parts = [];
  for (const tok of tokens) {
    // "|G|D|" or "G|D": split on bar lines but remember them
    let col = tok.col;
    for (const piece of tok.text.split(/(\|)/)) {
      if (piece === '|') parts.push({ bar: true, col });
      else if (piece) parts.push({ text: piece, col });
      col += piece.length;
    }
  }
  const chords = [];
  let any = false;
  for (const p of parts) {
    if (p.bar) {
      chords.push({ bar: true, col: p.col });
      continue;
    }
    if (SHEET_SKIP.test(p.text)) continue;
    const name = /^[A-G]/.test(p.text) ? sheetChord(p.text, null) : null;
    if (!name) return null;
    sheetChord(p.text, found);
    chords.push({ name, col: p.col });
    any = true;
  }
  return any ? chords : null;
}

/**
 * Turn a pasted chord sheet into sections of bars. Understands the three usual ways of writing one:
 *   chords on a line above the words       G        D          Em
 *                                          Amazing grace, how sweet
 *   chords in brackets inside the words    [G]Amazing [D]grace, how [Em]sweet
 *   bars between upright lines             | G | D | Em C | D |
 * plus section headings such as "[Verse 1]", "Chorus:" or "Intro". Without bar lines, every chord gets a
 * bar of its own (the usual case); shared bars can be joined in the editor afterwards.
 * → { title, sections:[{ name, bars, lyrics }], chords: number, simplified:[{from,to}], skipped: number }
 */
export function parseChordSheet(text) {
  const found = { simplified: new Map() };
  const sections = [];
  let current = null;
  let title = '';
  let skipped = 0;
  let total = 0;
  const open = (name) => {
    current = { name, bars: [], lyrics: [] };
    sections.push(current);
  };
  const push = (chords, lyric) => {
    if (!current) open('');
    if (total >= 400) return;
    current.bars.push(barFromChords(chords.slice(0, 4)));
    current.lyrics.push(String(lyric || '').replace(/\s+/g, ' ').trim());
    total++;
  };
  const lines = String(text || '').replace(/\r/g, '').replace(/\t/g, '    ').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) continue;
    const directive = /^\{\s*(title|t|artist|subtitle|st|comment|c|capo|key|start_of_chorus|soc|end_of_chorus|eoc|start_of_verse|sov|end_of_verse|eov)\s*:?\s*(.*?)\s*\}$/i.exec(line);
    if (directive) {
      const kind = directive[1].toLowerCase();
      if ((kind === 'title' || kind === 't') && !title) title = directive[2];
      else if (kind === 'start_of_chorus' || kind === 'soc') open('Chorus');
      else if (kind === 'start_of_verse' || kind === 'sov') open('Verse');
      else if ((kind === 'comment' || kind === 'c') && SECTION_WORDS.test(directive[2])) open(directive[2]);
      continue;
    }
    const bracketHead = /^\[([^\]]{2,40})\]$/.exec(line);
    if (bracketHead && !sheetChord(bracketHead[1], null)) {
      open(bracketHead[1].replace(/\s+/g, ' ').trim());
      continue;
    }
    const plainHead = line.replace(/[:.\-–\s]+$/, '');
    if (SECTION_WORDS.test(plainHead) && plainHead.length <= 24 && /^[A-Za-z][A-Za-z -]*\s*\d*\s*(\(?x\d\)?)?$/.test(plainHead)) {
      open(plainHead.charAt(0).toUpperCase() + plainHead.slice(1));
      continue;
    }
    // chords in brackets inside the words (ChordPro)
    if (/\[[A-G][^\]\s]{0,8}\]/.test(line)) {
      const re = /\[([^\]]+)\]([^[]*)/g;
      let m;
      let any = false;
      const lead = line.slice(0, line.indexOf('[')).trim();
      while ((m = re.exec(line))) {
        const name = sheetChord(m[1], found);
        if (!name) continue;
        push([name], (any ? '' : lead ? `${lead} ` : '') + m[2]);
        any = true;
      }
      if (any) continue;
    }
    const chords = chordLine(raw, found);
    if (chords) {
      // the words belonging to these chords are on the next line, unless that is chords or a heading too
      let words = null;
      const next = lines[i + 1];
      if (next !== undefined && next.trim() && !chordLine(next, null) && !/^\[[^\]]+\]$/.test(next.trim()) && !/^\{.*\}$/.test(next.trim())) {
        const head = next.trim().replace(/[:.\-–\s]+$/, '');
        if (!(SECTION_WORDS.test(head) && head.length <= 24)) {
          words = next.replace(/\t/g, '    ');
          i++;
        }
      }
      const hasBars = chords.some((c) => c.bar);
      const names = chords.filter((c) => !c.bar);
      // A chord written above the middle of a word belongs to that whole word: cut at word starts only.
      const cuts = names.map((c, k) => {
        if (k === 0 || words === null) return 0;
        let at = Math.min(c.col, words.length);
        while (at > 0 && at < words.length && /\S/.test(words[at]) && /\S/.test(words[at - 1])) at--;
        return at;
      });
      for (let k = 1; k < cuts.length; k++) cuts[k] = Math.max(cuts[k], cuts[k - 1]);
      const slice = (k) => {
        if (words === null) return '';
        return words.slice(cuts[k], k + 1 < names.length ? cuts[k + 1] : words.length);
      };
      if (hasBars) {
        let group = [];
        let firstIdx = -1;
        let lastIdx = -1;
        const flush = () => {
          if (!group.length) return;
          let lyric = '';
          for (let k = firstIdx; k <= lastIdx; k++) lyric += slice(k);
          push(group, lyric);
          group = [];
        };
        let idx = -1;
        for (const c of chords) {
          if (c.bar) {
            flush();
            continue;
          }
          idx++;
          if (!group.length) firstIdx = idx;
          lastIdx = idx;
          group.push(c.name);
        }
        flush();
      } else {
        names.forEach((c, k) => push([c.name], slice(k)));
      }
      continue;
    }
    if (!title && !sections.length && line.length <= 60 && !/[|[\]{}]/.test(line)) {
      title = line; // the first line of a sheet, before any chords, is its title
      continue;
    }
    skipped++; // words with no chords above them, or something that is not part of the chart
  }
  const kept = sections.filter((s) => s.bars.length);
  // "Verse 1", "Verse 2" with identical chords stay separate (their words differ); unnamed leftovers get a name
  kept.forEach((s, k) => { if (!s.name && kept.length > 1) s.name = `Part ${k + 1}`; });
  return {
    title,
    sections: kept.map((s) => ({ name: s.name, repeat: 1, pattern: '', bars: s.bars, lyrics: s.lyrics })),
    chords: total,
    simplified: [...found.simplified.entries()].map(([from, to]) => ({ from, to })),
    skipped,
  };
}

/** Tidy a draft into the chart that is saved: trimmed title, numbers in range, metadata filled in. */
export function finalizeSong(draft) {
  const chart = { ...newSongDraft(), ...draft };
  chart.title = String(chart.title || '').trim();
  chart.bpm = Math.max(30, Math.min(300, Math.round(Number(chart.bpm) || 90)));
  chart.beatsPerBar = Math.max(1, Math.min(12, Math.round(Number(chart.beatsPerBar) || 4)));
  chart.capo = Math.max(0, Math.min(12, Math.round(Number(chart.capo) || 0)));
  chart.repeat = Math.max(1, Math.min(64, Math.round(Number(chart.repeat) || 1)));
  if (chart.kind === 'chords') {
    if (Array.isArray(chart.sections) && chart.sections.length) delete chart.bars;
    else delete chart.sections;
    if (chart.lyrics === undefined) delete chart.lyrics;
    chart.difficulty = chartDifficulty(chart);
  }
  chart.custom = true;
  return chart;
}

/**
 * Read pasted JSON into charts that are safe to save. Accepts one chart, an array of charts, or
 * { songs: [...] }. Ids are always replaced so an import can never overwrite a built-in or existing song.
 * → { songs: chart[], errors: string[] }
 */
export function readImportedSongs(text, makeId = (i) => `custom-import-${Date.now().toString(36)}-${i}`) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { songs: [], errors: ['That text is not valid JSON. Paste the whole export, from the first bracket to the last.'] };
  }
  let list = parsed;
  if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
    if (Array.isArray(parsed.songs)) list = parsed.songs;
    else if (parsed.state && Array.isArray(parsed.state.customSongs)) list = parsed.state.customSongs;
    else list = [parsed];
  }
  if (!Array.isArray(list) || list.length === 0) return { songs: [], errors: ['No songs were found in that text.'] };
  const songs = [];
  const errors = [];
  list.slice(0, 200).forEach((item, i) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`Item ${i + 1} is not a song chart.`);
      return;
    }
    const { normalized, events, totalBeats, chordsUsed, ...rest } = item;
    const compact = item.normalized === true ? { ...rest, kind: 'events', repeat: 1, events: (events || []).map(({ i: _i, bar: _b, midi: _m, ...e }) => e), totalBeats } : rest;
    const chart = finalizeSong({ ...compact, id: makeId(i) });
    const problems = validateChart(chart);
    if (problems.length) {
      errors.push(`"${chart.title || `Item ${i + 1}`}" was skipped: ${problems.slice(0, 2).join('; ')}.`);
      return;
    }
    songs.push(chart);
  });
  return { songs, errors };
}

/** Names of the strings, low → high, with their open notes: used by several tools. */
export const OPEN_STRINGS = STANDARD_TUNING.map((midi, idx) => ({ string: 6 - idx, midi, letter: STRING_NAMES[idx], name: midiToName(midi) }));
