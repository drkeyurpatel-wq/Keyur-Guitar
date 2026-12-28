import { test } from 'node:test';
import assert from 'node:assert/strict';

import { fft, magnitudeSpectrum, analyzeSpectrum, computeChroma, scoreChord, rankChords, stringPresence, judgeChord, extraTones } from '../js/audio/chroma.js';
import { CHORDS, chordNotes, chordPitchClasses, pcOf, NOTE_NAMES } from '../js/core/music.js';
import { renderPluck } from '../js/audio/synth.js';
import { pluckedString, mixChord, mixInto, sine, noise, addNoise, highpass, silence } from './helpers/signal.js';

const SR = 44100;
const SKIP = Math.round(0.06 * SR); // analyse from 60 ms after the strum starts, as the app does
const LONG = 16384; // ≈ 0.37 s
const SHORT = 8192; // ≈ 0.19 s

const pcsKey = (name, capo = 0) =>
  [...chordPitchClasses(name, capo)].sort((a, b) => a - b).join(',');
const sameNotes = (a, b) => pcsKey(a) === pcsKey(b);

// Every chord shape in the library is a candidate (≈ 60 chords), which is far harsher than the handful of
// alternatives a lesson would offer.
const ALL = Object.keys(CHORDS).map((name) => ({ name, pcs: chordPitchClasses(name) }));

const OPEN_CHORDS = ['Em', 'Am', 'E', 'A', 'D', 'G', 'C', 'Dm', 'E7', 'A7', 'D7', 'G7', 'C7', 'B7', 'Em7', 'Am7', 'Dm7',
  'Asus2', 'Asus4', 'Dsus2', 'Dsus4', 'Esus4', 'Cadd9', 'Fmaj7', 'Cmaj7', 'Amaj7', 'Dmaj7', 'F'];
const BARRE_AND_POWER = ['F_barre', 'Bm', 'F#m', 'B', 'Bb', 'E5', 'A5', 'D5'];
const CORE = ['Em', 'Am', 'E', 'A', 'D', 'G', 'C', 'Dm'];

const window = (signal, length = LONG) => signal.subarray(SKIP, SKIP + length);

const CONDITIONS = {
  'clean strum': (name) => mixChord(name, { sampleRate: SR, seconds: 0.5 }),
  'stiff strings (inharmonic)': (name) => mixChord(name, { sampleRate: SR, seconds: 0.5, pluck: { inharmonicity: 0.00012 } }),
  'phone microphone (no lows) + room noise': (name) =>
    addNoise(highpass(mixChord(name, { sampleRate: SR, seconds: 0.5, pluck: { inharmonicity: 0.0001 } }), SR, 220), 25),
  'noisy room (20 dB SNR)': (name) => addNoise(mixChord(name, { sampleRate: SR, seconds: 0.5 }), 20),
  'each string a little out of tune': (name) =>
    mixChord(name, { sampleRate: SR, seconds: 0.5, detuneCents: { 6: -18, 5: 12, 4: -8, 3: 15, 2: -14, 1: 10 } }),
  'whole guitar 30 cents flat': (name) => mixChord(name, { sampleRate: SR, seconds: 0.5, detuneCents: -30 }),
};

function assertRanksFirst(name, signal, label, length = LONG) {
  const ranked = rankChords(computeChroma(window(signal, length), SR), ALL);
  const mine = ranked.find((r) => sameNotes(r.name, name));
  assert.ok(
    sameNotes(ranked[0].name, name),
    `${label}: played ${name}, heard ${ranked[0].name} (${ranked[0].score.toFixed(2)}) ahead of ${name} (${mine.score.toFixed(2)})`
  );
  return ranked;
}

// ------------------------------------------------------------------------------------------------ FFT

test('fft: a sine lands in its bin and the inverse transform restores the signal', () => {
  const n = 1024;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = Math.sin((2 * Math.PI * 37 * i) / n) + 0.25 * Math.cos((2 * Math.PI * 5 * i) / n);
  const original = Float64Array.from(re);
  fft(re, im);
  assert.ok(Math.abs(Math.hypot(re[37], im[37]) - n / 2) < 1e-6);
  assert.ok(Math.abs(Math.hypot(re[5], im[5]) - n / 8) < 1e-6);
  assert.ok(Math.hypot(re[100], im[100]) < 1e-6);
  fft(re, im, true);
  for (let i = 0; i < n; i++) {
    assert.ok(Math.abs(re[i] - original[i]) < 1e-9);
    assert.ok(Math.abs(im[i]) < 1e-9);
  }
  assert.throws(() => fft(new Float64Array(1000), new Float64Array(1000)), /power of two/);
});

