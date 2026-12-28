// Tests for the pure logic behind the practice tools (js/tools/theory.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHORDS, getChord, midiToFreq, noteToPc, pcOf } from '../js/core/music.js';
import { validateChart, expandChart } from '../js/core/chart.js';
import {
  CHORD_SETS, EAR_MODES, INTERVAL_LEVELS, KEY_NAMES, PROGRESSIONS, SCALE_INFO, STRUM_PRESETS, TIME_SIGNATURES,
  barChords, barFromChords, buildProgression, capoOptions, centsText, changesVerdict, chordFeedback, createChangeCounter,
  describeChord, earQuestion, filterChords, finalizeSong, fretboardQuestion, judgeStrums, median, nearestString,
  newSongDraft, parseChordList, patternProblems, readImportedSongs, scaleBox, seededRng, shapesToSounding,
  soundingToShapes, strumAdvice, transposeBars, tunerReading, voicingFor,
  allBars, chartDifficulty, chartToSections, jamScale, keyLabel, parseChordSheet, sectionsToChart,
} from '../js/tools/theory.js';
import { createOnsetDetector } from '../js/audio/onset.js';
import { clickBleed } from '../js/game/scoring.js';

test('tuner: finds the string and words the advice', () => {
  const names = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 };
  for (const [string, midi] of Object.entries(names)) {
    const r = tunerReading(midiToFreq(midi), 440, null);
    assert.equal(r.string, Number(string));
    assert.equal(r.status, 'in-tune');
    assert.ok(Math.abs(r.cents) < 0.01);
  }
  const flat = tunerReading(midiToFreq(45 - 0.2), 440, null);
  assert.equal(flat.string, 5);
  assert.equal(flat.status, 'low');
  assert.match(flat.title, /tune up/i);
  assert.ok(Math.abs(flat.cents + 20) < 0.01);
  const sharp = tunerReading(midiToFreq(64 + 0.12), 440, null);
  assert.equal(sharp.status, 'high');
  assert.match(sharp.title, /tune down/i);
  // manual target: an A string that has slipped to G is "3 semitones... " no: 2 semitones flat, and flagged as far
  const far = tunerReading(midiToFreq(43), 440, 5);
  assert.equal(far.string, 5);
  assert.equal(far.far, true);
  assert.match(far.detail, /2 semitones flat/);
  // a4 is respected
  assert.equal(tunerReading(midiToFreq(45, 432), 432, null).status, 'in-tune');
  assert.equal(tunerReading(midiToFreq(45, 432), 440, null).status, 'low');
  assert.equal(tunerReading(0, 440, null), null);
  assert.equal(nearestString(47.4).string, 5);
  assert.equal(nearestString(47.6).string, 4);
  assert.equal(centsText(-12.3), '12 cents flat');
  assert.equal(centsText(1), '1 cent sharp');
  assert.equal(centsText(0.2), 'spot on');
  assert.equal(median([5, 1, 9]), 5);
  assert.equal(median([1, 3]), 2);
});

test('capo: parsing, both directions and the easiest position', () => {
  assert.deepEqual(parseChordList('g, D  em | C zz'), { chords: ['G', 'D', 'Em', 'C'], unknown: ['zz'] });
  assert.deepEqual(parseChordList('F#m Bb7sus4 G_easy'), { chords: ['F#m', 'Bb7sus4'], unknown: ['G_easy'] });
  assert.deepEqual(shapesToSounding(['G', 'C', 'D', 'Em'], 2), ['A', 'D', 'E', 'F#m']);
  assert.deepEqual(soundingToShapes(['A', 'D', 'E', 'F#m'], 2), ['G', 'C', 'D', 'Em']);
  const best = capoOptions(['B', 'E', 'F#', 'G#m'])[0];
  assert.ok(best.capo > 0, 'a barre-heavy song should get a capo suggestion');
  assert.equal(best.missing.length, 0);
  assert.ok(best.shapes.every((s) => getChord(s)));
  assert.deepEqual(shapesToSounding(best.shapes, best.capo).map((c) => noteToPc(c)), ['B', 'E', 'F#', 'G#m'].map((c) => noteToPc(c)));
  assert.equal(capoOptions(['G', 'D', 'Em', 'C'])[0].capo, 0);
  assert.deepEqual(capoOptions([]), []);
  assert.equal(capoOptions(['Eb', 'Ab', 'Bb', 'Cm'], 7).length, 8);
});

