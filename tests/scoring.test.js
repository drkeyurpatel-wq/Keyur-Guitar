import test from 'node:test';
import assert from 'node:assert/strict';

import { expandChart, validateChart } from '../js/core/chart.js';
import {
  WINDOWS,
  STAR_THRESHOLDS,
  judgeTiming,
  streakMultiplier,
  createTally,
  summarize,
  describeHeard,
  quietStringHint,
  hardSection,
  sectionChart,
  isHit,
  clickBleed,
} from '../js/game/scoring.js';

const melody = expandChart({
  id: 't-melody',
  title: 'Test melody',
  bpm: 60,
  kind: 'notes',
  notes: [[1, 0, 1], [1, 1, 1], [1, 3, 1], [2, 0, 1], [2, 1, 1], [2, 3, 1], [3, 0, 1], [3, 2, 1]],
});

const song = expandChart({
  id: 't-song',
  title: 'Test song',
  bpm: 80,
  kind: 'chords',
  bars: ['G', 'C', 'G', 'D', 'G', 'C', 'G', 'D'],
  pattern: 'DDDD',
});

const all = (chart, result, extra = {}) => chart.events.map((e) => ({ i: e.i, result, ...extra }));

test('judgeTiming: windows, sign and edges', () => {
  assert.equal(judgeTiming(0), 'perfect');
  assert.equal(judgeTiming(WINDOWS.perfect), 'perfect');
  assert.equal(judgeTiming(-WINDOWS.perfect), 'perfect');
  assert.equal(judgeTiming(0.1), 'good');
  assert.equal(judgeTiming(-0.16), 'good');
  assert.equal(judgeTiming(0.2), 'late');
  assert.equal(judgeTiming(-0.2), 'early');
  assert.equal(judgeTiming(WINDOWS.max), 'late');
  assert.equal(judgeTiming(0.26), 'miss');
  assert.equal(judgeTiming(-1), 'miss');
  assert.equal(judgeTiming(NaN), 'miss');
  assert.equal(judgeTiming(undefined), 'miss');
});

test('tally: streak multiplier grows every 10 hits and resets on a miss', () => {
  assert.equal(streakMultiplier(0), 1);
  assert.equal(streakMultiplier(9), 1);
  assert.equal(streakMultiplier(10), 2);
  assert.equal(streakMultiplier(35), 4);
  assert.equal(streakMultiplier(500), 4);
  const tally = createTally();
  let snap;
  for (let k = 0; k < 10; k++) snap = tally.add('perfect');
  assert.equal(snap.score, 1000);
  assert.equal(snap.streak, 10);
  snap = tally.add('perfect');
  assert.equal(snap.score, 1200, 'the 11th hit is doubled');
  snap = tally.add('miss');
  assert.equal(snap.streak, 0);
  assert.equal(snap.maxStreak, 11);
  snap = tally.add('good');
  assert.equal(snap.score, 1270);
  assert.equal(snap.judged, 13);
  assert.equal(snap.hits, 12);
  assert.ok(snap.accuracy > 0.9 && snap.accuracy < 1);
});

test('summarize: a perfect run earns three stars and full accuracy', () => {
  const s = summarize(melody, all(melody, 'perfect', { delta: 0.005 }));
  assert.equal(s.accuracy, 1);
  assert.equal(s.stars, 3);
  assert.equal(s.hits, 8);
  assert.equal(s.total, 8);
  assert.equal(s.maxStreak, 8);
  assert.equal(s.counts.perfect, 8);
  assert.equal(s.tendency, 'steady');
  assert.deepEqual(s.weakChords, []);
  assert.deepEqual(s.weakChanges, []);
  assert.deepEqual(s.weakStrings, []);
  assert.equal(s.section, null);
  assert.ok(s.tips.length >= 2 && s.tips.length <= 4, `tips: ${s.tips.length}`);
});

test('summarize: missing results count as misses; nothing heard gives microphone advice and no stars', () => {
  const s = summarize(melody, []);
  assert.equal(s.accuracy, 0);
  assert.equal(s.stars, 0);
  assert.equal(s.counts.miss, 8);
  assert.equal(s.hits, 0);
  assert.ok(s.tips.length >= 2 && s.tips.length <= 4);
  assert.match(s.tips.join(' '), /microphone/i);
  assert.equal(s.tendency, null);
});