test('magnitudeSpectrum: a full-scale sine reads about 1 at its frequency', () => {
  const { mags, binHz } = magnitudeSpectrum(sine(440, 0.4, SR, 1).subarray(0, LONG), SR);
  let top = 0;
  for (let i = 1; i < mags.length; i++) if (mags[i] > mags[top]) top = i;
  assert.ok(Math.abs(top * binHz - 440) < binHz);
  assert.ok(mags[top] > 0.8 && mags[top] < 1.05);
});

// ---------------------------------------------------------------------------------------------- chroma

test('chroma: 12 values normalised to a maximum of 1; silence is all zeros', () => {
  const chroma = computeChroma(window(mixChord('G', { sampleRate: SR, seconds: 0.5 })), SR);
  assert.equal(chroma.length, 12);
  assert.ok(chroma instanceof Float32Array);
  assert.ok(Math.abs(Math.max(...chroma) - 1) < 1e-6);
  assert.ok(Math.min(...chroma) >= 0);
  assert.deepEqual(Array.from(computeChroma(silence(0.4, SR), SR)), new Array(12).fill(0));
  assert.deepEqual(Array.from(computeChroma(new Float32Array(0), SR)), new Array(12).fill(0));
});

test('chroma: a single plucked note lights up its own pitch class far above every other', () => {
  for (let midi = 40; midi <= 76; midi += 1) {
    const chroma = computeChroma(window(pluckedString(midi, 0.5, SR)), SR);
    const pc = pcOf(midi);
    assert.ok(Math.abs(chroma[pc] - 1) < 1e-6, `midi ${midi}: ${NOTE_NAMES[pc]} is not the strongest`);
    for (let other = 0; other < 12; other++) {
      if (other === pc) continue;
      assert.ok(chroma[other] < 0.5, `midi ${midi}: harmonic leak into ${NOTE_NAMES[other]} = ${chroma[other].toFixed(2)}`);
    }
  }
});

test('chroma: harmonics of the E strings do not turn E minor into E major (G beats G#)', () => {
  for (const build of Object.values(CONDITIONS)) {
    const chroma = computeChroma(window(build('Em')), SR);
    assert.ok(chroma[7] > chroma[8] * 2.5, `G ${chroma[7].toFixed(2)} vs G# ${chroma[8].toFixed(2)}`);
  }
});

test('chroma: tuning offset of the whole guitar is estimated', () => {
  for (const detune of [-30, -15, 0, 20, 35]) {
    const { tuningCents } = analyzeSpectrum(window(mixChord('C', { sampleRate: SR, seconds: 0.5, detuneCents: detune })), SR);
    assert.ok(Math.abs(tuningCents - detune) < 6, `detuned ${detune}, estimated ${tuningCents.toFixed(1)}`);
  }
});

// --------------------------------------------------------------------------------------- chord ranking

for (const [label, build] of Object.entries(CONDITIONS)) {
  test(`chords: every open chord ranks first among all ${ALL.length} library chords — ${label}`, () => {
    for (const name of [...OPEN_CHORDS, ...BARRE_AND_POWER]) assertRanksFirst(name, build(name), label);
  });
}

test('chords: still right from a shorter 0.19 s window', () => {
  for (const label of ['clean strum', 'phone microphone (no lows) + room noise', 'each string a little out of tune']) {
    for (const name of [...OPEN_CHORDS, ...BARRE_AND_POWER]) assertRanksFirst(name, CONDITIONS[label](name), `${label}, short window`, SHORT);
  }
});

test('chords: up-strums and uneven strums of the core chords', () => {
  for (const name of CORE) {
    assertRanksFirst(name, mixChord(name, { sampleRate: SR, seconds: 0.5, dir: 'U' }), 'up-strum');
    assertRanksFirst(
      name,
      mixChord(name, { sampleRate: SR, seconds: 0.5, stringGains: { 6: 1.3, 5: 1.1, 4: 0.8, 3: 1, 2: 0.7, 1: 0.6 } }),
      'bass-heavy strum'
    );
    assertRanksFirst(
      name,
      mixChord(name, { sampleRate: SR, seconds: 0.5, stringGains: { 6: 0.6, 5: 0.8, 4: 1, 3: 1, 2: 1.2, 1: 1.3 } }),
      'treble-heavy strum'
    );
    assertRanksFirst(name, mixChord(name, { sampleRate: SR, seconds: 0.5, spreadMs: 35 }), 'slow strum');
  }
});

