// core/music.js — pure music theory + the chord database. No DOM, no audio.
//
// Conventions (see docs/ARCHITECTURE.md):
//   * string 6 = low E … string 1 = high e
//   * per-string arrays are ordered string 6 → string 1 (index = 6 - string)
//   * frets: -1 muted, 0 open.  fingers: 0 none, 1..4 index..pinky.
//   * fret numbers in a ChordShape are absolute (relative to the nut, or to the capo when one is used).
//
// Chord keys available in CHORDS (use these exact strings in charts and lessons):
//   open major/minor   E A D G C Em Am Dm
//   easy (1–2 finger)  Em_easy Am_easy G_easy C_easy
//   sevenths           E7 A7 D7 B7 G7 C7 F7 Emaj7 Amaj7 Dmaj7 Cmaj7 Fmaj7 Gmaj7 Em7 Am7 Dm7 Bm7 F#m7
//   colour             Asus2 Asus4 Dsus2 Dsus4 Esus4 Gsus4 A7sus4 Cadd9 Bdim
//   slash              G/B D/F# C/G Am/G
//   F family           F (small barre xx3211)  F_barre (full barre 133211)  Fm
//   barre              Bm B F#m F# Gm G#m Cm C#m C# Bb Bbm Eb Ab
//   power              E5 A5 D5 G5 C5 F5 B5 F#5 Bb5
// getChord() also accepts enharmonic spellings ('A#' → Bb, 'Abm' → G#m, 'Db' → C#, 'D#' → Eb, 'Gb' → F#).

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const STANDARD_TUNING = [40, 45, 50, 55, 59, 64]; // string 6 → 1 (E2 A2 D3 G3 B3 E4)
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e']; // string 6 → 1

const NOTE_INDEX = {
  C: 0, 'B#': 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4, 'E#': 5, F: 5,
  'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11,
};