test('summarize: star thresholds and the star cap for slow or wait-mode runs', () => {
  const partly = (nPerfect) => melody.events.map((e, k) => ({ i: e.i, result: k < nPerfect ? 'perfect' : 'miss', delta: 0 }));
  assert.equal(summarize(melody, partly(4)).stars, 0); // 0.5
  assert.equal(summarize(melody, partly(5)).stars, 1); // 0.625
  assert.equal(summarize(melody, partly(7)).stars, 2); // 0.875
  assert.equal(summarize(melody, partly(8)).stars, 3);
  assert.equal(summarize(melody, partly(8), { mode: 'wait' }).stars, 2);
  assert.equal(summarize(melody, partly(8), { mode: 'wait' }).starCap, 2);
  assert.equal(summarize(melody, partly(8), { mode: 'tempo', speed: 0.7 }).stars, 2);
  assert.equal(summarize(melody, partly(8), { mode: 'tempo', speed: 0.9 }).stars, 3);
  assert.deepEqual(STAR_THRESHOLDS, [...STAR_THRESHOLDS].sort((a, b) => a - b));
  assert.equal(summarize(melody, partly(5), { passAccuracy: 0.6 }).passed, true);
  assert.equal(summarize(melody, partly(4), { passAccuracy: 0.6 }).passed, false);
  assert.equal('passed' in summarize(melody, partly(4)), false);
});

test('summarize: rushing and dragging are named, with the size of the lean in the tip', () => {
  // A person who leans one way still wobbles: 100 ms early on average, anywhere from 30 to 170 ms.
  const human = (centre) => (e, k) => ({ i: e.i, result: 'good', delta: centre + [-0.07, 0.07, -0.04, 0.04][k % 4] });
  const early = summarize(song, song.events.map(human(-0.1)));
  assert.equal(early.tendency, 'rushing');
  assert.ok(early.timingBias < -0.09);
  assert.equal(early.deviceDelay, null);
  assert.match(early.tips.join(' '), /early/i);
  assert.match(early.tips.join(' '), /100 ms/);
  const late = summarize(song, song.events.map(human(0.12)));
  assert.equal(late.tendency, 'dragging');
  assert.ok(late.timingBias > 0.11);
  assert.equal(late.deviceDelay, null);
  assert.match(late.tips.join(' '), /late/i);
  assert.match(late.tips.join(' '), /strumming hand/);
  // …and the advice fits the chart: a melody has no strumming hand to swing.
  const tune = summarize(melody, melody.events.map(human(0.12)));
  assert.equal(tune.tendency, 'dragging');
  assert.doesNotMatch(tune.tips.join(' '), /strumming/);
  const mixed = summarize(song, song.events.map((e, k) => ({ i: e.i, result: 'good', delta: k % 2 ? 0.1 : -0.1 })));
  assert.equal(mixed.tendency, 'steady');
  // wait mode has no clock to rush against
  assert.equal(summarize(song, all(song, 'perfect'), { mode: 'wait' }).tendency, null);
});

test('summarize: finds the weak chord change, the weak chord and quiet strings', () => {
  // Every first strum of a C bar is missed and C strums sound like Am with a quiet B string.
  const results = song.events.map((e) => {
    if (e.chord === 'C') {
      const first = e.t % 4 === 0;
      return first
        ? { i: e.i, result: 'miss' }
        : { i: e.i, result: 'wrong', delta: 0.01, detail: { heard: 'Am', quietStrings: [2] } };
    }
    return { i: e.i, result: 'perfect', delta: 0.01, detail: {} };
  });
  const s = summarize(song, results);
  assert.deepEqual(s.weakChords, ['C']);
  assert.deepEqual(s.weakChanges[0], ['G', 'C']);
  assert.ok(s.weakStrings.includes(2));
  const text = s.tips.join(' ');
  assert.match(text, /G to C/);
  assert.match(text, /closer to Am/);
  assert.match(text, /B string/);
  assert.ok(s.tips.length <= 4);
  assert.ok(s.accuracy > 0.7 && s.accuracy < 0.85, `accuracy ${s.accuracy}`);
  assert.ok(s.section && s.section.slips > 0);
});