test('chords: the classic confusions are separated by a clear margin', () => {
  const groups = [
    ['Em', 'G', 'E'], // share two notes pairwise
    ['Am', 'C', 'A'],
    ['Am', 'Am7', 'C'], // C is Am7 without the A
    ['C', 'Am7', 'Cmaj7'],
    ['D', 'Dsus4', 'Dsus2', 'Dm'], // one finger apart
    ['A', 'Asus4', 'Asus2', 'Am'],
    ['E', 'Esus4', 'E7', 'Em'],
    ['G', 'G7', 'Em7'],
    ['F', 'Fmaj7', 'Dm', 'Am'],
    ['Em', 'E5'],
  ];
  for (const [label, build] of Object.entries(CONDITIONS)) {
    for (const group of groups) {
      for (const played of group) {
        const chroma = computeChroma(window(build(played)), SR);
        const own = scoreChord(chroma, chordPitchClasses(played));
        assert.ok(own >= 0.7, `${label}: ${played} scores only ${own.toFixed(2)} against itself`);
        for (const other of group) {
          if (other === played) continue;
          const theirs = scoreChord(chroma, chordPitchClasses(other));
          assert.ok(
            own - theirs >= 0.03,
            `${label}: played ${played} → ${played} ${own.toFixed(2)} vs ${other} ${theirs.toFixed(2)}`
          );
        }
      }
    }
  }
});

test('chords: a plainly different chord scores low (so the app can say "that was not G")', () => {
  const unrelated = [
    ['G', 'Em'], ['G', 'D'], ['G', 'C'], ['C', 'Am'], ['C', 'G'], ['D', 'A'], ['D', 'G'], ['Em', 'Am'],
    ['Am', 'Em'], ['E', 'Am'], ['A', 'D'], ['A', 'E'], ['Dm', 'Am'], ['F', 'C'],
  ];
  for (const [played, expected] of unrelated) {
    const chroma = computeChroma(window(CONDITIONS['clean strum'](played)), SR);
    const score = scoreChord(chroma, chordPitchClasses(expected));
    assert.ok(score < 0.5, `played ${played}, expected ${expected}: score ${score.toFixed(2)} is too forgiving`);
  }
});

test("chords: the app's own synth strums are recognised (guide sound and listener agree)", () => {
  for (const name of [...CORE, 'F', 'Bm', 'E7', 'Dsus4', 'Cadd9']) {
    for (const dir of ['D', 'U']) {
      const buf = new Float32Array(SKIP + LONG + 512);
      const notes = chordNotes(name).sort((a, b) => (dir === 'D' ? b.string - a.string : a.string - b.string));
      notes.forEach((note, i) => mixInto(buf, renderPluck(note.midi, SR, { seconds: 0.5 }), Math.round(i * 0.014 * SR), 0.3));
      assertRanksFirst(name, buf, `synth ${dir}-strum`);
      const presence = stringPresence(window(buf), SR, notes);
      assert.deepEqual(presence.filter((s) => !s.present).map((s) => s.string), [], `synth ${name}: strings wrongly flagged`);
    }
  }
});

test('chords: capo shapes are judged at their sounding pitch', () => {
  const signal = mixChord('G', { sampleRate: SR, seconds: 0.5, capo: 2 }); // sounds as A
  const chroma = computeChroma(window(signal), SR);
  assert.ok(scoreChord(chroma, chordPitchClasses('G', 2)) > 0.75);
  assert.ok(scoreChord(chroma, chordPitchClasses('A')) > 0.75);
  assert.ok(scoreChord(chroma, chordPitchClasses('G')) < 0.4);
});