test('progressions exist in every key and can always be voiced', () => {
  for (const key of KEY_NAMES) {
    for (const prog of PROGRESSIONS) {
      const chords = buildProgression(key, prog.id);
      assert.equal(chords.length, prog.degrees.length, `${key} ${prog.id}`);
      for (const c of chords) {
        const v = voicingFor(c);
        assert.ok(v.length >= 3, `${c} (${key} ${prog.id}) has a voicing`);
        assert.ok(v.every((m) => m >= 40 && m <= 88), `${c} voicing in guitar range`);
      }
    }
  }
  assert.deepEqual(buildProgression('G', 'pop'), ['G', 'D', 'Em', 'C']);
  assert.deepEqual(buildProgression('A', 'minor-pop'), ['Am', 'F', 'C', 'G']);
  assert.deepEqual(buildProgression('E', 'blues'), ['E7', 'E7', 'E7', 'E7', 'A7', 'A7', 'E7', 'E7', 'B7', 'A7', 'E7', 'B7']);
  assert.deepEqual(buildProgression('G', 'nope'), []);
  // a chord with no library shape still gets the right notes
  const pcs = new Set(voicingFor('D#m').map(pcOf));
  assert.deepEqual([...pcs].sort((a, b) => a - b), [3, 6, 10]);
});

test('scale boxes are playable sequences that start and end on the root', () => {
  for (const key of KEY_NAMES) {
    for (const scale of Object.keys(SCALE_INFO)) {
      const box = scaleBox(noteToPc(key), scale);
      assert.ok(box.positions.length >= 10, `${key} ${scale} has notes`);
      assert.ok(box.toFret - box.fromFret <= 4, `${key} ${scale} fits one hand position`);
      assert.equal(pcOf(box.sequence[0].midi), noteToPc(key));
      assert.equal(box.sequence[box.sequence.length - 1].midi, box.sequence[0].midi);
      const midis = box.positions.map((p) => p.midi);
      assert.deepEqual(midis, [...new Set(midis)].sort((a, b) => a - b), 'ascending, no duplicates');
      for (let i = 1; i < box.sequence.length; i++) assert.notEqual(box.sequence[i].midi, box.sequence[i - 1].midi);
    }
  }
  const am = scaleBox(9, 'minorPentatonic');
  assert.equal(am.fromFret, 5);
  assert.equal(am.toFret, 8);
  assert.equal(am.positions.length, 12);
  // the full scales must not skip a scale step inside the box
  for (const scale of ['major', 'naturalMinor']) {
    const box = scaleBox(noteToPc('G'), scale);
    for (let i = 1; i < box.positions.length; i++) assert.ok(box.positions[i].midi - box.positions[i - 1].midi <= 2, `${scale} has no gaps`);
  }
});