/** Pitch class (0..11) of a note name such as 'C', 'F#', 'Bb'. Returns -1 when the name is not a note. */
export function noteToPc(name) {
  if (typeof name !== 'string') return -1;
  const m = /^([A-Ga-g])([#b]?)/.exec(name.trim());
  if (!m) return -1;
  const pc = NOTE_INDEX[m[1].toUpperCase() + m[2]];
  return pc === undefined ? -1 : pc;
}

export function midiToFreq(midi, a4 = 440) {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

export function freqToMidi(freq, a4 = 440) {
  return 69 + 12 * Math.log2(freq / a4);
}

export function pcOf(midi) {
  return ((Math.round(midi) % 12) + 12) % 12;
}

export function midiToName(midi) {
  const m = Math.round(midi);
  return NOTE_NAMES[pcOf(m)] + (Math.floor(m / 12) - 1);
}

/** Cents between a frequency and a target MIDI note. Positive = sharp (too high), negative = flat. */
export function centsOff(freq, targetMidi, a4 = 440) {
  return 1200 * Math.log2(freq / midiToFreq(targetMidi, a4));
}

/** MIDI note of a string (1..6) at a fret. With a capo, `fret` is counted from the capo. */
export function fretToMidi(string, fret, capo = 0) {
  if (!Number.isInteger(string) || string < 1 || string > 6) {
    throw new RangeError(`fretToMidi: string must be 1..6, got ${string}`);
  }
  return STANDARD_TUNING[6 - string] + fret + capo;
}

// ---------------------------------------------------------------------------------------------
// Chord theory
// ---------------------------------------------------------------------------------------------

/** Intervals (semitones above the root) for every chord quality used in the app. */
export const QUALITY_INTERVALS = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  7: [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  '7sus4': [0, 5, 7, 10],
  add9: [0, 2, 4, 7],
  5: [0, 7],
  dim: [0, 3, 6],
  6: [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  9: [0, 2, 4, 7, 10],
  dim7: [0, 3, 6, 9],
  aug: [0, 4, 8],
  m7b5: [0, 3, 6, 10],
};

const SUFFIX_TO_QUALITY = {
  '': 'maj', m: 'min', 7: '7', maj7: 'maj7', m7: 'm7', sus2: 'sus2', sus4: 'sus4',
  '7sus4': '7sus4', add9: 'add9', 5: '5', dim: 'dim',
  6: '6', m6: 'm6', 9: '9', dim7: 'dim7', aug: 'aug', m7b5: 'm7b5',
};
const MINOR_LIKE = new Set(['min', 'm7', 'dim', 'm6', 'dim7', 'm7b5']);

/**
 * Split a chord name into its parts.
 * 'F#m7' → {root:'F#', suffix:'m7', quality:'m7', bass:null, variant:null}
 * 'D/F#' → {root:'D', suffix:'', quality:'maj', bass:'F#', variant:null}
 * 'F_barre' → {root:'F', suffix:'', quality:'maj', bass:null, variant:'barre'}
 * Returns null when the name cannot be parsed.
 */
export function parseChordName(name) {
  if (typeof name !== 'string') return null;
  const [base, variant = null] = name.split('_');
  const [main, bass = null] = base.split('/');
  const m = /^([A-G][#b]?)(.*)$/.exec(main);
  if (!m) return null;
  const quality = SUFFIX_TO_QUALITY[m[2]];
  if (quality === undefined) return null;
  if (bass !== null && noteToPc(bass) < 0) return null;
  return { root: m[1], suffix: m[2], quality, bass, variant };
}

/** Theoretical pitch classes of a chord name (root + quality, plus the bass note of a slash chord). */
export function theoreticalPitchClasses(name) {
  const p = parseChordName(name);
  if (!p) return [];
  const rootPc = noteToPc(p.root);
  const pcs = QUALITY_INTERVALS[p.quality].map((i) => (rootPc + i) % 12);
  if (p.bass) {
    const b = noteToPc(p.bass);
    if (!pcs.includes(b)) pcs.push(b);
  }
  return pcs;
}

// ---------------------------------------------------------------------------------------------
// Chord database
// ---------------------------------------------------------------------------------------------

function parseShapeString(s) {
  return [...s].map((ch) => (ch === 'x' || ch === 'X' ? -1 : parseInt(ch, 36)));
}

function defineChord(name, frets, fingers, difficulty, category, barre) {
  const p = parseChordName(name);
  const f = parseShapeString(frets);
  const g = parseShapeString(fingers).map((n) => (n < 0 ? 0 : n));
  const fretted = f.filter((n) => n > 0);
  const maxFret = fretted.length ? Math.max(...fretted) : 0;
  const shape = {
    name,
    frets: f,
    fingers: g,
    baseFret: maxFret > 4 ? Math.min(...fretted) : 1,
    quality: p.quality,
    root: p.root,
    difficulty,
    category,
  };
  if (p.bass) shape.bass = p.bass;
  if (barre) shape.barre = { fret: barre[0], fromString: barre[1], toString: barre[2], finger: barre[3] ?? 1 };
  return Object.freeze(shape);
}

// [name, frets 6→1, fingers 6→1, difficulty 1..5, category, barre?[fret, fromString, toString, finger=1]]
const CHORD_TABLE = [
  // ---- open major / minor -------------------------------------------------
  ['Em', '022000', '023000', 1, 'open'],
  ['Am', 'x02210', '002310', 1, 'open'],
  ['E', '022100', '023100', 1, 'open'],
  ['A', 'x02220', '001230', 1, 'open'],
  ['D', 'xx0232', '000132', 1, 'open'],
  ['G', '320003', '210003', 2, 'open'],
  ['G_rock', '320033', '210034', 2, 'open'],
  ['C', 'x32010', '032010', 2, 'open'],
  ['Dm', 'xx0231', '000231', 2, 'open'],
  // ---- easy one/two-finger versions for the very first lessons ------------
  ['Em_easy', 'xxx000', '000000', 1, 'easy'],
  ['Am_easy', 'xxx210', '000210', 1, 'easy'],
  ['G_easy', 'xx0003', '000003', 1, 'easy'],
  ['C_easy', 'xxx010', '000010', 1, 'easy'],
  // ---- dominant sevenths ---------------------------------------------------
  ['E7', '020100', '020100', 1, 'open'],
  ['A7', 'x02020', '002030', 1, 'open'],
  ['D7', 'xx0212', '000213', 2, 'open'],
  ['G7', '320001', '320001', 2, 'open'],
  ['C7', 'x32310', '032410', 3, 'open'],
  ['B7', 'x21202', '021304', 3, 'open'],
  ['F7', '131211', '131211', 4, 'barre', [1, 6, 1]],
  // ---- major sevenths ------------------------------------------------------
  ['Emaj7', '021100', '031200', 2, 'open'],
  ['Amaj7', 'x02120', '002130', 2, 'open'],
  ['Dmaj7', 'xx0222', '000111', 2, 'open', [2, 3, 1]],
  ['Cmaj7', 'x32000', '032000', 1, 'open'],
  ['Fmaj7', 'xx3210', '003210', 2, 'open'],
  ['Gmaj7', '320002', '320001', 2, 'open'],
  // ---- minor sevenths ------------------------------------------------------
  ['Em7', '020000', '020000', 1, 'open'],
  ['Am7', 'x02010', '002010', 1, 'open'],
  ['Dm7', 'xx0211', '000211', 2, 'open', [1, 2, 1]],
  ['Bm7', 'x24232', '013121', 4, 'barre', [2, 5, 1]],
  ['F#m7', '242222', '131111', 4, 'barre', [2, 6, 1]],
  // ---- suspended / added / diminished --------------------------------------
  ['Asus2', 'x02200', '002300', 1, 'open'],
  ['Asus4', 'x02230', '001230', 2, 'open'],
  ['Dsus2', 'xx0230', '000130', 1, 'open'],
  ['Dsus4', 'xx0233', '000134', 2, 'open'],
  ['Esus4', '022200', '023400', 2, 'open'],
  ['Gsus4', '3x0013', '200013', 3, 'open'],
  ['A7sus4', 'x02030', '002030', 1, 'open'],
  ['Cadd9', 'x32033', '021034', 2, 'open'],
  ['Aadd9', 'x02420', '001420', 3, 'open'],
  ['Eadd9', '024100', '024100', 3, 'open'],
  ['Gadd9', '3x0203', '200103', 3, 'open'],
  ['Fadd9', 'xx3213', '003214', 3, 'open'],
  ['Csus2', 'x30013', '030014', 2, 'open'],
  ['Gsus2', '3x0233', '200134', 3, 'open'],
  ['Bdim', 'x2343x', '012430', 3, 'open'],
  // ---- slash chords ----------------------------------------------------------
  ['G/B', 'x20003', '010003', 2, 'open'],
  ['D/F#', '2x0232', '100243', 3, 'open'],
  ['C/G', '332010', '342010', 3, 'open'],
  ['Am/G', '302210', '402310', 3, 'open'],
  ['C/E', '032010', '032010', 2, 'open'],
  ['A/C#', 'x42220', '031110', 3, 'open', [2, 4, 2]],
  ['E/G#', '4x2400', '301400', 3, 'open'],
  ['D/A', 'x00232', '000132', 1, 'open'],
  ['Am/E', '002210', '002310', 1, 'open'],
  ['F/C', 'x33211', '034211', 3, 'barre', [1, 2, 1]],
  ['Em/D', 'xx0000', '000000', 1, 'open'],
  // ---- F family ----------------------------------------------------------------
  ['F', 'xx3211', '003211', 3, 'barre', [1, 2, 1]],
  ['F_barre', '133211', '134211', 4, 'barre', [1, 6, 1]],
  ['Fm', '133111', '134111', 4, 'barre', [1, 6, 1]],
  // ---- E-shape barre chords (root on string 6) ---------------------------------
  ['F#', '244322', '134211', 4, 'barre', [2, 6, 1]],
  ['F#m', '244222', '134111', 4, 'barre', [2, 6, 1]],
  ['Gm', '355333', '134111', 4, 'barre', [3, 6, 1]],
  ['G#m', '466444', '134111', 4, 'barre', [4, 6, 1]],
  ['Ab', '466544', '134211', 4, 'barre', [4, 6, 1]],
  // ---- A-shape barre chords (root on string 5) ---------------------------------
  ['Bb', 'x13331', '012341', 5, 'barre', [1, 5, 1]],
  ['Bbm', 'x13321', '013421', 4, 'barre', [1, 5, 1]],
  ['B', 'x24442', '012341', 5, 'barre', [2, 5, 1]],
  ['Bm', 'x24432', '013421', 4, 'barre', [2, 5, 1]],
  ['Cm', 'x35543', '013421', 4, 'barre', [3, 5, 1]],
  ['C#', 'x46664', '012341', 5, 'barre', [4, 5, 1]],
  ['C#m', 'x46654', '013421', 4, 'barre', [4, 5, 1]],
  ['Eb', 'x68886', '012341', 5, 'barre', [6, 5, 1]],
  // ---- power chords --------------------------------------------------------------
  ['E5', '022xxx', '012000', 1, 'power'],
  ['A5', 'x022xx', '001200', 1, 'power'],
  ['D5', 'xx023x', '000130', 1, 'power'],
  ['F5', '133xxx', '134000', 2, 'power'],
  ['F#5', '244xxx', '134000', 2, 'power'],
  ['G5', '355xxx', '134000', 2, 'power'],
  ['Bb5', 'x133xx', '013400', 2, 'power'],
  ['B5', 'x244xx', '013400', 2, 'power'],
  ['C5', 'x355xx', '013400', 2, 'power'],
];

export const CHORDS = Object.freeze(
  Object.fromEntries(CHORD_TABLE.map((row) => [row[0], defineChord(...row)])),
);

const ENHARMONIC = {
  'C#': 'Db', Db: 'C#', 'D#': 'Eb', Eb: 'D#', 'F#': 'Gb', Gb: 'F#', 'G#': 'Ab', Ab: 'G#', 'A#': 'Bb', Bb: 'A#',
  'E#': 'F', Fb: 'E', 'B#': 'C', Cb: 'B',
};

function respell(name) {
  const p = parseChordName(name);
  if (!p || !ENHARMONIC[p.root]) return null;
  return ENHARMONIC[p.root] + p.suffix + (p.bass ? '/' + p.bass : '') + (p.variant ? '_' + p.variant : '');
}

// Library shapes by what they are (root pitch class + suffix + bass pitch class + variant), so any
// spelling finds them: 'A#m', 'Bbm'; 'Gb', 'F#'; 'D/Gb', 'D/F#'.
const LIBRARY_INDEX = new Map();
function indexKey(p) {
  return `${noteToPc(p.root)}|${p.suffix}|${p.bass ? noteToPc(p.bass) : ''}|${p.variant || ''}`;
}
for (const key of Object.keys(CHORDS)) {
  const p = parseChordName(key);
  if (p && !LIBRARY_INDEX.has(indexKey(p))) LIBRARY_INDEX.set(indexKey(p), key);
}

/** The CHORDS key a chord name refers to ('A#m' → 'Bbm'), or null when the library has no such shape. */
export function libraryKey(name) {
  if (typeof name !== 'string') return null;
  if (Object.prototype.hasOwnProperty.call(CHORDS, name)) return name;
  const p = parseChordName(name);
  if (!p) return null;
  return LIBRARY_INDEX.get(indexKey(p)) || null;
}

// ---------------------------------------------------------------------------------------------
// Movable shapes: any chord name from a chord sheet gets a playable diagram
// ---------------------------------------------------------------------------------------------
//
// A template is a shape relative to the fret r of its root note. `o` are fret offsets from r for strings
// 6 → 1 (null = not played), `f` the fingers when it is held as a barre shape. At r = 0 the same shape is
// an open chord: the barre finger disappears and every other finger moves down one.
const X = null;
const MOVABLE = {
  maj: [{ s: 6, o: [0, 2, 2, 1, 0, 0], f: '134211', barre: [6, 1] }, { s: 5, o: [X, 0, 2, 2, 2, 0], f: '012341', barre: [5, 1] }, { s: 4, o: [X, X, 0, 2, 3, 2], f: '001243' }],
  min: [{ s: 6, o: [0, 2, 2, 0, 0, 0], f: '134111', barre: [6, 1] }, { s: 5, o: [X, 0, 2, 2, 1, 0], f: '013421', barre: [5, 1] }, { s: 4, o: [X, X, 0, 2, 3, 1], f: '001342' }],
  7: [{ s: 6, o: [0, 2, 0, 1, 0, 0], f: '131211', barre: [6, 1] }, { s: 5, o: [X, 0, 2, 0, 2, 0], f: '013141', barre: [5, 1] }, { s: 4, o: [X, X, 0, 2, 1, 2], f: '001324' }],
  m7: [{ s: 6, o: [0, 2, 0, 0, 0, 0], f: '131111', barre: [6, 1] }, { s: 5, o: [X, 0, 2, 0, 1, 0], f: '013121', barre: [5, 1] }, { s: 4, o: [X, X, 0, 2, 1, 1], f: '001322' }],
  maj7: [{ s: 6, o: [0, 2, 1, 1, 0, 0], f: '142311', barre: [6, 1] }, { s: 5, o: [X, 0, 2, 1, 2, 0], f: '013241', barre: [5, 1] }, { s: 4, o: [X, X, 0, 2, 2, 2], f: '001333' }],
  sus4: [{ s: 6, o: [0, 2, 2, 2, 0, 0], f: '123411', barre: [6, 1] }, { s: 5, o: [X, 0, 2, 2, 3, 0], f: '012341', barre: [5, 1] }, { s: 4, o: [X, X, 0, 2, 3, 3], f: '001234' }],
  sus2: [{ s: 6, o: [0, 2, 4, 4, 0, 0], f: '013400', openOnly: true }, { s: 5, o: [X, 0, 2, 2, 0, 0], f: '013411', barre: [5, 1] }, { s: 4, o: [X, X, 0, 2, 3, 0], f: '001341', barre: [4, 1] }],
  '7sus4': [{ s: 6, o: [0, 2, 0, 2, 0, 0], f: '131411', barre: [6, 1] }, { s: 5, o: [X, 0, 2, 0, 3, 0], f: '013141', barre: [5, 1] }],
  add9: [{ s: 4, o: [X, X, 0, 2, 5, 2], f: '000142', openOnly: true }],
  5: [{ s: 6, o: [0, 2, 2, X, X, X], f: '134000' }, { s: 5, o: [X, 0, 2, 2, X, X], f: '013400' }],
  6: [{ s: 5, o: [X, 0, 2, 2, 2, 2], f: '013333' }, { s: 6, o: [0, 2, 2, 1, 2, 0], f: '133241', barre: [6, 1] }, { s: 4, o: [X, X, 0, 2, 0, 2], f: '001314', barre: [4, 1] }],
  m6: [{ s: 6, o: [0, 2, 2, 0, 2, 0], f: '123141', barre: [6, 1] }, { s: 5, o: [X, 0, 2, 2, 1, 2], f: '002314', openOnly: true }, { s: 4, o: [X, X, 0, 2, 0, 1], f: '001312', barre: [4, 1] }],
  9: [{ s: 5, o: [X, 0, -1, 0, 0, 0], f: '021333', minR: 1 }, { s: 6, o: [0, 2, 0, 1, 0, 2], f: '131214', barre: [6, 1] }],
  dim: [{ s: 5, o: [X, 0, 1, 2, 1, X], f: '012430' }, { s: 6, o: [0, 1, 2, 0, X, X], f: '123100' }, { s: 4, o: [X, X, 0, 1, 3, 1], f: '001243' }],
  dim7: [{ s: 5, o: [X, 0, 1, -1, 1, X], f: '023140', minR: 1 }, { s: 5, o: [X, 0, 1, 2, 1, 2], f: '001213', openOnly: true }, { s: 6, o: [0, 1, 2, 0, 2, 0], f: '123141', barre: [6, 1] }, { s: 4, o: [X, X, 0, 1, 0, 1], f: '001324' }],
  m7b5: [{ s: 5, o: [X, 0, 1, 0, 1, X], f: '013240' }, { s: 4, o: [X, X, 0, 1, 1, 1], f: '001222' }],
  aug: [{ s: 5, o: [X, 0, -1, -2, -2, X], f: '032110', minR: 2 }, { s: 6, o: [0, 3, 2, 1, 1, X], f: '143220' }, { s: 4, o: [X, X, 0, 3, 3, 2], f: '001342' }],
};
// When a quality has no comfortable shape at some root, show the nearest chord a teacher would suggest.
const SIMPLER = { add9: 'sus2', 9: '7', 6: 'maj', m6: 'min', dim7: 'dim', m7b5: 'm7', aug: 'maj' };
const QUALITY_TO_SUFFIX = Object.fromEntries(Object.entries(SUFFIX_TO_QUALITY).map(([suffix, q]) => [q, suffix]));

function fromTemplate(tpl, rootPc) {
  let r = (rootPc - STANDARD_TUNING[6 - tpl.s] + 120) % 12;
  if (r < (tpl.minR || 0)) r += 12;
  if (tpl.openOnly && r !== 0) return null;
  const frets = tpl.o.map((off) => (off === null ? -1 : r + off));
  if (Math.max(...frets) > 14) return null;
  let fingers = [...tpl.f].map(Number);
  let barre = null;
  if (r === 0 || frets.includes(0)) {
    const hand = autoFinger(frets);
    if (!hand) return null;
    fingers = hand.fingers;
    barre = hand.barre;
  } else if (tpl.barre) {
    barre = [r, tpl.barre[0], tpl.barre[1], 1];
  }
  return { frets, fingers, barre, position: r };
}

/** Fingers (and a barre when needed) for an arbitrary set of frets, or null when a hand cannot hold it. */
function autoFinger(frets) {
  const held = [];
  frets.forEach((fret, i) => { if (fret > 0) held.push({ i, fret }); });
  const fingers = frets.map(() => 0);
  if (!held.length) return { fingers, barre: null };
  const lo = Math.min(...held.map((h) => h.fret));
  const hi = Math.max(...held.map((h) => h.fret));
  if (hi - lo > 3) return null;
  held.sort((a, b) => a.fret - b.fret || a.i - b.i);
  const assign = (list, first) => {
    let finger = first - 1;
    for (const h of list) {
      finger = Math.max(finger + 1, Math.min(4, first + (h.fret - list[0].fret)));
      if (finger > 4) return false;
      fingers[h.i] = finger;
    }
    return true;
  };
  if (held.length <= 4 && assign(held, 1)) return { fingers, barre: null };
  // More notes than fingers: lay finger 1 across the lowest fret.
  const atLo = held.filter((h) => h.fret === lo);
  const rest = held.filter((h) => h.fret !== lo);
  const from = Math.min(...atLo.map((h) => h.i));
  if (atLo.length < 2 || rest.length > 3) return null;
  for (let i = from; i < 6; i++) if (frets[i] === 0) return null; // an open string under the barre cannot ring
  fingers.fill(0);
  for (const h of atLo) fingers[h.i] = 1;
  if (rest.length && !assign(rest, Math.max(2, 1 + (rest[0].fret - lo)))) {
    let n = 1;
    for (const h of rest) fingers[h.i] = ++n;
  }
  return { fingers, barre: [lo, 6 - from, 1, 1] };
}

function basicShape(rootPc, quality) {
  const options = (MOVABLE[quality] || []).map((tpl) => fromTemplate(tpl, rootPc)).filter(Boolean);
  if (!options.length) return null;
  options.sort((a, b) => a.position - b.position);
  return options[0];
}

/** Put a different note in the bass of a shape. → { frets, fingers, barre } or null when it cannot be held. */
function withBass(base, bassPc) {
  const lowest = base.frets.findIndex((f) => f >= 0);
  if (lowest >= 0 && pcOf(STANDARD_TUNING[lowest] + base.frets[lowest]) === bassPc) return base;
  const fretted = base.frets.filter((f) => f > 0);
  const around = fretted.length ? Math.min(...fretted) : 0;
  let best = null;
  for (let i = 0; i <= 3; i++) {
    const open = (bassPc - STANDARD_TUNING[i] + 120) % 12;
    for (const [fret, skipNext] of [[open, false], [open + 12, false], [open, true], [open + 12, true]]) {
      if (fret > 12 || (fret > 0 && Math.abs(fret - around) > 4 && fretted.length)) continue;
      // skipNext: also try leaving out the string right above the new bass (x1x322 for F#/A#)
      const frets = base.frets.map((f, k) => (k < i ? -1 : k === i ? fret : skipNext && k === i + 1 ? -1 : f));
      if (frets.filter((f) => f >= 0).length < 3) continue;
      // every note above the new bass must sound higher than it
      const bassMidi = STANDARD_TUNING[i] + fret;
      if (frets.some((f, k) => k > i && f >= 0 && STANDARD_TUNING[k] + f <= bassMidi)) continue;
      const hand = autoFinger(frets);
      if (!hand) continue;
      const used = new Set(hand.fingers.filter(Boolean)).size;
      const held = frets.filter((f) => f > 0);
      const span = held.length ? Math.max(...held) - Math.min(...held) : 0;
      const cost = used + span + (hand.barre ? 1.5 : 0) + (skipNext ? 1 : 0) + (i >= 3 ? 3 : 0) - frets.filter((f) => f >= 0).length * 1.5;
      if (!best || cost < best.cost) best = { cost, frets, fingers: hand.fingers, barre: hand.barre };
    }
  }
  return best;
}

const GENERATED = new Map();

function buildChord(name) {
  const p = parseChordName(name);
  if (!p || p.variant) return undefined;
  const rootPc = noteToPc(p.root);
  let quality = p.quality;
  let simplified = null;
  let base = null;
  // The same chord without its bass note may be a library shape (C/Bb is C with a new bass).
  const plainKey = LIBRARY_INDEX.get(`${rootPc}|${p.suffix}||`);
  if (plainKey) {
    const lib = CHORDS[plainKey];
    base = { frets: [...lib.frets], fingers: [...lib.fingers], barre: lib.barre ? [lib.barre.fret, lib.barre.fromString, lib.barre.toString, lib.barre.finger] : null };
  } else {
    base = basicShape(rootPc, quality);
    while (!base && SIMPLER[quality]) {
      quality = SIMPLER[quality];
      simplified = p.root + QUALITY_TO_SUFFIX[quality];
      const key = LIBRARY_INDEX.get(`${rootPc}|${QUALITY_TO_SUFFIX[quality]}||`);
      if (key) {
        const lib = CHORDS[key];
        base = { frets: [...lib.frets], fingers: [...lib.fingers], barre: lib.barre ? [lib.barre.fret, lib.barre.fromString, lib.barre.toString, lib.barre.finger] : null };
      } else base = basicShape(rootPc, quality);
    }
  }
  if (!base) return undefined;
  if (p.bass) {
    const slashed = withBass(base, noteToPc(p.bass));
    if (slashed) base = slashed;
    else simplified = simplified || p.root + p.suffix;
  }
  const fretted = base.frets.filter((n) => n > 0);
  const maxFret = fretted.length ? Math.max(...fretted) : 0;
  const shape = {
    name,
    frets: base.frets,
    fingers: base.fingers,
    baseFret: maxFret > 4 ? Math.min(...fretted) : 1,
    quality: p.quality,
    root: p.root,
    difficulty: base.barre ? 4 : maxFret > 4 ? 3 : 2,
    category: base.barre ? 'barre' : p.quality === '5' ? 'power' : 'open',
    generated: true,
  };
  if (p.bass) shape.bass = p.bass;
  if (base.barre) shape.barre = { fret: base.barre[0], fromString: base.barre[1], toString: base.barre[2], finger: base.barre[3] ?? 1 };
  if (simplified) shape.simplified = simplified;
  return Object.freeze(shape);
}

/**
 * Look up a chord shape by name. Any spelling of a library chord finds it ('A#m' → Bbm). A chord the
 * library does not hold is built from a movable shape (E-shape or A-shape barre, or a shape with a new
 * bass note for slash chords) and marked `generated: true`; when the exact chord has no comfortable
 * shape the nearest simpler one is returned with `simplified: '<that chord>'`.
 * undefined only when the name is not a chord at all.
 */
export function getChord(name) {
  if (typeof name !== 'string') return undefined;
  const key = libraryKey(name);
  if (key) return CHORDS[key];
  if (GENERATED.has(name)) return GENERATED.get(name);
  const built = buildChord(name);
  if (GENERATED.size > 2000) GENERATED.clear();
  GENERATED.set(name, built);
  return built;
}

// What people write on chord sheets → the suffixes this app uses.
const SUFFIX_ALIASES = [
  [/^(maj|major|M)$/, ''], [/^(min|minor|mi|-)$/, 'm'], [/^(maj7|Maj7|M7|ma7|major7|Δ7?|maj9|M9|maj13)$/, 'maj7'],
  [/^(m7|min7|mi7|-7|m9|min9|m11|m13)$/, 'm7'], [/^(7|dom7|7#9|7b9|11|13|7#5|7b5)$/, '7'], [/^(9|dom9)$/, '9'],
  [/^(sus|sus4|4)$/, 'sus4'], [/^(sus2|2)$/, 'sus2'], [/^(7sus4|7sus|9sus4|11sus)$/, '7sus4'],
  [/^(add9|add2|\(add9\))$/, 'add9'], [/^(5|\(no3\))$/, '5'], [/^(dim|°|o)$/, 'dim'], [/^(dim7|°7|o7)$/, 'dim7'],
  [/^(aug|\+|\+5|#5)$/, 'aug'], [/^(m7b5|ø|ø7|min7b5|m7-5)$/, 'm7b5'], [/^(6|maj6|M6|69|6\/9)$/, '6'], [/^(m6|min6|-6)$/, 'm6'],
  [/^(madd9|m\(add9\)|msus2|mmaj7|m\(maj7\))$/, 'm'], [/^(sus4add9|7sus2)$/, 'sus4'],
];

/**
 * Read a chord the way it is written on a chord sheet and return this app's name for it:
 * 'Amin' → 'Am', 'CM7' → 'Cmaj7', 'Gsus' → 'Gsus4', 'F#m9' → 'F#m7', 'a' → 'A', 'bb' → 'Bb'.
 * → { name, exact } (exact false when the chord was simplified to a close relative), or null.
 */
export function normalizeChordName(input) {
  if (typeof input !== 'string') return null;
  const text = input.trim().replace(/[♯]/g, '#').replace(/[♭]/g, 'b').replace(/^\(|\)$/g, '');
  const m = /^([A-Ga-g])([#b]?)([^/]*)(?:\/([A-Ga-g][#b]?))?$/.exec(text);
  if (!m) return null;
  const root = m[1].toUpperCase() + m[2];
  let suffix = m[3].trim();
  let exact = true;
  if (SUFFIX_TO_QUALITY[suffix] === undefined) {
    const hit = SUFFIX_ALIASES.find(([re]) => re.test(suffix));
    if (!hit) return null;
    exact = /^(maj|major|M|min|minor|mi|-|M7|Maj7|ma7|major7|min7|mi7|-7|dom7|sus|4|2|7sus|add2|\(add9\)|°|o|°7|o7|\+|ø|ø7|min7b5|m7-5|maj6|M6|min6|-6|dom9)$/.test(suffix);
    suffix = hit[1];
  }
  let name = root + suffix;
  if (m[4]) {
    const bass = m[4].charAt(0).toUpperCase() + m[4].slice(1);
    if (noteToPc(bass) !== noteToPc(root)) name += '/' + bass;
  }
  return getChord(name) ? { name, exact } : null;
}

/** The sounding notes of a chord, low string first. Muted strings are left out. */
export function chordNotes(name, capo = 0) {
  const chord = getChord(name);
  if (!chord) return [];
  const notes = [];
  chord.frets.forEach((fret, idx) => {
    if (fret < 0) return;
    const string = 6 - idx;
    notes.push({ string, fret, midi: fretToMidi(string, fret, capo), finger: chord.fingers[idx] });
  });
  return notes;
}

/** Unique pitch classes that sound when the chord shape is played (ascending). */
export function chordPitchClasses(name, capo = 0) {
  const set = new Set(chordNotes(name, capo).map((n) => pcOf(n.midi)));
  return [...set].sort((a, b) => a - b);
}

const SHARP_NAMES = NOTE_NAMES;
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Preferred spelling of a chord root for each pitch class.
function rootNameFor(pc, quality, prefer) {
  if (prefer === 'flat') return FLAT_NAMES[pc];
  if (prefer === 'sharp') return SHARP_NAMES[pc];
  const minorLike = MINOR_LIKE.has(quality);
  switch (pc) {
    case 1: return 'C#';
    case 3: return minorLike ? 'D#' : 'Eb';
    case 6: return 'F#';
    case 8: return minorLike ? 'G#' : 'Ab';
    case 10: return quality === 'dim' ? 'A#' : 'Bb';
    default: return NOTE_NAMES[pc];
  }
}

/**
 * Transpose a chord name by a number of semitones: ('Am', 2) → 'Bm', ('D/F#', 2) → 'E/G#'.
 * Fingering variants ('F_barre', 'Em_easy') transpose to the plain chord name.
 * `prefer` ('flat' | 'sharp') forces one spelling for every root; see transposeChords for whole songs.
 * Unparseable names are returned unchanged.
 */
export function transposeChordName(name, semitones, prefer) {
  const p = parseChordName(name);
  if (!p) return name;
  const shift = ((Math.round(semitones) % 12) + 12) % 12;
  if (shift === 0 && !prefer) return name;
  const rootPc = (noteToPc(p.root) + shift) % 12;
  let out = rootNameFor(rootPc, p.quality, prefer) + p.suffix;
  if (p.bass) out += '/' + rootNameFor((noteToPc(p.bass) + shift) % 12, 'maj', prefer);
  if (!prefer && !Object.prototype.hasOwnProperty.call(CHORDS, out)) {
    const alt = respell(out);
    if (alt && Object.prototype.hasOwnProperty.call(CHORDS, alt)) out = alt;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Scales & keys
// ---------------------------------------------------------------------------------------------

export const SCALES = Object.freeze({
  major: [0, 2, 4, 5, 7, 9, 11],
  naturalMinor: [0, 2, 3, 5, 7, 8, 10],
  minorPentatonic: [0, 3, 5, 7, 10],
  majorPentatonic: [0, 2, 4, 7, 9],
  blues: [0, 3, 5, 6, 7, 10],
});

/**
 * Every position of a scale on the fretboard between two frets (inclusive).
 * Ordered string 6 → 1, then by fret. `degree` is the 1-based position in the scale.
 */
export function scaleFretboard(rootPc, scaleName, { fromFret = 0, toFret = 12 } = {}) {
  const intervals = SCALES[scaleName];
  if (!intervals) return [];
  const root = ((rootPc % 12) + 12) % 12;
  const out = [];
  for (let string = 6; string >= 1; string--) {
    for (let fret = fromFret; fret <= toFret; fret++) {
      const midi = fretToMidi(string, fret);
      const idx = intervals.indexOf((pcOf(midi) - root + 12) % 12);
      if (idx >= 0) out.push({ string, fret, midi, degree: idx + 1, isRoot: idx === 0 });
    }
  }
  return out;
}

const KEY_PATTERNS = {
  major: {
    intervals: SCALES.major,
    qualities: ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'],
    numerals: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'],
  },
  minor: {
    intervals: SCALES.naturalMinor,
    qualities: ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'],
    numerals: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'],
  },
};
const QUALITY_SUFFIX = { maj: '', min: 'm', dim: 'dim' };

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PCS = [0, 2, 4, 5, 7, 9, 11];

/** Spell a scale with one letter per degree from a tonic name: ('Ab', major) → Ab Bb C Db Eb F G. null if it needs double accidentals. */
function spellFrom(tonic, intervals) {
  const m = /^([A-G])([#b]?)$/.exec(tonic);
  if (!m) return null;
  const first = LETTERS.indexOf(m[1]);
  const tonicPc = noteToPc(tonic);
  const out = [];
  for (let i = 0; i < intervals.length; i++) {
    const letter = (first + i) % 7;
    const pc = (tonicPc + intervals[i]) % 12;
    let diff = (pc - LETTER_PCS[letter] + 12) % 12;
    if (diff > 6) diff -= 12;
    if (Math.abs(diff) > 1) return null;
    out.push(LETTERS[letter] + (diff === 1 ? '#' : diff === -1 ? 'b' : ''));
  }
  return out;
}

const accidentals = (names) => names.filter((n) => n.length > 1).length;

/**
 * The note names of a seven-note key, one letter per degree, in the spelling musicians use:
 * keyNoteNames('Ab') → Ab Bb C Db Eb F G; keyNoteNames('F', 'minor') → F G Ab Bb C Db Eb.
 * The tonic keeps the spelling it was given unless the other spelling is clearly simpler
 * (C# major is written as Db, G# major as Ab, Ab minor as G# minor).
 */
export function keyNoteNames(rootName, mode = 'major') {
  const pattern = KEY_PATTERNS[mode === 'minor' || mode === 'naturalMinor' ? 'minor' : 'major'];
  const m = /^([A-Ga-g])([#b]?)/.exec(String(rootName || '').trim());
  if (!m) return [];
  const given = m[1].toUpperCase() + m[2];
  const other = ENHARMONIC[given];
  const a = spellFrom(given, pattern.intervals);
  const b = other ? spellFrom(other, pattern.intervals) : null;
  if (a && b) return accidentals(b) < accidentals(a) ? b : a;
  return a || b || pattern.intervals.map((i) => NOTE_NAMES[(noteToPc(given) + i) % 12]);
}

/** Does music in this key use flats ('flat') or sharps ('sharp')? C major and A minor count as 'sharp'. */
export function keyAccidental(rootName, mode = 'major') {
  return keyNoteNames(rootName, mode).some((n) => n.endsWith('b')) ? 'flat' : 'sharp';
}

/** The seven chords of a key: chordsInKey('G') → [{numeral:'I', name:'G', quality:'maj'}, {numeral:'ii', name:'Am', …}, …] */
export function chordsInKey(rootName, mode = 'major') {
  const pattern = KEY_PATTERNS[mode === 'minor' || mode === 'naturalMinor' ? 'minor' : 'major'];
  if (noteToPc(rootName) < 0) return [];
  const names = keyNoteNames(rootName, mode);
  return pattern.intervals.map((interval, i) => {
    const quality = pattern.qualities[i];
    return { numeral: pattern.numerals[i], name: names[i] + QUALITY_SUFFIX[quality], quality };
  });
}

/**
 * The key a list of chords most likely belongs to: → { root, mode, accidental }.
 * Counts how many chords fit each major and minor key; the first chord breaks ties (songs usually start at home).
 */
export function guessKey(chords) {
  const parsed = (chords || []).map(parseChordName).filter(Boolean);
  if (!parsed.length) return { root: 'C', mode: 'major', accidental: 'sharp' };
  let best = null;
  for (let pc = 0; pc < 12; pc++) {
    for (const mode of ['major', 'minor']) {
      const pattern = KEY_PATTERNS[mode];
      let score = 0;
      parsed.forEach((c, idx) => {
        const rel = (noteToPc(c.root) - pc + 12) % 12;
        const degree = pattern.intervals.indexOf(rel);
        if (degree < 0) return;
        const minor = MINOR_LIKE.has(c.quality);
        const fits = (pattern.qualities[degree] === 'min' || pattern.qualities[degree] === 'dim') === minor;
        // a major V (or V7) in a minor key is normal
        const dominant = mode === 'minor' && degree === 4 && !minor;
        score += fits || dominant ? 1 : 0.4;
        if (idx === 0 && degree === 0 && fits) score += 1.25;
        if (idx === parsed.length - 1 && degree === 0 && fits) score += 0.5;
      });
      if (!best || score > best.score + 1e-9) best = { score, pc, mode };
    }
  }
  const root = keyNoteNames(FLAT_NAMES[best.pc], best.mode)[0];
  return { root, mode: best.mode, accidental: keyAccidental(root, best.mode) };
}

/** Transpose a whole chord list and spell every chord the way its new key does (all flats or all sharps). */
export function transposeChords(chords, semitones) {
  const list = Array.isArray(chords) ? chords : [];
  const moved = list.map((c) => transposeChordName(c, semitones));
  const key = guessKey(moved);
  return list.map((c) => (parseChordName(c) ? transposeChordName(c, semitones, key.accidental) : c));
}