test('scoreChord / rankChords: ranges, ordering and bad input', () => {
  const chroma = computeChroma(window(CONDITIONS['clean strum']('Am')), SR);
  const ranked = rankChords(chroma, ALL);
  assert.equal(ranked.length, ALL.length);
  for (let i = 0; i < ranked.length; i++) {
    assert.ok(ranked[i].score >= 0 && ranked[i].score <= 1);
    if (i > 0) assert.ok(ranked[i - 1].score >= ranked[i].score, 'sorted best first');
    assert.deepEqual(Object.keys(ranked[i]).sort(), ['name', 'score']);
  }
  assert.equal(scoreChord(chroma, []), 0);
  assert.equal(scoreChord(null, [0, 4, 7]), 0);
  assert.equal(scoreChord(new Float32Array(12), [0, 4, 7]), 0, 'silence matches nothing');
  assert.deepEqual(rankChords(chroma, []), []);
  assert.deepEqual(rankChords(chroma, null), []);
  // A perfect chroma scores 1; pitch classes may be given un-normalised (12 = C, -3 = A).
  const perfect = new Float32Array(12);
  perfect[0] = 1;
  perfect[4] = 1;
  perfect[9] = 1;
  assert.ok(Math.abs(scoreChord(perfect, [9, 0, 4]) - 1) < 1e-9);
  assert.ok(Math.abs(scoreChord(perfect, [-3, 12, 16]) - 1) < 1e-9);
  // Missing third: E and B alone are a worse "E minor" than E, G and B together.
  const fifth = new Float32Array(12);
  fifth[4] = 1;
  fifth[11] = 1;
  assert.ok(scoreChord(fifth, [4, 7, 11]) < 0.5);
  assert.ok(scoreChord(fifth, [4, 11]) > 0.99);
});

// -------------------------------------------------------------------------------------- string presence

const PRESENCE_CHORDS = ['Em', 'Am', 'E', 'A', 'D', 'G', 'C', 'Dm', 'E7', 'A7', 'D7', 'G7', 'B7', 'Em7', 'Am7', 'Asus2',
  'Dsus4', 'Cadd9', 'Fmaj7', 'F', 'F_barre', 'Bm'];

/**
 * For each chord: the full strum, and one strum per string with that string left out.
 * Each string is rendered once and re-mixed, so the "muted" strums differ only in the missing string.
 */
const surveyCache = new Map();
function presenceSurvey(options = {}, cacheKey = null) {
  if (cacheKey && surveyCache.has(cacheKey)) return surveyCache.get(cacheKey);
  const stats = runPresenceSurvey(options);
  if (cacheKey) surveyCache.set(cacheKey, stats);
  return stats;
}

function runPresenceSurvey({ pluck = {}, post = (b) => b, gains = {}, detune = {}, length = LONG } = {}) {
  const stats = { strings: 0, falseAlarms: [], cases: 0, flagged: 0, missed: [], confidentMissed: [], collateral: 0 };
  for (const name of PRESENCE_CHORDS) {
    const notes = chordNotes(name).sort((a, b) => b.string - a.string);
    const total = SKIP + length + 512;
    const parts = notes.map((note, i) => {
      const buf = new Float32Array(total);
      const one = pluckedString(note.midi, 0.5, SR, {
        gain: 0.3 * (gains[note.string] ?? 1),
        detuneCents: detune[note.string] || 0,
        pluckPos: 0.13 + 0.015 * note.string,
        seed: 500 + note.string * 31 + note.midi,
        ...pluck,
      });
      return mixInto(buf, one, Math.round(i * 0.014 * SR));
    });
    const strum = (omit) => {
      const buf = new Float32Array(total);
      notes.forEach((note, i) => {
        if (note.string !== omit) mixInto(buf, parts[i]);
      });
      return post(buf).subarray(SKIP, SKIP + length);
    };

    const full = stringPresence(strum(null), SR, notes);
    assert.equal(full.length, notes.length);
    for (const s of full) {
      stats.strings++;
      if (!s.present) stats.falseAlarms.push(`${name}:${s.string}`);
    }
    for (const note of notes) {
      const result = stringPresence(strum(note.string), SR, notes);
      const mine = result.find((s) => s.string === note.string);
      stats.cases++;
      if (!mine.present) stats.flagged++;
      else {
        stats.missed.push(`${name}:${note.string}`);
        if (mine.confident) stats.confidentMissed.push(`${name}:${note.string}`);
      }
      stats.collateral += result.filter((s) => s.string !== note.string && !s.present).length;
    }
  }
  return stats;
}