test('ear questions are well formed in every mode', () => {
  const rng = seededRng(42);
  for (const mode of EAR_MODES) {
    for (let i = 0; i < 60; i++) {
      const q = earQuestion(mode.id, rng, { chords: CHORD_SETS[2].chords, semitones: INTERVAL_LEVELS[1].semitones, hard: i % 2 === 0 });
      assert.ok(q.answer >= 0 && q.answer < q.options.length, `${mode.id} answer in range`);
      assert.ok(q.explain.length > 10);
      if (q.play.type === 'notes') {
        const [a, b] = q.play.midis;
        assert.ok(a >= 40 && a <= 84 && b >= 36 && b <= 88);
        if (mode.id === 'higher-lower') assert.equal(q.options[q.answer], b > a ? 'Higher' : 'Lower');
        if (mode.id === 'interval') assert.ok(INTERVAL_LEVELS[1].semitones.includes(b - a));
      } else if (q.play.type === 'progression') {
        // a new sound type: four chords from one key
        assert.equal(q.play.chords.length, 4);
        for (const c of q.play.chords) assert.ok(getChord(c), `${c} has a shape`);
        assert.equal(new Set(q.options).size, q.options.length);
        if (mode.id === 'home') {
          // the answer is the tonic, it is one of the chords played, and no relative-key reading fits as well
          const tonic = q.options[q.answer];
          assert.ok(q.play.chords.includes(tonic));
          assert.ok(q.play.chords[0] === tonic || q.play.chords[3] === tonic, `home: ${q.play.chords} starts or ends at home`);
        }
      } else {
        assert.ok(voicingFor(q.play.name).length >= 3);
        if (mode.id === 'chord-id') assert.equal(q.options[q.answer], q.play.name);
        if (mode.id === 'major-minor') assert.equal(q.options[q.answer], /m$/.test(q.play.name) ? 'Minor' : 'Major');
      }
    }
  }
  for (const set of CHORD_SETS) for (const c of set.chords) assert.ok(getChord(c), `${c} exists`);
  // "avoid" never repeats the previous chord when there is a choice
  for (let i = 0; i < 30; i++) assert.notEqual(earQuestion('chord-id', rng, { chords: ['G', 'C', 'D'], avoid: 'G' }).play.name, 'G');
});

test('fretboard questions respect the settings', () => {
  const rng = seededRng(7);
  for (let i = 0; i < 200; i++) {
    const q = fretboardQuestion(rng, { maxFret: 3, naturalsOnly: true, strings: [6, 5] });
    assert.ok([6, 5].includes(q.string) && q.fret >= 0 && q.fret <= 3);
    assert.equal(q.note.length, 1);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.equal(q.options[q.answer], q.note);
    assert.ok(q.options.every((o) => o.length === 1));
  }
  let sharps = 0;
  for (let i = 0; i < 200; i++) if (fretboardQuestion(rng, { maxFret: 12, naturalsOnly: false }).note.includes('#')) sharps++;
  assert.ok(sharps > 30);
  const avoided = fretboardQuestion(rng, { maxFret: 1, strings: [6], avoid: { string: 6, fret: 0 } });
  assert.equal(avoided.fret, 1);
});

test('strum judging: timing windows, extras and advice', () => {
  const expected = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((t, i) => ({ t, slot: i % 4, bar: Math.floor(i / 4) }));
  const perfect = judgeStrums(expected, expected.map((e) => e.t + 0.02));
  assert.equal(perfect.perfect, 8);
  assert.equal(perfect.accuracy, 1);
  assert.ok(Math.abs(perfect.bias - 0.02) < 1e-9);
  const late = judgeStrums(expected, expected.map((e) => e.t + 0.12));
  assert.equal(late.good, 8);
  assert.ok(Math.abs(late.accuracy - 0.7) < 1e-9);
  assert.match(strumAdvice(late, 'DUDU', ['1', '&', '2', '&'])[0], /behind the click/);
  const none = judgeStrums(expected, []);
  assert.equal(none.misses, 8);
  assert.equal(none.accuracy, 0);
  assert.match(strumAdvice(none, 'DUDU')[0], /did not hear/);
  // every second strum missing, plus two stray ones
  const half = judgeStrums(expected, [0, 1, 2, 3, 0.26, 2.74]);
  assert.equal(half.hits, 4);
  assert.equal(half.extras, 2);
  const advice = strumAdvice(half, 'DUDU', ['1', '&', '2', '&']).join(' ');
  assert.match(advice, /up-strum on "&"/);
  // one onset can only satisfy one strum, and the nearer strum gets it
  const one = judgeStrums([{ t: 0, slot: 0, bar: 0 }, { t: 0.2, slot: 1, bar: 0 }], [0.15]);
  assert.equal(one.results[0].result, 'miss');
  assert.equal(one.results[1].result, 'perfect');
  for (const p of STRUM_PRESETS) {
    assert.deepEqual(patternProblems(p.pattern, p.beatsPerBar), [], p.id);
    assert.deepEqual(validateChart({ id: 'x', title: 'x', kind: 'chords', beatsPerBar: p.beatsPerBar, bars: ['Em'], pattern: p.pattern }), [], p.id);
  }
  assert.ok(patternProblems('DUD', 4).length);
  assert.ok(patternProblems('DQDU', 4).length);
  assert.ok(patternProblems('----', 4).length);
  assert.ok(patternProblems('', 4).length);
});

