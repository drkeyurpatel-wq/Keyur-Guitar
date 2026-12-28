// Pure helpers of ui/diagrams.js (no DOM needed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chordLayout, strumSlots, chordLabel, wrapText, FIGURE_KINDS } from '../js/ui/diagrams.js';
import { CHORDS, getChord } from '../js/core/music.js';

test('chordLabel strips fingering variants', () => {
  assert.equal(chordLabel('F_barre'), 'F');
  assert.equal(chordLabel('D/F#'), 'D/F#');
  assert.equal(chordLabel(undefined), '');
});

test('chordLayout: open C has a muted string, two open strings and three numbered dots', () => {
  const lay = chordLayout(getChord('C'));
  assert.deepEqual(lay.muted, [0]);
  assert.deepEqual(lay.open, [3, 5]);
  assert.equal(lay.baseFret, 1);
  assert.equal(lay.rows, 4);
  assert.deepEqual(lay.dots.map((d) => [d.string, d.row, d.finger]), [[5, 3, 3], [4, 2, 2], [2, 1, 1]]);
  assert.equal(lay.barre, null);
});

test('chordLayout: barre chords fold the barre finger into one bar', () => {
  const lay = chordLayout(getChord('F_barre'));
  assert.deepEqual({ row: lay.barre.row, from: lay.barre.from, to: lay.barre.to }, { row: 1, from: 0, to: 5 });
  assert.deepEqual(lay.dots.filter((d) => !d.inBarre).map((d) => d.string), [5, 4, 3]);
});

test('chordLayout: every chord in the library fits inside its box', () => {
  for (const [name, shape] of Object.entries(CHORDS)) {
    const lay = chordLayout(shape);
    assert.ok(lay.rows >= 4 && lay.rows <= 6, `${name}: ${lay.rows} rows`);
    for (const d of lay.dots) assert.ok(d.row >= 1 && d.row <= lay.rows, `${name}: dot on row ${d.row}`);
    if (lay.barre) assert.ok(lay.barre.row >= 1 && lay.barre.row <= lay.rows, `${name}: barre row`);
    assert.equal(lay.dots.length + lay.open.length + lay.muted.length, 6, name);
  }
});

test('chordLayout tolerates a missing shape', () => {
  const lay = chordLayout(undefined);
  assert.equal(lay.muted.length, 6);
  assert.equal(lay.rows, 4);
});

test('strumSlots: counts for eighths, quarters, sixteenths and 3/4', () => {
  assert.equal(strumSlots('D-DU-UDU').map((s) => s.count).join(' '), '1 & 2 & 3 & 4 &');
  assert.equal(strumSlots('DDDD').map((s) => s.count).join(' '), '1 2 3 4');
  assert.equal(strumSlots('D-x-D-DUx-DU-UDU').map((s) => s.count).join(''), '1e&a2e&a3e&a4e&a');
  assert.equal(strumSlots('D-DUDU', 3).map((s) => s.count).join(' '), '1 & 2 & 3 &');
  assert.deepEqual(strumSlots('D-DU-UDU').map((s) => s.kind), ['down', 'rest', 'down', 'up', 'rest', 'up', 'down', 'up']);
});

test('strumSlots: a rest shows the direction the hand is travelling, muted shows a cross', () => {
  const slots = strumSlots('D-x-', 2); // eighth notes in a two-beat bar
  assert.deepEqual(slots.map((s) => s.arrow), ['↓', '↑', '✕', '↑']);
  assert.deepEqual(slots.map((s) => s.isBeat), [true, false, true, false]);
  assert.deepEqual(strumSlots('D-D-').map((s) => s.arrow), ['↓', '↓', '↓', '↓']); // quarter-note rests are still downs
  assert.deepEqual(strumSlots('', 4), []);
  assert.equal(strumSlots('DUDUD', 4).length, 5); // irregular length still renders
});

test('wrapText never splits words and respects the width', () => {
  const lines = wrapText('Press with the very tip of the finger right behind the fret', 20);
  assert.ok(lines.every((l) => l.length <= 20));
  assert.equal(lines.join(' '), 'Press with the very tip of the finger right behind the fret');
});

test('every lesson figure name has an illustration', () => {
  for (const k of ['anatomy', 'posture', 'fretting-hand', 'strumming-hand', 'pick-grip', 'fretboard', 'tab-explained', 'chord-diagram-explained']) {
    assert.ok(FIGURE_KINDS.includes(k), k);
  }
});
