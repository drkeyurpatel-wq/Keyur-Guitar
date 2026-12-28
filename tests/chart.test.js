import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expandChart, validateChart, beatsToSeconds, secondsToBeats } from '../js/core/chart.js';

const base = { id: 't', title: 'Test' };

test('time conversions', () => {
  assert.equal(beatsToSeconds(4, 120), 2);
  assert.equal(beatsToSeconds(1, 60), 1);
  assert.equal(secondsToBeats(2, 120), 4);
  assert.ok(Math.abs(secondsToBeats(beatsToSeconds(7.25, 93), 93) - 7.25) < 1e-9);
});

test('chords chart: the classic D-DU-UDU pattern', () => {
  const c = expandChart({ ...base, bpm: 90, kind: 'chords', bars: ['G', 'C'], pattern: 'D-DU-UDU' });
  assert.equal(c.normalized, true);
  assert.equal(c.kind, 'chords');
  assert.equal(c.bpm, 90);
  assert.equal(c.beatsPerBar, 4);
  assert.equal(c.capo, 0);
  assert.equal(c.totalBeats, 8);
  assert.deepEqual(c.chordsUsed, ['G', 'C']);
  assert.equal(c.events.length, 12);
  const bar0 = c.events.slice(0, 6);
  assert.deepEqual(bar0.map((e) => e.t), [0, 1, 1.5, 2.5, 3, 3.5]);
  assert.deepEqual(bar0.map((e) => e.dir), ['D', 'D', 'U', 'U', 'D', 'U']);
  assert.deepEqual(bar0.map((e) => e.dur), [1, 0.5, 1, 0.5, 0.5, 0.5]);
  assert.ok(bar0.every((e) => e.type === 'strum' && e.chord === 'G' && e.bar === 0 && e.muted === false));
  assert.ok(c.events.slice(6).every((e) => e.chord === 'C' && e.bar === 1));
  assert.equal(c.events[6].t, 4);
  assert.deepEqual(c.events.map((e) => e.i), [...Array(12).keys()]);
});

test('chords chart: split bars, default pattern, muted strums, repeats and rests', () => {
  const split = expandChart({ ...base, kind: 'chords', bars: [['C', 'D']], pattern: 'D-DU-UDU' });
  assert.deepEqual(split.events.map((e) => e.chord), ['C', 'C', 'C', 'D', 'D', 'D']);

  const three = expandChart({ ...base, kind: 'chords', bars: [['C', 'G', 'Am']], pattern: 'DDDDDD' });
  assert.deepEqual(three.events.map((e) => e.chord), ['C', 'C', 'G', 'G', 'Am', 'Am']);

  const dflt = expandChart({ ...base, kind: 'chords', bars: ['Em'] });
  assert.deepEqual(dflt.events.map((e) => [e.t, e.dir, e.dur]), [[0, 'D', 1], [1, 'D', 1], [2, 'D', 1], [3, 'D', 1]]);

  const waltz = expandChart({ ...base, beatsPerBar: 3, kind: 'chords', bars: ['G', 'D'], pattern: 'D-DUDU' });
  assert.equal(waltz.totalBeats, 6);
  assert.deepEqual(waltz.events.slice(0, 5).map((e) => e.t), [0, 1, 1.5, 2, 2.5]);
  assert.equal(waltz.events[5].t, 3);
  assert.equal(waltz.events[5].bar, 1);

  const muted = expandChart({ ...base, kind: 'chords', bars: ['Em'], pattern: 'DxUx' });
  assert.deepEqual(muted.events.map((e) => e.muted), [false, true, false, true]);
  assert.ok(muted.events.every((e) => e.dir === 'D' || e.dir === 'U'));

  const sixteenths = expandChart({ ...base, kind: 'chords', bars: ['A'], pattern: 'D-DUDUDUD-DUDUDU' });
  assert.equal(sixteenths.events[1].t, 0.5);
  assert.equal(sixteenths.events[2].t, 0.75);

  const rep = expandChart({ ...base, kind: 'chords', bars: ['G', null, 'D'], pattern: 'D---', repeat: 2 });
  assert.equal(rep.totalBeats, 24);
  assert.deepEqual(rep.events.map((e) => [e.t, e.bar, e.chord]), [[0, 0, 'G'], [8, 2, 'D'], [12, 3, 'G'], [20, 5, 'D']]);
  assert.equal(rep.events[0].dur, 4);

  const own = expandChart({ ...base, kind: 'chords', bars: ['G', { chord: 'C', pattern: 'D---' }, { chords: ['D', 'G'], pattern: 'D-D-' }], pattern: 'DDDD' });
  assert.deepEqual(own.events.map((e) => e.chord), ['G', 'G', 'G', 'G', 'C', 'D', 'G']);
  assert.equal(own.events[4].dur, 4);
});