test('stringPresence: result shape, levels, and silence', () => {
  const notes = chordNotes('G');
  const result = stringPresence(window(mixChord('G', { sampleRate: SR, seconds: 0.5 })), SR, notes);
  assert.equal(result.length, notes.length);
  result.forEach((s, i) => {
    assert.equal(s.string, notes[i].string);
    assert.equal(s.midi, notes[i].midi);
    assert.ok(s.level >= 0 && s.level <= 1);
    assert.equal(typeof s.present, 'boolean');
    assert.equal(typeof s.confident, 'boolean');
  });
  assert.ok(result.every((s) => s.present));
  const quiet = stringPresence(silence(0.4, SR), SR, notes);
  assert.ok(quiet.every((s) => !s.present && s.level === 0));
  const hiss = stringPresence(noise(0.4, SR, 0.05), SR, notes);
  assert.ok(hiss.every((s) => !s.present), 'featureless noise contains no strings');
  assert.deepEqual(stringPresence(silence(0.4, SR), SR, []), []);
  assert.deepEqual(stringPresence(silence(0.4, SR), SR, null), []);
});

test('stringPresence: a fully ringing chord is (almost) never accused of a dead string', (t) => {
  const surveys = {
    clean: presenceSurvey({}, 'clean'),
    'stiff strings': presenceSurvey({ pluck: { inharmonicity: 0.00012 } }, 'stiff'),
    'phone microphone': presenceSurvey({ pluck: { inharmonicity: 0.0001 }, post: (b) => addNoise(highpass(b, SR, 220), 25) }),
    'out-of-tune strings': presenceSurvey({ detune: { 6: -18, 5: 12, 4: -8, 3: 15, 2: -14, 1: 10 } }, 'detuned'),
    'bright tone': presenceSurvey({ pluck: { rolloff: 0.7, pluckPos: 0.08 } }),
    'mellow tone': presenceSurvey({ pluck: { rolloff: 1.6, pluckPos: 0.3 } }),
    'bass-heavy strum': presenceSurvey({ gains: { 6: 1.3, 5: 1.1, 4: 0.8, 3: 1, 2: 0.7, 1: 0.6 } }),
    'treble-heavy strum': presenceSurvey({ gains: { 6: 0.6, 5: 0.8, 4: 1, 3: 1, 2: 1.2, 1: 1.3 } }),
  };
  for (const [label, s] of Object.entries(surveys)) {
    const rate = s.falseAlarms.length / s.strings;
    const hit = s.flagged / s.cases;
    t.diagnostic(
      `${label}: false alarms ${s.falseAlarms.length}/${s.strings}, muted string flagged ${s.flagged}/${s.cases} (${Math.round(hit * 100)}%), ` +
        `other strings wrongly flagged alongside ${s.collateral}`
    );
    assert.ok(rate <= 0.02, `${label}: ${s.falseAlarms.length} false alarms (${s.falseAlarms.join(' ')})`);
    // "Most cases": a deliberately muted string is flagged in well over half of the strums in every condition…
    assert.ok(hit >= 0.62, `${label}: only ${s.flagged}/${s.cases} muted strings flagged; missed ${s.missed.join(' ')}`);
    assert.ok(s.collateral <= s.cases * 0.08, `${label}: ${s.collateral} innocent strings flagged next to a muted one`);
  }
  // …and in ordinary conditions at least two out of three. (The misses are "shadowed" strings — ones whose
  // every partial is doubled by a lower string — where the detector deliberately gives the benefit of the doubt.)
  for (const label of ['clean', 'stiff strings', 'out-of-tune strings', 'mellow tone', 'treble-heavy strum']) {
    const s = surveys[label];
    assert.ok(s.flagged / s.cases >= 0.67, `${label}: ${s.flagged}/${s.cases}`);
  }
});

test('stringPresence: a muted string with a partial of its own is always caught (given 0.37 s of sound)', () => {
  const surveys = [
    presenceSurvey({}, 'clean'),
    presenceSurvey({ pluck: { inharmonicity: 0.00012 } }, 'stiff'),
    presenceSurvey({ detune: { 6: -18, 5: 12, 4: -8, 3: 15, 2: -14, 1: 10 } }, 'detuned'),
  ];
  for (const s of surveys) assert.deepEqual(s.confidentMissed, []);
});