test('summarize: a large, very even offset is reported as device delay, not as the player dragging', () => {
  // Every note 150 ms late, within a few ms: Bluetooth headphones, not a human.
  const late = summarize(melody, melody.events.map((e, k) => ({ i: e.i, result: 'good', delta: 0.15 + [0.006, -0.004, 0, 0.008, -0.007][k % 5] })));
  assert.deepEqual(late.deviceDelay && late.deviceDelay.ms, 150);
  assert.ok(late.deviceDelay.spreadMs <= 12);
  const text = late.tips.join(' ');
  assert.match(text, /150 ms after the beat/);
  assert.match(text, /Bluetooth/);
  assert.match(text, /Adjust for this delay/);
  assert.match(text, /Settings/);
  assert.doesNotMatch(text, /You tend to land a little late|strumming hand|pendulum/);
  // The same the other way round: the delay setting is too high.
  const early = summarize(song, song.events.map((e, k) => ({ i: e.i, result: 'good', delta: -0.09 + (k % 3) * 0.004 })));
  assert.equal(early.deviceDelay.ms, -86);
  assert.match(early.tips.join(' '), /set too high/);
  // A small even offset is nothing; too few notes prove nothing; wait mode has no clock.
  assert.equal(summarize(song, all(song, 'perfect', { delta: 0.03 })).deviceDelay, null);
  assert.equal(summarize(song, song.events.slice(0, 6).map((e) => ({ i: e.i, result: 'good', delta: 0.15 }))).deviceDelay, null);
  assert.equal(summarize(song, all(song, 'perfect', { delta: 0.15 }), { mode: 'wait' }).deviceDelay, null);
});

test('summarize: a strum in time with the wrong chord earns nothing — strumming anything cannot pass', () => {
  const strums = summarize(song, all(song, 'wrong', { delta: 0 }));
  assert.equal(strums.accuracy, 0);
  // Never leaving G in a song that is half G: half marks, below the usual 70% pass mark, no star.
  const stuck = summarize(
    song,
    song.events.map((e) => (e.chord === 'G' ? { i: e.i, result: 'perfect', delta: 0.01 } : { i: e.i, result: 'wrong', delta: 0.01, detail: { heard: 'G' } })),
    { passAccuracy: 0.7 }
  );
  assert.equal(stuck.accuracy, 0.5);
  assert.equal(stuck.passed, false);
  assert.equal(stuck.stars, 0);
  // The timing of those strums was real and still shows in the timing report.
  const lateWrong = summarize(song, song.events.map((e, k) => ({ i: e.i, result: 'wrong', delta: 0.1 + [-0.06, 0.05, 0, 0.06, -0.05][k % 5] })));
  assert.equal(lateWrong.tendency, 'dragging');
  assert.equal(strums.hits, 0);
  assert.equal(strums.stars, 0);
  assert.equal(strums.score, 0);
  const notes = summarize(melody, all(melody, 'wrong'));
  assert.equal(notes.accuracy, 0);
  assert.equal(notes.hits, 0);
  assert.equal(notes.stars, 0);
});

test('summarize: wait mode — "right first time" counts attempts, and says what was and was not chord-checked', () => {
  const results = song.events.map((e, k) => ({
    i: e.i,
    result: k % 4 === 1 ? 'good' : 'perfect',
    detail: { attempts: k % 4 === 1 ? 1 : 0, waited: 6, timingOnly: k % 8 === 7 },
  }));
  const s = summarize(song, results, { mode: 'wait' });
  assert.equal(s.total, 32);
  assert.equal(s.firstTime, 24, 'a long wait does not cost "first time"; a wrong attempt does');
  assert.deepEqual(s.checks, { chord: 28, timingOnly: 4 });
  assert.doesNotMatch(s.tips.join(' '), /Clean all the way through/);
  const clean = summarize(song, all(song, 'perfect', { detail: { attempts: 0, waited: 9 } }), { mode: 'wait' });
  assert.equal(clean.firstTime, 32);
  assert.equal(clean.accuracy, 1);
  assert.match(clean.tips.join(' '), /Clean all the way through/);
});

test('summarize: weak strings for melodies', () => {
  const results = melody.events.map((e) => ({ i: e.i, result: e.string === 2 ? 'miss' : 'perfect', delta: 0 }));
  const s = summarize(melody, results);
  assert.deepEqual(s.weakStrings, [2]);
  assert.match(s.tips.join(' '), /B string/);
});