test('chord-change counter', () => {
  const c = createChangeCounter(['Em', 'Am']);
  assert.equal(c.expected, 'Em');
  assert.equal(c.feed('Em'), false);
  assert.equal(c.expected, 'Am');
  assert.equal(c.feed('Em'), false);
  assert.equal(c.feed('G'), false);
  assert.equal(c.feed('Am'), true);
  assert.equal(c.feed('Am'), false);
  assert.equal(c.feed('Em'), true);
  assert.equal(c.count, 2);
  assert.equal(c.bump(), 3);
  assert.equal(c.current, 'Am');
  c.reset();
  assert.equal(c.count, 0);
  const three = createChangeCounter(['C', 'G', 'Am']);
  three.feed('C');
  assert.equal(three.expected, 'G');
  three.feed('Am');
  assert.equal(three.expected, 'C');
  assert.match(changesVerdict(35, 30), /Target reached/);
  assert.ok(changesVerdict(5).length > 10);
});

test('chord library: filters and descriptions for every chord', () => {
  assert.equal(filterChords('all', '').length, Object.keys(CHORDS).length);
  assert.ok(filterChords('all', 'am').includes('Am'));
  assert.ok(filterChords('all', 'f#').every((k) => k.toLowerCase().startsWith('f#')));
  assert.ok(filterChords('barre', '').includes('Bm'));
  assert.ok(!filterChords('barre', '').includes('Em'));
  assert.ok(filterChords('beginner', '').includes('Em'));
  assert.ok(filterChords('power', '').every((k) => CHORDS[k].quality === '5'));
  assert.deepEqual(filterChords('all', 'zzz'), []);
  for (const key of Object.keys(CHORDS)) {
    const d = describeChord(key);
    assert.ok(d, key);
    assert.equal(d.strings.length, 6);
    assert.ok(d.tips.length >= 2, `${key} has tips`);
    assert.ok(d.qualityName, `${key} has a quality name`);
    for (const s of d.strings) if (s.state !== 'muted') assert.ok(s.role, `${key} string ${s.string} has a role`);
    assert.ok(d.strings.some((s) => s.role === 'root'), `${key} contains its root`);
    if (d.easier) assert.ok(getChord(d.easier), `${key} easier version exists`);
  }
  assert.match(describeChord('D').tips[0], /strings? 6 and 5/);
  assert.match(describeChord('F_barre').fingering[0], /flat across fret 1/);
  assert.equal(describeChord('Nope'), null);
});

test('chord feedback wording stays a hint', () => {
  const strings = (quiet) => [6, 5, 4, 3, 2, 1].map((s) => ({ string: s, present: !quiet.includes(s), level: 1, confident: true }));
  const ok = chordFeedback('G', { heard: true, matched: true, score: 0.9, best: { name: 'G', score: 0.9 }, strings: strings([]) });
  assert.equal(ok.kind, 'ok');
  const quiet = chordFeedback('C', { heard: true, matched: true, score: 0.8, best: { name: 'C', score: 0.8 }, strings: strings([2, 3]).filter((s) => s.string !== 6) });
  assert.equal(quiet.kind, 'warn');
  assert.deepEqual(quiet.quietStrings, [3, 2]);
  assert.match(quiet.lines[0], /G string \(string 3, played open\) sounds quiet/);
  assert.match(quiet.lines[1], /B string \(string 2\) sounds quiet. Check finger 1/);
  const wrong = chordFeedback('G', { heard: true, matched: false, score: 0.3, best: { name: 'Em', score: 0.8 }, strings: strings([]) });
  assert.equal(wrong.kind, 'error');
  assert.match(wrong.lines[0], /closer to Em than G/);
  assert.match(wrong.lines.join(' '), /approximate/);
  // not-confident strings are never blamed
  const shadow = chordFeedback('Em', { heard: true, matched: true, best: { name: 'Em', score: 0.9 }, strings: [{ string: 1, present: false, confident: false }] });
  assert.equal(shadow.kind, 'ok');
  assert.equal(chordFeedback('G', { heard: false, reason: 'too-quiet' }).kind, 'info');
  assert.equal(chordFeedback('G', null).kind, 'info');
});