test('stringPresence: the classic beginner faults', () => {
  const check = (name, mutedString, label) => {
    const notes = chordNotes(name);
    const signal = mixChord(name, { sampleRate: SR, seconds: 0.5, omitStrings: [mutedString] });
    const result = stringPresence(window(signal), SR, notes);
    const mine = result.find((s) => s.string === mutedString);
    assert.equal(mine.present, false, `${label}: string ${mutedString} of ${name} not flagged (level ${mine.level.toFixed(2)})`);
    const others = result.filter((s) => s.string !== mutedString && !s.present).map((s) => s.string);
    assert.deepEqual(others, [], `${label}: other strings of ${name} wrongly flagged`);
  };
  check('C', 3, 'finger 2 leaning on the open G string');
  check('C', 4, 'finger 2 not pressing the D string');
  check('G', 5, 'finger 1 not pressing the A string');
  check('D', 1, 'finger 2 muting the high e string');
  check('Am', 2, 'finger 1 not pressing the B string');
  check('Em', 5, 'finger not pressing the A string');
  check('F', 2, 'small barre not holding the B string');
  check('Dm', 1, 'finger 1 not pressing the high e string');
  check('E', 3, 'finger 1 not pressing the G string');
  check('A', 2, 'finger 3 not pressing the B string');
});

test('stringPresence: a "shadowed" string gets the benefit of the doubt (documented limit — it is a hint)', () => {
  // In a C chord the open high e (E4) sits exactly on the 2nd harmonic of the E on the D string, and every
  // one of its harmonics is doubled too. Muting it changes loudness only, which a microphone cannot judge
  // reliably — so it is reported as present, but marked confident:false so the UI can stay humble.
  const notes = chordNotes('C');
  const muted = stringPresence(window(mixChord('C', { sampleRate: SR, seconds: 0.5, omitStrings: [1] })), SR, notes);
  const highE = muted.find((s) => s.string === 1);
  assert.equal(highE.confident, false);
  assert.equal(highE.present, true);
  // Strings with a partial of their own are marked confident.
  const confident = muted.filter((s) => s.confident).map((s) => s.string);
  assert.ok(confident.includes(5) && confident.includes(3), `confident strings: ${confident}`);
});

test('chord analysis: fast enough for a phone (reports ms per strum)', (t) => {
  const sr = 48000;
  const signal = mixChord('G', { sampleRate: sr, seconds: 0.6 });
  const notes = chordNotes('G');
  const run = () => {
    const { chroma, spec } = analyzeSpectrum(signal.subarray(2000, 2000 + LONG), sr);
    rankChords(chroma, ALL);
    stringPresence(null, sr, notes, { spectrum: spec });
  };
  for (let i = 0; i < 20; i++) run();
  const start = performance.now();
  const rounds = 100;
  for (let i = 0; i < rounds; i++) run();
  const ms = (performance.now() - start) / rounds;
  t.diagnostic(`chord analysis (FFT of 16384 samples + ranking ${ALL.length} chords + string presence): ${ms.toFixed(2)} ms per strum`);
  assert.ok(ms < 15, `chord analysis took ${ms.toFixed(1)} ms`);
});

// ------------------------------------------------------------------------------------------ judgeChord