test('summarize: tips are always 2–4 distinct, non-empty sentences', () => {
  const kinds = ['perfect', 'good', 'early', 'late', 'wrong', 'miss'];
  for (const chart of [melody, song]) {
    for (const mode of ['tempo', 'wait']) {
      for (const speed of [0.5, 0.7, 1]) {
        for (let seed = 0; seed < 12; seed++) {
          const results = chart.events.map((e, k) => {
            const result = kinds[(k * 7 + seed * 3 + (k % (seed + 1))) % kinds.length];
            return { i: e.i, result, delta: isHit(result) ? ((k % 5) - 2) * 0.04 : undefined, detail: {} };
          });
          const s = summarize(chart, results, { mode, speed });
          assert.ok(s.tips.length >= 2 && s.tips.length <= 4, `${chart.id} ${mode} ${speed} seed ${seed}: ${s.tips.length} tips`);
          assert.equal(new Set(s.tips).size, s.tips.length);
          for (const tip of s.tips) assert.ok(typeof tip === 'string' && tip.length > 20);
          assert.ok(s.accuracy >= 0 && s.accuracy <= 1);
          assert.ok(s.stars >= 0 && s.stars <= 3);
        }
      }
    }
  }
});

test('describeHeard: single notes — fret, neighbouring string, octave and open-string slips', () => {
  const g = { type: 'note', string: 6, fret: 3, midi: 43 }; // G on the low E string
  const twoUp = describeHeard(g, { midi: 45 });
  assert.match(twoUp.text, /I heard A, you want G/);
  assert.match(twoUp.text, /2 frets lower/);
  assert.match(twoUp.text, /fret 3 on the 6th string/);
  assert.equal(twoUp.short, 'Heard A, want G');
  const oneDown = describeHeard(g, { midi: 42 });
  assert.match(oneDown.text, /1 fret higher/);

  const c = { type: 'note', string: 2, fret: 1, midi: 60 }; // C on the B string
  assert.match(describeHeard(c, { midi: 65 }).text, /next string over \(the thinner one\)/); // fret 1 on string 1
  assert.match(describeHeard(c, { midi: 56 }).text, /next string over \(the thicker one\)/); // fret 1 on string 3
  assert.match(describeHeard(c, { midi: 72 }).text, /an octave higher/);
  assert.match(describeHeard(c, { midi: 48 }).text, /an octave lower/);
  assert.match(describeHeard(c, { midi: 40 }).text, /low E string ringing open/);
  assert.match(describeHeard({ type: 'note', string: 3, fret: 0, midi: 55 }, { midi: 57 }).text, /the open 3rd string \(G\)/);
  assert.equal(describeHeard(c, { midi: 60 }).text, '', 'no hint when the note was right');
  assert.equal(describeHeard(null, { midi: 60 }).text, '');
});