test('my songs: drafts, bars, transposing and import', () => {
  const draft = { ...newSongDraft(), title: '  Evening song ', bars: ['G', ['C', 'D'], '-', { chords: ['Em'], pattern: 'D---' }], id: 'custom-a' };
  const chart = finalizeSong(draft);
  assert.equal(chart.title, 'Evening song');
  assert.equal(chart.custom, true);
  assert.deepEqual(validateChart(chart), []);
  assert.ok(expandChart(chart).events.length > 0);
  assert.deepEqual(barChords(['C', 'D']), ['C', 'D']);
  assert.deepEqual(barChords('-'), []);
  assert.deepEqual(barChords({ chord: 'G' }), ['G']);
  assert.equal(barFromChords([]), '-');
  assert.equal(barFromChords(['G']), 'G');
  const up = transposeBars(draft.bars, 2);
  assert.deepEqual(up.missing, []);
  assert.deepEqual(up.bars.map(barChords), [['A'], ['D', 'E'], [], ['F#m']]);
  assert.equal(up.bars[3].pattern, 'D---');
  assert.deepEqual(validateChart(finalizeSong({ ...draft, bars: up.bars })), []);
  // every chord name now resolves to a playable shape (movable shapes are built on demand), so nothing is "missing"
  assert.deepEqual(transposeBars(['Cadd9'], 1).missing, []);
  // a transposed song is spelled one way throughout: G C D Em up a semitone is Ab Db Eb Fm, not Ab C# Eb Fm
  assert.deepEqual(transposeBars(['G', 'C', 'D', 'Em'], 1).bars, ['Ab', 'Db', 'Eb', 'Fm']);
  assert.equal(finalizeSong({ ...draft, bpm: 999, capo: -3, repeat: 0 }).bpm, 300);
  assert.equal(finalizeSong({ ...draft, bars: ['Bm'] }).difficulty, CHORDS.Bm.difficulty);
  for (const sig of TIME_SIGNATURES) assert.ok(sig.beatsPerBar >= 2);

  let n = 0;
  const ids = () => `custom-test-${n++}`;
  const exported = JSON.stringify({ app: 'guitar-teacher', songs: [chart, { ...chart, title: 'Second' }] });
  const got = readImportedSongs(exported, ids);
  assert.equal(got.errors.length, 0);
  assert.deepEqual(got.songs.map((s) => s.id), ['custom-test-0', 'custom-test-1']);
  assert.equal(got.songs[1].title, 'Second');
  // a single chart, a bare array and a full backup are all accepted
  assert.equal(readImportedSongs(JSON.stringify(chart), ids).songs.length, 1);
  assert.equal(readImportedSongs(JSON.stringify([chart]), ids).songs.length, 1);
  assert.equal(readImportedSongs(JSON.stringify({ state: { customSongs: [chart] } }), ids).songs.length, 1);
  // normalized charts come back as playable event charts
  const norm = readImportedSongs(JSON.stringify(expandChart(chart)), ids);
  assert.equal(norm.songs.length, 1);
  assert.equal(norm.songs[0].kind, 'events');
  assert.equal(expandChart(norm.songs[0]).events.length, expandChart(chart).events.length);
  // junk is refused with a readable reason and never throws
  assert.match(readImportedSongs('not json', ids).errors[0], /not valid JSON/);
  assert.match(readImportedSongs('[]', ids).errors[0], /No songs/);
  const bad = readImportedSongs(JSON.stringify([{ title: 'Bad', kind: 'chords', bars: ['H7'] }, 5]), ids);
  assert.equal(bad.songs.length, 0);
  assert.equal(bad.errors.length, 2);
  // an import can never take over a built-in id
  assert.ok(readImportedSongs(JSON.stringify({ ...chart, id: 'twinkle' }), ids).songs[0].id.startsWith('custom-test-'));
});