test('notes chart', () => {
  const c = expandChart({ ...base, kind: 'notes', notes: [[1, 0, 1], [1, 1, 1], ['r', 1], [2, 3, 2], [6, 0, 0.5]] });
  assert.equal(c.kind, 'notes');
  assert.deepEqual(c.events.map((e) => [e.t, e.dur, e.bar, e.string, e.fret, e.midi]), [
    [0, 1, 0, 1, 0, 64],
    [1, 1, 0, 1, 1, 65],
    [3, 2, 0, 2, 3, 62],
    [5, 0.5, 1, 6, 0, 40],
  ]);
  assert.ok(c.events.every((e) => e.type === 'note'));
  assert.equal(c.totalBeats, 8); // 5.5 beats rounds up to two whole bars
  assert.deepEqual(c.chordsUsed, []);

  const capo = expandChart({ ...base, capo: 2, kind: 'notes', notes: [[1, 0, 1]] });
  assert.equal(capo.events[0].midi, 66);
  assert.equal(capo.totalBeats, 4);

  const rep = expandChart({ ...base, kind: 'notes', notes: [[3, 0, 2], [3, 2, 2]], repeat: 3 });
  assert.equal(rep.totalBeats, 12);
  assert.deepEqual(rep.events.map((e) => e.t), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(rep.events.map((e) => e.bar), [0, 0, 1, 1, 2, 2]);
});

test('events chart: sorted, indexed, midi and bar filled in', () => {
  const c = expandChart({
    ...base, beatsPerBar: 3, kind: 'events',
    events: [
      { t: 3, dur: 1, type: 'strum', chord: 'Am', dir: 'U' },
      { t: 0, dur: 1, type: 'note', string: 5, fret: 0 },
      { t: 1, dur: 1, type: 'note', string: 3, fret: 2 },
      { t: 1, dur: 1, type: 'note', string: 2, fret: 1, i: 99 },
      { t: 4, dur: 0.5, type: 'strum', chord: 'Am', muted: true },
    ],
  });
  assert.deepEqual(c.events.map((e) => e.i), [0, 1, 2, 3, 4]);
  assert.deepEqual(c.events.map((e) => e.t), [0, 1, 1, 3, 4]);
  assert.deepEqual(c.events.map((e) => e.bar), [0, 0, 0, 1, 1]);
  assert.deepEqual(c.events.slice(0, 3).map((e) => e.midi), [45, 57, 60]);
  assert.deepEqual(c.events[3], { i: 3, t: 3, dur: 1, type: 'strum', chord: 'Am', dir: 'U', bar: 1, muted: false });
  assert.equal(c.events[4].dir, 'D');
  assert.equal(c.events[4].muted, true);
  assert.equal(c.totalBeats, 6);
  assert.deepEqual(c.chordsUsed, ['Am']);

  const explicit = expandChart({ ...base, kind: 'events', totalBeats: 16, events: [{ t: 0, dur: 1, type: 'note', string: 1, fret: 0 }], repeat: 2 });
  assert.equal(explicit.totalBeats, 32);
  assert.deepEqual(explicit.events.map((e) => e.t), [0, 16]);
});

test('expandChart is idempotent and does not mutate its input', () => {
  const src = { ...base, kind: 'chords', bars: ['G', ['C', 'D']], pattern: 'D-DU', repeat: 2, artist: 'Original' };
  const snapshot = JSON.stringify(src);
  const once = expandChart(src);
  assert.equal(JSON.stringify(src), snapshot);
  assert.equal(expandChart(once), once);
  assert.equal(once.artist, 'Original');
  assert.equal(once.id, 't');
  assert.equal(once.title, 'Test');
  assert.deepEqual(JSON.parse(JSON.stringify(expandChart(JSON.parse(JSON.stringify(once))))), JSON.parse(JSON.stringify(once)));
});

test('events are always sorted by time with sequential indexes', () => {
  const charts = [
    { ...base, kind: 'chords', bars: ['G', 'Em', ['C', 'D'], 'G'], pattern: 'D-DU-UDU', repeat: 3 },
    { ...base, kind: 'notes', notes: [[1, 0, 0.5], [2, 1, 0.25], ['r', 0.25], [3, 2, 1.5]], repeat: 4 },
  ];
  for (const chart of charts) {
    const c = expandChart(chart);
    c.events.forEach((e, idx) => {
      assert.equal(e.i, idx);
      if (idx) assert.ok(e.t >= c.events[idx - 1].t);
      assert.ok(e.t + e.dur <= c.totalBeats + 1e-9, 'event ends inside the chart');
      assert.equal(e.bar, Math.floor(e.t / c.beatsPerBar + 1e-9));
    });
  }
});

test('validateChart accepts good charts', () => {
  const good = [
    { ...base, bpm: 80, beatsPerBar: 4, capo: 0, kind: 'chords', bars: ['G', 'G', ['C', 'D'], 'G'], pattern: 'D-DU-UDU', repeat: 2 },
    { ...base, kind: 'chords', bars: ['Em', null, 'Am'] },
    { ...base, kind: 'chords', bars: [{ chord: 'G', pattern: 'D---' }, 'F_barre', 'A#'] },
    { ...base, kind: 'notes', notes: [[1, 0, 1], ['r', 1], [6, 3, 2]] },
    { ...base, kind: 'events', events: [{ t: 0, dur: 1, type: 'note', string: 5, fret: 3 }, { t: 1, dur: 1, type: 'strum', chord: 'C', dir: 'D' }] },
  ];
  for (const chart of good) {
    assert.deepEqual(validateChart(chart), [], JSON.stringify(chart));
    assert.deepEqual(validateChart(expandChart(chart)), [], 'normalized form is valid too');
  }
});

test('validateChart explains what is wrong', () => {
  const bad = [
    [null, /object/],
    [[], /object/],
    [{ title: 'x', kind: 'chords', bars: ['G'] }, /id/],
    [{ id: 'x', kind: 'chords', bars: ['G'] }, /title/],
    [{ ...base, kind: 'riff' }, /kind/],
    [{ ...base, bpm: 0, kind: 'chords', bars: ['G'] }, /bpm/],
    [{ ...base, bpm: '80', kind: 'chords', bars: ['G'] }, /bpm/],
    [{ ...base, beatsPerBar: 0, kind: 'chords', bars: ['G'] }, /beatsPerBar/],
    [{ ...base, capo: 13, kind: 'chords', bars: ['G'] }, /capo/],
    [{ ...base, repeat: 0, kind: 'chords', bars: ['G'] }, /repeat/],
    [{ ...base, kind: 'chords', bars: [] }, /bars/],
    [{ ...base, kind: 'chords' }, /bars/],
    [{ ...base, kind: 'chords', bars: ['H'] }, /"H" is not in the chord database/],
    [{ ...base, kind: 'chords', bars: [['G', 'Zm']] }, /"Zm"/],
    [{ ...base, kind: 'chords', bars: [null, null] }, /no chords/],
    [{ ...base, kind: 'chords', bars: [42] }, /bars\[0\]/],
    [{ ...base, kind: 'chords', bars: ['G'], pattern: 'D-DQ' }, /pattern/],
    [{ ...base, kind: 'chords', bars: ['G'], pattern: '----' }, /no strums/],
    [{ ...base, kind: 'chords', bars: ['G'], pattern: '' }, /pattern/],
    [{ ...base, kind: 'chords', bars: [['G', 'C', 'D']], pattern: 'DD' }, /3 chords/],
    [{ ...base, kind: 'chords', bars: [{ chord: 'G', pattern: 'abc' }] }, /bars\[0\]\.pattern/],
    [{ ...base, kind: 'notes', notes: [] }, /notes/],
    [{ ...base, kind: 'notes', notes: [['r', 2]] }, /only rests/],
    [{ ...base, kind: 'notes', notes: [[7, 0, 1]] }, /string/],
    [{ ...base, kind: 'notes', notes: [[1, -1, 1]] }, /fret/],
    [{ ...base, kind: 'notes', notes: [[1, 1.5, 1]] }, /fret/],
    [{ ...base, kind: 'notes', notes: [[1, 0, 0]] }, /beats/],
    [{ ...base, kind: 'notes', notes: [[1, 0]] }, /\[string, fret, beats\]/],
    [{ ...base, kind: 'notes', notes: [['r', 0]] }, /rest/],
    [{ ...base, kind: 'notes', notes: ['E'] }, /notes\[0\]/],
    [{ ...base, kind: 'events', events: [] }, /events/],
    [{ ...base, kind: 'events', events: [{ t: -1, dur: 1, type: 'note', string: 1, fret: 0 }] }, /\.t/],
    [{ ...base, kind: 'events', events: [{ t: 0, dur: 0, type: 'note', string: 1, fret: 0 }] }, /\.dur/],
    [{ ...base, kind: 'events', events: [{ t: 0, dur: 1, type: 'bend' }] }, /type/],
    [{ ...base, kind: 'events', events: [{ t: 0, dur: 1, type: 'strum', chord: 'Nope' }] }, /chord/],
    [{ ...base, kind: 'events', events: [{ t: 0, dur: 1, type: 'strum', chord: 'G', dir: 'X' }] }, /dir/],
    [{ ...base, kind: 'events', events: [{ t: 0, dur: 1, type: 'note', string: 9, fret: 0 }] }, /string/],
  ];
  for (const [chart, pattern] of bad) {
    const problems = validateChart(chart);
    assert.ok(problems.length > 0, `expected problems for ${JSON.stringify(chart)}`);
    assert.ok(problems.some((p) => pattern.test(p)), `${JSON.stringify(chart)} → ${JSON.stringify(problems)} should match ${pattern}`);
    assert.ok(problems.every((p) => typeof p === 'string'));
  }
});

test('expandChart never throws on charts that fail validation softly', () => {
  assert.doesNotThrow(() => expandChart({ ...base, kind: 'chords', bars: [] }));
  assert.doesNotThrow(() => expandChart({ ...base, kind: 'notes', notes: [] }));
  assert.doesNotThrow(() => expandChart({ ...base, kind: 'events', events: [] }));
  assert.doesNotThrow(() => expandChart({ ...base }));
  assert.equal(expandChart({ ...base, kind: 'chords', bars: [] }).events.length, 0);
});

test('sections, words and a sung melody', () => {
  const chart = {
    ...base, bpm: 80, beatsPerBar: 4, kind: 'chords', pattern: 'D-D-D-D-', repeat: 2,
    sections: [
      { name: 'Verse', bars: ['G', 'C'], lyrics: ['one', 'two'], melody: [[3, 0, 2], [2, 1, 2], ['r', 2], [1, 3, 2]], repeat: 2 },
      { name: 'Chorus', pattern: 'D-DU-UDU', bars: [{ chord: 'D', lyric: 'la' }, 'G'] },
    ],
  };
  assert.deepEqual(validateChart(chart), []);
  const n = expandChart(chart);
  assert.equal(n.totalBeats, 48); // (2 bars × 2 + 2 bars) × 4 beats × 2
  assert.deepEqual(n.barInfo.slice(0, 6).map((b) => `${b.section}${b.sectionStart ? '*' : ''}:${b.lyric}`), ['Verse*:one', 'Verse:two', 'Verse*:one', 'Verse:two', 'Chorus*:la', 'Chorus:']);
  assert.equal(n.barInfo.length, 12);
  // the section's own strum applies to its bars only
  assert.equal(n.events.filter((e) => e.bar === 0).length, 4);
  assert.equal(n.events.filter((e) => e.bar === 4).length, 6);
  // the melody follows the section through its repeats and the chart's repeat; it is never an event to be judged
  assert.deepEqual(n.lead.map((l) => l.t), [0, 2, 6, 8, 10, 14, 24, 26, 30, 32, 34, 38]);
  assert.deepEqual(n.lead.slice(0, 3).map((l) => l.midi), [55, 60, 67]);
  assert.ok(n.events.every((e) => e.type === 'strum'));
  assert.deepEqual(expandChart(n), n);
  // flat charts: lyrics by bar and one melody
  const flat = expandChart({ ...base, kind: 'chords', bars: ['G', { chord: 'D', lyric: 'own' }], lyrics: ['first', 'ignored'], melody: [[1, 0, 4]] });
  assert.deepEqual(flat.barInfo.map((b) => b.lyric), ['first', 'own']);
  assert.equal(flat.lead.length, 1);
  assert.equal(expandChart({ ...base, kind: 'chords', bars: ['G'] }).barInfo, undefined);
  // problems are named
  const bad = validateChart({ ...base, kind: 'chords', sections: [{ name: '', bars: [], pattern: 'Q', repeat: 99 }] });
  assert.ok(bad.some((p) => /needs a name/.test(p)));
  assert.ok(bad.some((p) => /bars must be a non-empty array/.test(p)));
  assert.ok(bad.some((p) => /may only contain/.test(p)));
  assert.ok(bad.some((p) => /repeat/.test(p)));
  assert.ok(validateChart({ ...base, kind: 'chords', sections: [{ name: 'A', bars: ['G'], melody: [[1, 0, 9]] }] }).some((p) => /melody is 9 beats long/.test(p)));
  assert.ok(validateChart({ ...base, kind: 'chords', bars: ['G'], melody: [[9, 0, 1]] }).some((p) => /string must be 1..6/.test(p)));
  // fingerstyle events keep the picking finger and the held chord
  const fs = expandChart({ ...base, kind: 'events', events: [{ t: 0, dur: 1, type: 'note', string: 5, fret: 3, finger: 'p', hold: 'C' }] });
  assert.equal(fs.events[0].finger, 'p');
  assert.equal(fs.events[0].hold, 'C');
});
