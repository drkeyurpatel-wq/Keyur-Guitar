import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTE_NAMES, STANDARD_TUNING, STRING_NAMES, QUALITY_INTERVALS, CHORDS, SCALES,
  midiToFreq, freqToMidi, midiToName, pcOf, centsOff, fretToMidi, noteToPc,
  parseChordName, theoreticalPitchClasses, getChord, chordNotes, chordPitchClasses,
  transposeChordName, scaleFretboard, chordsInKey, normalizeChordName, keyNoteNames, keyAccidental, transposeChords, guessKey,
} from '../js/core/music.js';

const sorted = (a) => [...a].sort((x, y) => x - y);
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('constants follow the string 6 → 1 convention', () => {
  assert.deepEqual(STANDARD_TUNING, [40, 45, 50, 55, 59, 64]);
  assert.deepEqual(STRING_NAMES, ['E', 'A', 'D', 'G', 'B', 'e']);
  assert.equal(NOTE_NAMES.length, 12);
  assert.deepEqual(STANDARD_TUNING.map(midiToName), ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']);
});

test('pitch conversions', () => {
  near(midiToFreq(69), 440);
  near(midiToFreq(57), 220);
  near(midiToFreq(40), 82.4068892, 1e-4);
  near(midiToFreq(69, 432), 432);
  near(freqToMidi(440), 69);
  near(freqToMidi(82.4068892), 40, 1e-5);
  near(freqToMidi(432, 432), 69);
  for (let m = 30; m < 90; m++) near(freqToMidi(midiToFreq(m)), m);
  assert.equal(midiToName(60), 'C4');
  assert.equal(midiToName(61), 'C#4');
  assert.equal(midiToName(40), 'E2');
  assert.equal(pcOf(40), 4);
  assert.equal(pcOf(-1), 11);
  assert.equal(pcOf(59.6), 0);
});

test('centsOff is positive when sharp and negative when flat', () => {
  near(centsOff(440, 69), 0);
  near(centsOff(midiToFreq(70), 69), 100, 1e-6);
  assert.ok(centsOff(445, 69) > 0);
  assert.ok(centsOff(435, 69) < 0);
  near(centsOff(432, 69, 432), 0);
});

test('fretToMidi', () => {
  assert.equal(fretToMidi(6, 0), 40);
  assert.equal(fretToMidi(1, 0), 64);
  assert.equal(fretToMidi(5, 3), 48); // C3
  assert.equal(fretToMidi(2, 1), 60); // middle C
  assert.equal(fretToMidi(6, 5), fretToMidi(5, 0)); // 5th-fret tuning check
  assert.equal(fretToMidi(3, 4), fretToMidi(2, 0)); // the G string is the odd one out
  assert.equal(fretToMidi(1, 0, 2), 66);
  assert.throws(() => fretToMidi(0, 0), RangeError);
  assert.throws(() => fretToMidi(7, 0), RangeError);
});

test('noteToPc understands sharps and flats', () => {
  assert.equal(noteToPc('C'), 0);
  assert.equal(noteToPc('F#'), 6);
  assert.equal(noteToPc('Bb'), 10);
  assert.equal(noteToPc('Eb'), 3);
  assert.equal(noteToPc('H'), -1);
  assert.equal(noteToPc(null), -1);
});

test('parseChordName', () => {
  assert.deepEqual(parseChordName('F#m7'), { root: 'F#', suffix: 'm7', quality: 'm7', bass: null, variant: null });
  assert.deepEqual(parseChordName('D/F#'), { root: 'D', suffix: '', quality: 'maj', bass: 'F#', variant: null });
  assert.deepEqual(parseChordName('F_barre'), { root: 'F', suffix: '', quality: 'maj', bass: null, variant: 'barre' });
  assert.equal(parseChordName('Hm'), null);
  assert.equal(parseChordName('Cwat'), null);
  assert.equal(parseChordName(42), null);
});

test('the chord database contains every chord the course needs', () => {
  const required = [
    'E', 'A', 'D', 'G', 'C', 'Em', 'Am', 'Dm', 'E7', 'A7', 'D7', 'B7', 'G7', 'C7',
    'Emaj7', 'Amaj7', 'Dmaj7', 'Cmaj7', 'Fmaj7', 'Em7', 'Am7', 'Dm7',
    'Asus2', 'Asus4', 'Dsus2', 'Dsus4', 'Esus4', 'Cadd9', 'G/B', 'D/F#',
    'F', 'F_barre', 'Bm', 'B', 'F#m', 'F#', 'Gm', 'Cm', 'C#m', 'Bb', 'Bbm',
    'E5', 'A5', 'D5', 'G5', 'C5', 'F5', 'B5',
  ];
  for (const name of required) assert.ok(CHORDS[name], `missing chord ${name}`);
});

test('every chord shape is well-formed', () => {
  for (const [key, c] of Object.entries(CHORDS)) {
    assert.equal(c.name, key);
    assert.equal(c.frets.length, 6, `${key} frets`);
    assert.equal(c.fingers.length, 6, `${key} fingers`);
    assert.ok(QUALITY_INTERVALS[c.quality], `${key} quality ${c.quality}`);
    assert.ok(noteToPc(c.root) >= 0, `${key} root`);
    assert.ok(Number.isInteger(c.difficulty) && c.difficulty >= 1 && c.difficulty <= 5, `${key} difficulty`);
    assert.ok(['open', 'easy', 'barre', 'power'].includes(c.category), `${key} category`);
    assert.ok(Number.isInteger(c.baseFret) && c.baseFret >= 1, `${key} baseFret`);
    assert.ok(c.frets.filter((f) => f >= 0).length >= 2, `${key} needs at least two sounding strings`);

    c.frets.forEach((fret, i) => {
      const finger = c.fingers[i];
      assert.ok(Number.isInteger(fret) && fret >= -1 && fret <= 15, `${key} fret ${fret}`);
      assert.ok(Number.isInteger(finger) && finger >= 0 && finger <= 4, `${key} finger ${finger}`);
      if (fret <= 0) assert.equal(finger, 0, `${key}: open/muted string ${6 - i} must have no finger`);
      else assert.ok(finger >= 1, `${key}: fretted string ${6 - i} needs a finger`);
    });

    // Muted strings may only be at the edges of the shape, except a single inner mute the fretting hand damps (Gsus4).
    const fretted = c.frets.filter((f) => f > 0);
    if (fretted.length) {
      const span = Math.max(...fretted) - Math.min(...fretted);
      assert.ok(span <= 3, `${key}: a ${span}-fret stretch is not playable for a beginner`);
      assert.ok(Math.max(...fretted) - c.baseFret <= 4, `${key}: shape does not fit a 5-fret diagram from baseFret`);
      assert.ok(Math.min(...fretted) >= c.baseFret, `${key}: baseFret is above the lowest fretted note`);
    }
  }
});

test('fingerings are physically sensible', () => {
  for (const [key, c] of Object.entries(CHORDS)) {
    const used = [];
    c.frets.forEach((fret, i) => {
      if (fret > 0) used.push({ string: 6 - i, fret, finger: c.fingers[i] });
    });
    // A lower-numbered finger never sits on a higher fret than a higher-numbered finger.
    for (const a of used) {
      for (const b of used) {
        if (a.finger < b.finger) assert.ok(a.fret <= b.fret, `${key}: finger ${a.finger} (fret ${a.fret}) is above finger ${b.finger} (fret ${b.fret})`);
      }
    }
    // One finger holds several strings only as a declared barre.
    const byFinger = new Map();
    for (const u of used) byFinger.set(u.finger, [...(byFinger.get(u.finger) || []), u]);
    for (const [finger, spots] of byFinger) {
      if (spots.length < 2) continue;
      assert.ok(c.barre, `${key}: finger ${finger} is on ${spots.length} strings but no barre is declared`);
      assert.equal(finger, c.barre.finger, `${key}: only the barre finger may hold several strings`);
      for (const s of spots) assert.equal(s.fret, c.barre.fret, `${key}: barre finger off the barre fret`);
    }
    if (c.barre) {
      const { fret, fromString, toString, finger } = c.barre;
      assert.ok(fromString > toString && fromString <= 6 && toString >= 1, `${key}: barre runs from a lower to a higher string`);
      assert.ok(finger >= 1 && finger <= 4);
      const held = used.filter((u) => u.finger === finger);
      assert.ok(held.length >= 2, `${key}: a barre holds at least two strings`);
      for (const h of held) assert.ok(h.string <= fromString && h.string >= toString, `${key}: barre finger outside the barre`);
      for (let s = fromString; s >= toString; s--) {
        const f = c.frets[6 - s];
        assert.ok(f >= fret, `${key}: string ${s} under the barre cannot sound below fret ${fret}`);
      }
      assert.equal(c.frets[6 - fromString], fret, `${key}: barre must start on a string it actually frets`);
      assert.equal(c.frets[6 - toString], fret, `${key}: barre must end on a string it actually frets`);
    }
  }
});

test('every chord shape sounds exactly the pitch classes of its chord', () => {
  // The standard open C7 (x32310) leaves out the fifth (G), as every chord book does. It is the only
  // shape allowed to omit a chord tone, and the only tone it may omit is the fifth.
  const MAY_OMIT_FIFTH = ['C7'];
  for (const key of Object.keys(CHORDS)) {
    const expected = sorted(theoreticalPitchClasses(key));
    const actual = chordPitchClasses(key);
    const names = (pcs) => pcs.map((p) => NOTE_NAMES[p]).join(' ');
    assert.ok(expected.length >= 2, `${key}: no theory`);
    for (const pc of actual) assert.ok(expected.includes(pc), `${key} sounds ${NOTE_NAMES[pc]}, which is not in the chord (${names(expected)})`);
    const missing = expected.filter((pc) => !actual.includes(pc));
    if (MAY_OMIT_FIFTH.includes(key)) {
      const fifth = (noteToPc(CHORDS[key].root) + 7) % 12;
      assert.deepEqual(missing, [fifth], `${key} may only omit its fifth`);
    } else {
      assert.deepEqual(missing, [], `${key} sounds ${names(actual)} but is missing ${names(missing)}`);
    }
  }
});

test('the lowest note is the root (or the named bass of a slash chord)', () => {
  for (const [key, c] of Object.entries(CHORDS)) {
    if (c.category === 'easy') continue; // partial top-string shapes for first lessons
    const lowest = chordNotes(key)[0];
    const expected = noteToPc(c.bass ?? c.root);
    assert.equal(pcOf(lowest.midi), expected, `${key}: lowest note is ${midiToName(lowest.midi)}`);
  }
});

test('known shapes sound the known notes', () => {
  const midis = (name) => chordNotes(name).map((n) => n.midi);
  assert.deepEqual(midis('E'), [40, 47, 52, 56, 59, 64]);
  assert.deepEqual(midis('Em'), [40, 47, 52, 55, 59, 64]);
  assert.deepEqual(midis('A'), [45, 52, 57, 61, 64]);
  assert.deepEqual(midis('Am'), [45, 52, 57, 60, 64]);
  assert.deepEqual(midis('D'), [50, 57, 62, 66]);
  assert.deepEqual(midis('Dm'), [50, 57, 62, 65]);
  assert.deepEqual(midis('G'), [43, 47, 50, 55, 59, 67]);
  assert.deepEqual(midis('C'), [48, 52, 55, 60, 64]);
  assert.deepEqual(midis('F'), [53, 57, 60, 65]);
  assert.deepEqual(midis('F_barre'), [41, 48, 53, 57, 60, 65]);
  assert.deepEqual(midis('Bm'), [47, 54, 59, 62, 66]);
  assert.deepEqual(midis('B7'), [47, 51, 57, 59, 66]);
  assert.deepEqual(midis('E5'), [40, 47, 52]);
  assert.deepEqual(CHORDS.C.frets, [-1, 3, 2, 0, 1, 0]);
  assert.deepEqual(CHORDS.C.fingers, [0, 3, 2, 0, 1, 0]);
  assert.deepEqual(CHORDS.G.frets, [3, 2, 0, 0, 0, 3]);
  assert.deepEqual(CHORDS.D.fingers, [0, 0, 0, 1, 3, 2]);
  assert.deepEqual(CHORDS.F_barre.barre, { fret: 1, fromString: 6, toString: 1, finger: 1 });
  assert.equal(CHORDS['C#m'].baseFret, 4);
  assert.equal(CHORDS.Eb.baseFret, 6);
  assert.equal(CHORDS.B.baseFret, 1);
});

test('chordNotes / chordPitchClasses', () => {
  const am = chordNotes('Am');
  assert.deepEqual(am.map((n) => n.string), [5, 4, 3, 2, 1]);
  assert.deepEqual(am[3], { string: 2, fret: 1, midi: 60, finger: 1 });
  assert.deepEqual(chordPitchClasses('Am'), [0, 4, 9]);
  assert.deepEqual(chordPitchClasses('G7'), [2, 5, 7, 11]);
  // A capo raises every string, so shapes sound higher: Am shape with capo 2 sounds Bm.
  assert.deepEqual(chordPitchClasses('Am', 2), sorted(theoreticalPitchClasses('Bm')));
  assert.deepEqual(chordNotes('Am', 2).map((n) => n.midi), am.map((n) => n.midi + 2));
  assert.deepEqual(chordNotes('Nope'), []);
  assert.deepEqual(chordPitchClasses('Nope'), []);
});

test('getChord accepts enharmonic spellings and rejects junk', () => {
  assert.equal(getChord('Em'), CHORDS.Em);
  assert.equal(getChord('A#'), CHORDS.Bb);
  assert.equal(getChord('A#m'), CHORDS.Bbm);
  assert.equal(getChord('Gb'), CHORDS['F#']);
  assert.equal(getChord('Dbm'), CHORDS['C#m']);
  assert.equal(getChord('Abm'), CHORDS['G#m']);
  assert.equal(getChord('G#'), CHORDS.Ab);
  assert.equal(getChord('D#'), CHORDS.Eb);
  assert.equal(getChord('Xyz'), undefined);
  assert.equal(getChord('toString'), undefined);
  assert.equal(getChord(undefined), undefined);
});

test('transposeChordName', () => {
  assert.equal(transposeChordName('Am', 2), 'Bm');
  assert.equal(transposeChordName('G', 2), 'A');
  assert.equal(transposeChordName('G', -2), 'F');
  assert.equal(transposeChordName('C', 12), 'C');
  assert.equal(transposeChordName('A', 1), 'Bb');
  assert.equal(transposeChordName('Am', 1), 'Bbm');
  assert.equal(transposeChordName('Em', 2), 'F#m');
  assert.equal(transposeChordName('E7', 5), 'A7');
  assert.equal(transposeChordName('Cmaj7', 5), 'Fmaj7');
  assert.equal(transposeChordName('G', 1), 'Ab');
  assert.equal(transposeChordName('Gm', 1), 'G#m');
  assert.equal(transposeChordName('D/F#', -2), 'C/E');
  assert.equal(transposeChordName('F_barre', 2), 'G');
  assert.equal(transposeChordName('Am', 0), 'Am');
  assert.equal(transposeChordName('???', 3), '???');
  // Transposing up then down returns to a chord with the same notes.
  for (const key of Object.keys(CHORDS)) {
    if (key.includes('_')) continue;
    for (const n of [1, 2, 5, 7]) {
      const back = transposeChordName(transposeChordName(key, n), -n);
      assert.deepEqual(sorted(theoreticalPitchClasses(back)), sorted(theoreticalPitchClasses(key)), `${key} ±${n}`);
    }
  }
  // A capo-style transposition keeps the sounding pitch classes consistent with theory.
  assert.deepEqual(sorted(theoreticalPitchClasses(transposeChordName('Em', 3))), chordPitchClasses('Em', 3));
});

test('scales', () => {
  assert.deepEqual(SCALES.major, [0, 2, 4, 5, 7, 9, 11]);
  assert.deepEqual(SCALES.naturalMinor, [0, 2, 3, 5, 7, 8, 10]);
  assert.deepEqual(SCALES.minorPentatonic, [0, 3, 5, 7, 10]);
  assert.deepEqual(SCALES.majorPentatonic, [0, 2, 4, 7, 9]);
  assert.deepEqual(SCALES.blues, [0, 3, 5, 6, 7, 10]);
});

test('scaleFretboard: A minor pentatonic box 1', () => {
  const box = scaleFretboard(9, 'minorPentatonic', { fromFret: 5, toFret: 8 });
  const shape = {};
  for (const p of box) (shape[p.string] ||= []).push(p.fret);
  assert.deepEqual(shape, { 6: [5, 8], 5: [5, 7], 4: [5, 7], 3: [5, 7], 2: [5, 8], 1: [5, 8] });
  assert.equal(box[0].string, 6);
  assert.deepEqual(box.filter((p) => p.isRoot).map((p) => [p.string, p.fret]), [[6, 5], [4, 7], [1, 5]]);
  for (const p of box) {
    assert.equal(p.midi, fretToMidi(p.string, p.fret));
    assert.equal(p.isRoot, p.degree === 1);
    assert.ok(p.degree >= 1 && p.degree <= 5);
  }
  // C major in open position contains only natural notes.
  for (const p of scaleFretboard(0, 'major', { fromFret: 0, toFret: 3 })) assert.ok(!NOTE_NAMES[pcOf(p.midi)].includes('#'));
  assert.equal(scaleFretboard(0, 'major').filter((p) => p.string === 6).length, 8); // E F G A B C D E
  assert.deepEqual(scaleFretboard(0, 'nonsense'), []);
});

test('chordsInKey', () => {
  const names = (root, mode) => chordsInKey(root, mode).map((c) => c.name);
  assert.deepEqual(names('C'), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']);
  assert.deepEqual(names('G'), ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#dim']);
  assert.deepEqual(names('D'), ['D', 'Em', 'F#m', 'G', 'A', 'Bm', 'C#dim']);
  assert.deepEqual(names('A'), ['A', 'Bm', 'C#m', 'D', 'E', 'F#m', 'G#dim']);
  assert.deepEqual(names('E'), ['E', 'F#m', 'G#m', 'A', 'B', 'C#m', 'D#dim']);
  assert.deepEqual(names('F'), ['F', 'Gm', 'Am', 'Bb', 'C', 'Dm', 'Edim']);
  assert.deepEqual(names('A', 'minor'), ['Am', 'Bdim', 'C', 'Dm', 'Em', 'F', 'G']);
  assert.deepEqual(names('E', 'minor'), ['Em', 'F#dim', 'G', 'Am', 'Bm', 'C', 'D']);
  assert.deepEqual(chordsInKey('C').map((c) => c.numeral), ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
  assert.deepEqual(chordsInKey('A', 'minor').map((c) => c.numeral), ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']);
  assert.deepEqual(chordsInKey('Q'), []);
  // The I, IV, V, ii, iii and vi chords of the beginner keys are all playable from the database.
  for (const key of ['C', 'G', 'D', 'A', 'E']) {
    for (const c of chordsInKey(key).slice(0, 6)) assert.ok(getChord(c.name), `${c.name} (key of ${key}) has no shape`);
  }
});

// ---------------------------------------------------------------------------------------------
// Chords the library does not hold: movable shapes, slash chords, chord-sheet spellings, key spelling
// ---------------------------------------------------------------------------------------------

test('any chord name from a chord sheet resolves to a playable shape with the right notes', () => {
  const roots = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];
  const suffixes = ['', 'm', '7', 'maj7', 'm7', 'sus2', 'sus4', '7sus4', 'add9', '5', 'dim', '6', 'm6', '9', 'dim7', 'aug', 'm7b5'];
  let generated = 0;
  for (const root of roots) {
    for (const suffix of suffixes) {
      const name = root + suffix;
      const c = getChord(name);
      assert.ok(c, `${name} has no shape`);
      if (c.generated) generated++;
      const fretted = c.frets.filter((f) => f > 0);
      if (fretted.length) assert.ok(Math.max(...fretted) - Math.min(...fretted) <= 3, `${name}: stretch too wide (${c.frets})`);
      assert.ok(c.frets.filter((f) => f >= 0).length >= 3 || c.quality === '5', `${name}: fewer than three strings`);
      c.frets.forEach((fret, i) => {
        if (fret <= 0) assert.equal(c.fingers[i], 0, `${name}: finger on an open or muted string`);
        else assert.ok(c.fingers[i] >= 1 && c.fingers[i] <= 4, `${name}: fretted string without a finger`);
      });
      // the notes that sound belong to the chord that is shown (the named one, or the simpler one it stands for)
      const shown = c.simplified || name;
      const want = new Set(theoreticalPitchClasses(shown));
      const got = chordPitchClasses(name);
      for (const pc of got) assert.ok(want.has(pc), `${name} (as ${shown}): sounds a note outside the chord (${c.frets})`);
      const lowest = chordNotes(name)[0];
      assert.equal(pcOf(lowest.midi), noteToPc(root), `${name}: lowest note is not the root`);
      // root and third (or the note replacing it) are present
      assert.ok(got.length >= Math.min(3, want.size) || c.quality === '5', `${name}: too few different notes`);
    }
  }
  assert.ok(generated > 100);
  // the chords the reviewers could not enter
  for (const name of ['F#7', 'Gm7', 'Bb7', 'D#m', 'Ebm', 'E/G#', 'Eb7', 'C#7', 'G#7', 'E7sus4', 'Aadd9', 'Dadd9', 'Csus2', 'Gsus2', 'A/C#', 'C/E']) {
    assert.ok(getChord(name), name);
    assert.ok(!getChord(name).simplified, `${name} should be exact`);
  }
  assert.equal(getChord('Qm'), undefined);
  assert.equal(getChord('F_nonsense'), undefined);
});

test('slash chords put the named note in the bass', () => {
  for (const name of ['D/F#', 'G/B', 'C/G', 'Am/G', 'C/E', 'A/C#', 'E/G#', 'D/A', 'F/C', 'C/Bb', 'Bm/A', 'G/F#', 'D/C', 'Am/F#', 'Em/G', 'F/A', 'Bb/D', 'F#/A#', 'Gm/Bb', 'Cm/Eb', 'A/G', 'Dm/C', 'E/B']) {
    const c = getChord(name);
    assert.ok(c, name);
    if (c.simplified) continue;
    assert.equal(pcOf(chordNotes(name)[0].midi), noteToPc(name.split('/')[1]), `${name}: bass`);
    const want = new Set(theoreticalPitchClasses(name));
    for (const pc of chordPitchClasses(name)) assert.ok(want.has(pc), `${name}: foreign note`);
  }
  // D/F# is taught with string 5 silent
  assert.deepEqual(getChord('D/F#').frets, [2, -1, 0, 2, 3, 2]);
});

test('normalizeChordName reads chord-sheet spellings', () => {
  const cases = { Amin: 'Am', CM7: 'Cmaj7', Gsus: 'Gsus4', a: 'A', bb: 'Bb', 'C°': 'Cdim', 'D+': 'Daug', A2: 'Asus2', 'G/g': 'G', 'Am7/G': 'Am7/G', 'F♯m': 'F#m', 'B♭': 'Bb' };
  for (const [input, want] of Object.entries(cases)) assert.deepEqual(normalizeChordName(input), { name: want, exact: true }, input);
  assert.deepEqual(normalizeChordName('F#m9'), { name: 'F#m7', exact: false });
  assert.deepEqual(normalizeChordName('Dmaj9'), { name: 'Dmaj7', exact: false });
  for (const junk of ['H7', 'N.C.', 'Chorus', 'Verse', '', 'x4', 'the']) assert.equal(normalizeChordName(junk), null, junk);
});

test('key families are spelled with one letter per degree', () => {
  const names = (k, m) => chordsInKey(k, m).map((c) => c.name).join(' ');
  assert.equal(names('Ab'), 'Ab Bbm Cm Db Eb Fm Gdim');
  assert.equal(names('F#'), 'F# G#m A#m B C# D#m E#dim');
  assert.equal(names('Db'), 'Db Ebm Fm Gb Ab Bbm Cdim');
  assert.equal(names('C#'), 'Db Ebm Fm Gb Ab Bbm Cdim'); // seven sharps is written as five flats
  assert.equal(names('F', 'minor'), 'Fm Gdim Ab Bbm Cm Db Eb');
  assert.equal(names('Bb', 'minor'), 'Bbm Cdim Db Ebm Fm Gb Ab');
  assert.equal(names('Ab', 'minor'), 'G#m A#dim B C#m D#m E F#');
  assert.equal(names('G'), 'G Am Bm C D Em F#dim');
  assert.equal(names('E', 'minor'), 'Em F#dim G Am Bm C D');
  // every chord of every key has a diagram
  for (const k of ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
    for (const m of ['major', 'minor']) for (const c of chordsInKey(k, m)) assert.ok(getChord(c.name), `${k} ${m}: ${c.name}`);
  }
  assert.deepEqual(keyNoteNames('Eb'), ['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D']);
  assert.equal(keyAccidental('F'), 'flat');
  assert.equal(keyAccidental('D'), 'sharp');
});

test('transposeChords spells a whole song one way', () => {
  assert.deepEqual(transposeChords(['G', 'C', 'D', 'Em'], 1), ['Ab', 'Db', 'Eb', 'Fm']);
  assert.deepEqual(transposeChords(['A', 'D', 'E'], 2), ['B', 'E', 'F#']);
  assert.deepEqual(transposeChords(['Am', 'F', 'C', 'G'], 1), ['Bbm', 'Gb', 'Db', 'Ab']);
  assert.deepEqual(transposeChords(['G', 'D/F#', 'Em'], 0), ['G', 'D/F#', 'Em']);
  assert.deepEqual(guessKey(['Am', 'Dm', 'E7', 'Am']), { root: 'A', mode: 'minor', accidental: 'sharp' });
  assert.equal(guessKey(['G', 'Em', 'C', 'D']).root, 'G');
});