const shapeOf = (name) => ({ name, pcs: chordPitchClasses(name), notes: chordNotes(name) });
/** Every chord in the library that sounds different notes from `name`, one per set of notes. */
function rivalsOf(name) {
  const seen = new Set([pcsKey(name)]);
  return Object.keys(CHORDS).map(shapeOf).filter((c) => {
    const key = [...c.pcs].sort((a, b) => a - b).join(',');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
/** Twelve different strums of a chord: spread, direction, string balance, tuning and room noise all vary. */
function twelveStrums(name) {
  const out = [];
  for (let v = 0; v < 12; v++) {
    const spreadMs = 10 + v * 2;
    const signal = mixChord(name, {
      sampleRate: SR,
      seconds: 0.5,
      spreadMs,
      dir: v % 4 === 3 ? 'U' : 'D',
      stringGains: { 1: 0.7 + 0.05 * (v % 5), 2: 0.8 + 0.1 * (v % 3), 6: 1 - 0.05 * (v % 4) },
      detuneCents: { 6: -8 + v, 5: 6 - v, 4: -4, 3: 7, 2: -6, 1: 5 },
    });
    // What the listener analyses: from 25 ms after the last string, for about 0.19 s.
    const from = Math.round((0.025 + (5 * spreadMs) / 1000) * SR);
    out.push((v % 2 ? addNoise(signal, 28, v) : signal).subarray(from, from + Math.round(0.185 * SR)));
  }
  return out;
}
const accepted = (played, expected) =>
  twelveStrums(played).filter((s) => judgeChord(s, SR, shapeOf(expected), rivalsOf(expected)).matched).length;

test('extraTones: the notes a bigger chord adds to a smaller one', () => {
  assert.deepEqual(extraTones(chordPitchClasses('G'), chordPitchClasses('G7')), [5]); // F
  assert.deepEqual(extraTones(chordPitchClasses('Em'), chordPitchClasses('Em7')), [2]); // D
  assert.equal(extraTones(chordPitchClasses('G7'), chordPitchClasses('G')), null);
  assert.equal(extraTones(chordPitchClasses('G'), chordPitchClasses('C7')), null);
  assert.equal(extraTones(chordPitchClasses('G'), chordPitchClasses('G')), null);
  assert.equal(extraTones(null, [1]), null);
});

test('judgeChord: a correctly played G7 or B7 is accepted (one string against five must not sink it)', () => {
  // G7 is G plus the F on the high E string. As whole chords, a ringing G7 often scores below plain G.
  assert.ok(accepted('G7', 'G7') >= 11, `G7 as G7: ${accepted('G7', 'G7')}/12`);
  assert.ok(accepted('B7', 'B7') >= 11, `B7 as B7: ${accepted('B7', 'B7')}/12`);
  for (const name of ['E7', 'A7', 'D7', 'C7', 'Em7', 'Am7']) assert.ok(accepted(name, name) >= 11, `${name}: ${accepted(name, name)}/12`);
  // …and plain G is not waved through as G7: the F has to be there.
  assert.ok(accepted('G', 'G7') <= 2, `G as G7: ${accepted('G', 'G7')}/12`);
  for (const [plain, seventh] of [['E', 'E7'], ['A', 'A7'], ['D', 'D7'], ['C', 'C7'], ['Em', 'Em7']]) {
    assert.ok(accepted(plain, seventh) <= 1, `${plain} as ${seventh}: ${accepted(plain, seventh)}/12`);
  }
});

test('judgeChord: a seventh played where the plain chord is wanted is caught, and named', () => {
  for (const [plain, seventh] of [['E', 'E7'], ['A', 'A7'], ['D', 'D7'], ['C', 'C7'], ['Em', 'Em7'], ['Am', 'Am7']]) {
    assert.ok(accepted(seventh, plain) <= 1, `${seventh} as ${plain}: ${accepted(seventh, plain)}/12`);
    const verdict = judgeChord(twelveStrums(seventh)[0], SR, shapeOf(plain), rivalsOf(plain));
    assert.equal(verdict.best.name, seventh);
    // …without costing the plain chord anything.
    assert.equal(accepted(plain, plain), 12, `${plain} as ${plain}`);
  }
  // The verdict says when it was settled on the one distinguishing note, so callers do not overrule it.
  assert.equal(judgeChord(twelveStrums('E7')[0], SR, shapeOf('E'), rivalsOf('E')).sure, true);
  assert.equal(judgeChord(twelveStrums('G')[0], SR, shapeOf('G7'), rivalsOf('G7')).sure, true);
  assert.equal(judgeChord(twelveStrums('Em')[0], SR, shapeOf('Em'), rivalsOf('Em')).sure, false);
});

test('judgeChord: the core chords against the whole library; relatives stay apart', () => {
  for (const name of CORE) assert.ok(accepted(name, name) >= 11, `${name}: ${accepted(name, name)}/12`);
  for (const [played, expected] of [['Em', 'G'], ['G', 'Em'], ['Am', 'C'], ['C', 'Am'], ['E', 'Em'], ['Em', 'E'], ['A', 'Am'], ['D', 'Dm'], ['Em', 'Cmaj7'], ['G', 'Em7']]) {
    assert.equal(accepted(played, expected), 0, `${played} as ${expected}`);
  }
  // Too little to go on is not a match and never throws.
  const quiet = judgeChord(silence(0.2, SR), SR, shapeOf('G'), rivalsOf('G'));
  assert.equal(quiet.matched, false);
  assert.equal(quiet.score, 0);
});