test('strum trainer: its own metronome through the speaker is recognised, not scored as strumming', () => {
  // Nobody plays. The microphone hears only the app's click (the synth's waveform) over faint room noise,
  // five bars of 4/4 at 70 bpm: one count-in bar and four judged bars of D-DU-UDU.
  const sr = 48000;
  const bpm = 70;
  const beat = 60 / bpm;
  const bars = 4;
  const lag = 0.012; // speaker → microphone
  for (const peak of [0.01, 0.03, 0.1]) {
    const buf = new Float32Array(Math.ceil(((bars + 1) * 4 * beat + 1.5) * sr));
    let seed = 1;
    for (let i = 0; i < buf.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      buf[i] = (seed / 4294967296 - 0.5) * 0.001;
    }
    const clicks = [];
    for (let b = 0; b < (bars + 1) * 4; b++) {
      const at = 0.5 + b * beat;
      clicks.push(at);
      const accent = b % 4 === 0;
      const f0 = accent ? 1760 : 1175;
      const f1 = accent ? 1320 : 880;
      let phase = 0;
      for (let n = 0; n < 0.06 * sr; n++) {
        const t = n / sr;
        const f = t < 0.03 ? f0 * Math.pow(f1 / f0, t / 0.03) : f1;
        phase += (2 * Math.PI * f) / sr;
        const env = t < 0.0015 ? t / 0.0015 : Math.exp(-(t - 0.0015) / 0.008);
        buf[Math.round((at + lag) * sr) + n] += peak * (accent ? 0.5 / 0.32 : 1) * env * Math.sin(phase);
      }
    }
    const detector = createOnsetDetector();
    const onsets = [];
    for (let i = 0; i + 512 <= buf.length; i += 512) {
      const r = detector.process(buf.subarray(i, i + 512), sr, i / sr);
      if (r.onset) onsets.push(r.time);
    }
    const expected = [];
    for (let bar = 0; bar < bars; bar++) {
      [...'D-DU-UDU'].forEach((c, slot) => {
        if (c !== '-') expected.push({ t: 0.5 + (4 + bar * 4) * beat + (slot * beat) / 2, slot, bar });
      });
    }
    // This is the bug: without a bleed check, the silent player is credited with every strum on a beat.
    assert.ok(judgeStrums(expected, onsets).hits >= 8, `click at ${peak}: the clicks alone score ${judgeStrums(expected, onsets).hits} strums`);
    // The check the trainer runs when the count-in ends (the last click's echo may still be on its way).
    const reach = Math.min(0.45, beat * 0.8);
    const now = 0.5 + 4 * beat - 0.14; // when the first judged step is scheduled
    const countIn = clicks.slice(0, 4).filter((c) => c + reach <= now);
    const verdict = clickBleed(countIn, onsets.filter((t) => t < now), { reach });
    assert.equal(verdict.bleed, true, `click at ${peak} is recognised from the count-in`);
    assert.ok(Math.abs(verdict.delay - lag) < 0.02);
    // With the click muted for the judged bars, nothing is heard and nothing is scored.
    const firstJudged = 0.5 + 4 * beat;
    const silent = judgeStrums(expected, onsets.filter((t) => t < firstJudged - 0.16));
    assert.equal(silent.hits, 0);
  }
});

test('tuner: a low E several semitones flat is read as the 6th string, far too low', () => {
  for (const freq of [69.3, 65.4, 61.7, 55]) {
    const r = tunerReading(freq, 440, null);
    assert.equal(r.string, 6, `${freq} Hz`);
    assert.equal(r.status, 'low');
    assert.ok(r.semitones < -2.6 && r.far);
    assert.match(r.title, /tune up/i);
    assert.match(r.detail, /semitones flat/);
  }
});