test('describeHeard: chords are worded as hints and include a quiet-string check', () => {
  const strum = { type: 'strum', chord: 'C', dir: 'D', muted: false };
  const other = describeHeard(strum, { name: 'Am', quietStrings: [2] });
  assert.match(other.text, /closer to Am than C/);
  assert.match(other.text, /B string sounds quiet/);
  assert.match(other.text, /finger 1/);
  assert.equal(other.short, 'Heard Am, want C');
  const vague = describeHeard(strum, { name: 'C' });
  assert.match(vague.text, /didn't quite sound like C/);
  const barre = describeHeard({ type: 'strum', chord: 'F_barre', dir: 'D' }, { name: 'Fmaj7' });
  assert.match(barre.text, /than F\./, 'fingering variants are shown by their chord name');
  assert.match(quietStringHint('G', 3), /should ring open/);
  assert.match(quietStringHint('NoSuchChord', 3), /sounds quiet/);
});

test('hardSection: picks the bars with the most slips, or nothing for a clean run', () => {
  assert.equal(hardSection(song, all(song, 'perfect')), null);
  const results = song.events.map((e) => ({ i: e.i, result: e.bar === 5 || e.bar === 6 ? 'miss' : 'perfect' }));
  const sec = hardSection(song, results);
  assert.ok(sec.fromBar <= 5 && sec.toBar >= 6, JSON.stringify(sec));
  assert.equal(sec.toBar - sec.fromBar, 3);
  assert.equal(sec.whole, false);
  assert.equal(sec.slips, 8);
  const short = expandChart({ id: 'short', title: 'Short', kind: 'chords', bars: ['G', 'C'] });
  const whole = hardSection(short, []);
  assert.deepEqual([whole.fromBar, whole.toBar, whole.whole], [0, 1, true]);
});

test('sectionChart: a valid, playable chart of just those bars', () => {
  const sec = sectionChart(song, 2, 3);
  assert.deepEqual(validateChart(sec), []);
  assert.equal(sec.totalBeats, 8);
  assert.equal(sec.events.length, 8);
  assert.equal(sec.events[0].t, 0);
  assert.equal(sec.events[0].chord, 'G');
  assert.equal(sec.events[4].chord, 'D');
  assert.equal(sec.events[4].bar, 1);
  assert.deepEqual(sec.chordsUsed, ['G', 'D']);
  assert.equal(sec.bpm, 80);
  assert.deepEqual(sec.section, { of: 't-song', fromBar: 2, toBar: 3 });
  assert.notEqual(sec.id, song.id);
  assert.match(sec.title, /bars 3–4/);

  const capoMelody = expandChart({ id: 'cm', title: 'Capo melody', kind: 'notes', capo: 2, notes: [[1, 0, 4], [2, 1, 4], [3, 2, 4]] });
  const part = sectionChart(capoMelody, 1, 9);
  assert.equal(part.events.length, 2);
  assert.equal(part.events[0].midi, capoMelody.events[1].midi, 'capo is kept');
  assert.equal(part.totalBeats, 8);
  assert.equal(sectionChart(expandChart({ id: 'gap', title: 'Gap', kind: 'chords', bars: ['G', null] }), 1, 1), null);
});

test('clickBleed: the speaker answers every click after the same delay; a person tapping along does not', () => {
  const clicks = [1, 1.5, 2, 2.5];
  // speaker next to the microphone: 10 ms after every click
  const near = clickBleed(clicks, clicks.map((c) => c + 0.01));
  assert.equal(near.bleed, true);
  assert.ok(Math.abs(near.delay - 0.01) < 1e-9);
  // Bluetooth speaker: 200 ms late, a few ms of detector jitter
  const bt = clickBleed(clicks, clicks.map((c, k) => c + 0.2 + [0.003, -0.002, 0.004, 0][k]));
  assert.equal(bt.bleed, true);
  assert.ok(Math.abs(bt.delay - 0.2) < 0.005);
  // one click drowned out is still the speaker
  assert.equal(clickBleed(clicks, [1.01, 1.51, 2.51]).bleed, true);
  // a learner strumming along with the count-in: on the beat, but never that regular
  assert.equal(clickBleed(clicks, [1.035, 1.48, 2.005, 2.55]).bleed, false);
  assert.equal(clickBleed(clicks, [0.97, 1.52, 1.99, 2.54]).bleed, false);
  // silence, half the clicks, a single click, nonsense
  assert.equal(clickBleed(clicks, []).bleed, false);
  assert.equal(clickBleed(clicks, [1.01, 1.51]).bleed, false);
  assert.equal(clickBleed([1], [1.01]).bleed, false);
  assert.equal(clickBleed(null, null).bleed, false);
  // a delay longer than the search reach (or than most of a beat) is not looked for
  assert.equal(clickBleed(clicks, clicks.map((c) => c + 0.3), { reach: 0.25 }).bleed, false);
});

test('summarize: a delay so long that everything missed its window is still recognised from the stray attacks', () => {
  // Nothing was credited, but the session heard 30 attacks, each 300 ms (± a few) after a step.
  const strays = song.events.slice(0, 30).map((_, k) => 0.3 + [0.004, -0.006, 0, 0.007, -0.003][k % 5]);
  const s = summarize(song, all(song, 'miss'), { strays });
  assert.equal(s.deviceDelay.ms, 300);
  assert.equal(s.deviceDelay.outside, true);
  const text = s.tips.join(' ');
  assert.match(text, /I heard you play/);
  assert.match(text, /300 ms after the beat/);
  assert.match(text, /Adjust for this delay/);
  assert.doesNotMatch(text, /I didn't hear most of this one/);
  // Scattered stray attacks (noodling, noise) prove nothing, nor do a handful.
  const scattered = song.events.map((_, k) => 0.3 + ((k * 37) % 100) / 400);
  assert.equal(summarize(song, all(song, 'miss'), { strays: scattered }).deviceDelay, null);
  assert.equal(summarize(song, all(song, 'miss'), { strays: strays.slice(0, 6) }).deviceDelay, null);
  assert.match(summarize(song, all(song, 'miss'), { strays: scattered }).tips.join(' '), /I didn't hear most of this one/);
});