test('chord feedback: an "ok" names the strings a strum cannot vouch for', () => {
  // Em: the open E on string 1 and the fretted E on string 4 hide behind lower strings' harmonics.
  const strings = [6, 5, 4, 3, 2, 1].map((s) => ({ string: s, present: true, level: 1, confident: s !== 4 && s !== 1 }));
  const ok = chordFeedback('Em', { heard: true, matched: true, score: 0.9, best: { name: 'Em', score: 0.9 }, strings });
  assert.equal(ok.kind, 'ok');
  assert.deepEqual(ok.unjudgedStrings, [4, 1]);
  // the verdict says which strings were heard and which were NOT checked, in the title and in the first line
  assert.match(ok.title, /That sounds like Em \(strings 4 and 1 not checked\)/);
  assert.match(ok.lines[0], /Strings 6, 5, 3 and 2 are ringing\. Strings 4 and 1 were not checked/);
  assert.doesNotMatch(ok.lines.join(' '), /Every string/);
  assert.match(ok.lines[1], /Check string by string/);
  // one such string reads naturally; none adds nothing
  const one = chordFeedback('C', { heard: true, matched: true, best: { name: 'C', score: 0.9 }, strings: strings.map((s) => ({ ...s, confident: s.string !== 1 })).filter((s) => s.string !== 6) });
  assert.match(one.title, /string 1 not checked/);
  assert.match(one.lines[0], /String 1 was not checked: inside a strum a lower string plays the same note, so I cannot tell whether it rings or is muted/);
  const all = chordFeedback('D', { heard: true, matched: true, best: { name: 'D', score: 0.9 }, strings: strings.map((s) => ({ ...s, confident: true })).filter((s) => s.string <= 4) });
  assert.equal(all.lines.length, 1);
  assert.match(all.lines[0], /Every string is ringing/);
  assert.equal(all.title, 'That sounds like D');
  assert.deepEqual(all.unjudgedStrings, []);
});

test('my songs: sections, words and a pasted chord sheet', () => {
  const sheet = parseChordSheet(`Evening Song
[Verse 1]
G              G7        C         G
Amazing grace, how sweet the sound
G                  Em     D
That saved a wretch like me

Chorus:
| G | D/F# | Em C | D |
A line of words with no chords above it
[Bridge]
[Am]Was blind but [F#m9]now I [Dsus]see
`);
  assert.equal(sheet.title, 'Evening Song');
  assert.deepEqual(sheet.sections.map((s) => s.name), ['Verse 1', 'Chorus', 'Bridge']);
  assert.deepEqual(sheet.sections[0].bars, ['G', 'G7', 'C', 'G', 'G', 'Em', 'D']);
  // words are cut at word starts, never inside a word
  assert.deepEqual(sheet.sections[0].lyrics, ['Amazing grace,', 'how sweet', 'the sound', '', 'That saved a wretch', 'like', 'me']);
  // bar lines keep two chords in one bar
  assert.deepEqual(sheet.sections[1].bars, ['G', 'D/F#', ['Em', 'C'], 'D']);
  // chords in brackets inside the words; unusual chords come out in a playable form and are reported
  assert.deepEqual(sheet.sections[2].bars, ['Am', 'F#m7', 'Dsus4']);
  assert.deepEqual(sheet.sections[2].lyrics, ['Was blind but', 'now I', 'see']);
  assert.deepEqual(sheet.simplified, [{ from: 'F#m9', to: 'F#m7' }]);
  assert.equal(sheet.chords, 14);
  assert.equal(sheet.skipped, 0); // the line under the bar-line row is that row's words
  assert.ok(sheet.sections[1].lyrics.join(' ').includes('no chords above'));
  assert.equal(parseChordSheet('G  D\nfirst line\nsecond line has no chords\n').skipped, 1);
  // words that merely start with a chord letter are not chords
  assert.equal(parseChordSheet('A Fine Day\nGo and see\n').chords, 0);
  assert.equal(parseChordSheet('').chords, 0);

  // sections → saved chart → sections again
  const chart = finalizeSong({ ...newSongDraft(), title: 'Evening Song', id: 'custom-s', ...sectionsToChart(sheet.sections) });
  assert.deepEqual(validateChart(chart), []);
  assert.equal(chart.bars, undefined);
  assert.equal(chart.sections.length, 3);
  assert.deepEqual(chart.sections[0].lyrics.slice(0, 2), ['Amazing grace,', 'how sweet']);
  const expanded = expandChart(chart);
  assert.equal(expanded.totalBeats, 14 * 4);
  assert.equal(expanded.barInfo[0].section, 'Verse 1');
  assert.equal(expanded.barInfo[7].section, 'Chorus');
  assert.equal(expanded.barInfo[7].sectionStart, true);
  assert.equal(expanded.barInfo[4].lyric, 'That saved a wretch');
  const back = chartToSections(chart);
  assert.deepEqual(back.map((s) => s.bars), sheet.sections.map((s) => s.bars));
  assert.deepEqual(back[0].lyrics, sheet.sections[0].lyrics);
  // a section's own strum and repeat are honoured
  const two = { ...newSongDraft(), id: 'custom-t', title: 'T', pattern: 'D---', ...sectionsToChart([
    { name: 'Verse', repeat: 2, pattern: '', bars: ['G', 'C'], lyrics: ['one', ''] },
    { name: 'Chorus', repeat: 1, pattern: 'DUDU', bars: ['D'], lyrics: [''] },
  ]) };
  assert.deepEqual(validateChart(two), []);
  const ex = expandChart(two);
  assert.equal(ex.totalBeats, 5 * 4);
  assert.equal(ex.events.filter((e) => e.bar < 4).length, 4);
  assert.equal(ex.events.filter((e) => e.bar === 4).length, 4);
  assert.equal(chartDifficulty(two), 2);
  assert.equal(allBars(two).length, 3);
  // a plain one-part song with no words is still saved the simple way
  assert.deepEqual(sectionsToChart([{ name: '', repeat: 1, pattern: '', bars: ['G', 'D'], lyrics: ['', ''] }]), { bars: ['G', 'D'], sections: undefined, lyrics: undefined });
  // the old flat form opens as one section
  assert.deepEqual(chartToSections({ bars: ['G', ['C', 'D']] }), [{ name: '', repeat: 1, pattern: '', bars: ['G', ['C', 'D']], lyrics: ['', ''] }]);
});

test('backing band: the scale shown matches what the lessons teach', () => {
  // A blues → the A blues scale in the box at frets 5–8 that Level 7 teaches, not A major pentatonic
  const blues = jamScale('A', 'major', 'blues');
  assert.equal(blues.scale, 'blues');
  const box = scaleBox(blues.rootPc, blues.scale);
  assert.equal(box.fromFret, 5);
  assert.equal(box.toFret, 8);
  // a minor progression in A → the minor pentatonic box at frets 5–8
  const minor = jamScale('A', 'minor', 'minor-pop');
  assert.equal(minor.scale, 'minorPentatonic');
  assert.deepEqual(buildProgression('A', 'minor-pop'), ['Am', 'F', 'C', 'G']);
  assert.equal(scaleBox(minor.rootPc, minor.scale).fromFret, 5);
  // a major progression keeps the major pentatonic
  assert.equal(jamScale('A', 'major', 'pop').scale, 'majorPentatonic');
  assert.equal(keyLabel('A', 'minor'), 'A minor');
  assert.equal(keyLabel('C#', 'major'), 'Db major');
  // every chord of every progression in every key has a diagram (no "no shape yet" tiles)
  for (const key of KEY_NAMES) for (const p of PROGRESSIONS) for (const c of buildProgression(key, p.id)) assert.ok(getChord(c), `${key} ${p.id}: ${c}`);
  assert.deepEqual(buildProgression('Bb', 'blues').slice(0, 5), ['Bb7', 'Bb7', 'Bb7', 'Bb7', 'Eb7']);
});
