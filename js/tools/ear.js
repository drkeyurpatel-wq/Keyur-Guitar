// tools/ear.js — ear training (synth only) and the fretboard note-finding game (microphone or tapping).

import { el } from '../core/dom.js';
import store from '../core/store.js';
import { midiToName } from '../core/music.js';
import { synth } from '../audio/synth.js';
import { fretboardView } from '../ui/diagrams.js';
import { CHORD_SETS, EAR_MODES, INTERVAL_LEVELS, earQuestion, fretboardQuestion, stringLabel } from './theory.js';
import {
  audioNow, callout, createBag, ensureToolStyles, micPanel, playEarSound, segmented, selectField, settings, strumAny, wakeAudio, fill,
} from './shared.js';

// ---------------------------------------------------------------------------------------------
// Ear training
// ---------------------------------------------------------------------------------------------

export function mountEarTrainer(container) {
  ensureToolStyles();
  const bag = createBag();
  bag.add(() => synth.stopAll());

  let mode = EAR_MODES[0].id;
  let hard = false;
  let chordSet = CHORD_SETS[0];
  let level = INTERVAL_LEVELS[0];
  let question = null;
  let answered = false;
  let correct = 0;
  let total = 0;
  let streak = 0;
  let lastChord = null;

  const introEl = el('p', { class: 'text-dim' }, '');
  const optionsHost = el('div', { class: 'tl-options' });
  const feedbackEl = el('div', { class: 'stack stack--sm', role: 'status', 'aria-live': 'polite' });
  const scoreEl = el('div', { class: 'cluster cluster--center gap-5' });
  const settingsHost = el('div', { class: 'stack stack--sm' });
  const compareHost = el('div', { class: 'stack stack--sm' });
  const playBtn = el('button', { type: 'button', class: 'btn btn--primary btn--lg', onClick: () => (question ? play() : next()) }, 'Play the first sound');
  const nextBtn = el('button', { type: 'button', class: 'btn btn--secondary hidden', onClick: next }, 'Next question');

  function best() {
    return store.get().drills[`ear:${mode}`]?.best || 0;
  }
  function drawScore() {
    const stat = (value, label) => el('div', { class: 'stat' }, el('div', { class: 'stat-value' }, String(value)), el('span', { class: 'stat-label' }, label));
    fill(scoreEl, stat(`${correct}/${total}`, 'Right'), stat(streak, 'In a row'), stat(best(), 'Best run'));
  }

  async function play() {
    if (!question || !(await wakeAudio())) return;
    synth.stopAll();
    playEarSound(question.play, audioNow() + 0.06);
  }

  function next() {
    const opts = { hard, chords: chordSet.chords, semitones: level.semitones, avoid: lastChord };
    question = earQuestion(mode, Math.random, opts);
    lastChord = question.play.type === 'chord' ? question.play.name : question.avoidKey || null;
    answered = false;
    fill(feedbackEl, );
    nextBtn.classList.add('hidden');
    playBtn.textContent = 'Play it again';
    optionsHost.className = question.options.length > 4 ? 'tl-options tl-options--wide' : 'tl-options';
    fill(optionsHost, ...question.options.map((label, i) =>
      el('button', { type: 'button', class: 'quiz-option', onClick: () => answer(i) }, label)));
    play();
  }

  function answer(i) {
    if (!question || answered) return;
    answered = true;
    total++;
    const right = i === question.answer;
    if (right) {
      correct++;
      streak++;
      if (streak > best()) store.recordDrill(`ear:${mode}`, streak);
    } else {
      streak = 0;
    }
    [...optionsHost.children].forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === question.answer) btn.classList.add('is-correct');
      else if (idx === i) btn.classList.add('is-wrong');
    });
    fill(feedbackEl, callout(right ? 'ok' : 'error', right ? 'Yes.' : `Not this time: it was "${question.options[question.answer]}".`, question.explain));
    nextBtn.classList.remove('hidden');
    drawScore();
    if (total % 10 === 0) store.logPractice(90);
  }

  function drawSettings() {
    const m = EAR_MODES.find((x) => x.id === mode);
    introEl.textContent = m.intro;
    fill(settingsHost, );
    fill(compareHost, );
    if (mode === 'higher-lower') {
      settingsHost.append(el('label', { class: 'switch' },
        el('input', { type: 'checkbox', checked: hard, onChange: (e) => { hard = e.target.checked; reset(); } }),
        el('span', { class: 'switch-track' }), el('span', {}, 'Small steps only (harder)')));
    } else if (mode === 'chord-id') {
      settingsHost.append(selectField('Chords to choose from', CHORD_SETS.map((s) => ({ value: s.id, label: s.label })), chordSet.id, (id) => {
        chordSet = CHORD_SETS.find((s) => s.id === id) || CHORD_SETS[0];
        reset();
      }).node);
      compareHost.append(
        el('span', { class: 'label' }, 'Hear a chord for comparison'),
        el('div', { class: 'cluster' }, chordSet.chords.map((c) =>
          el('button', {
            type: 'button', class: 'chip',
            onClick: async () => {
              if (!(await wakeAudio())) return;
              synth.stopAll();
              strumAny(c, 'D', audioNow() + 0.04);
            },
          }, c))));
    } else if (mode === 'interval') {
      settingsHost.append(selectField('Intervals to choose from', INTERVAL_LEVELS.map((l) => ({ value: l.id, label: l.label })), level.id, (id) => {
        level = INTERVAL_LEVELS.find((l) => l.id === id) || INTERVAL_LEVELS[0];
        reset();
      }).node);
    }
  }

  function reset() {
    synth.stopAll();
    question = null;
    answered = false;
    correct = 0;
    total = 0;
    streak = 0;
    fill(optionsHost, );
    fill(feedbackEl, );
    nextBtn.classList.add('hidden');
    playBtn.textContent = 'Play the first sound';
    drawSettings();
    drawScore();
  }

  const modeCtl = segmented(EAR_MODES.map((m) => ({ value: m.id, label: m.label })), mode, (v) => {
    mode = v;
    reset();
  }, 'Exercise');

  reset();
  container.append(
    el('div', { class: 'card' }, modeCtl, introEl, settingsHost),
    el('div', { class: 'card' },
      el('div', { class: 'cluster cluster--center' }, playBtn, nextBtn),
      optionsHost, feedbackEl, compareHost),
    el('div', { class: 'card' }, scoreEl),
    el('div', { class: 'callout callout--tip' },
      el('strong', {}, 'Five minutes is plenty. '),
      'Ears improve with short, regular sessions. Sing or hum what you hear before you answer: if you can sing it, you can find it on the guitar.'));
  return () => bag.run();
}

// ---------------------------------------------------------------------------------------------
// Fretboard note finder
// ---------------------------------------------------------------------------------------------

const RANGES = [
  { value: 3, label: 'Frets 0–3' },
  { value: 5, label: 'Frets 0–5' },
  { value: 12, label: 'Frets 0–12' },
];
const STRING_SETS = [
  { value: 'all', label: 'All six strings', strings: [6, 5, 4, 3, 2, 1] },
  { value: 'bass', label: 'Strings 6 and 5 (where chords get their names)', strings: [6, 5] },
  { value: 'middle', label: 'Strings 4 and 3', strings: [4, 3] },
  { value: 'treble', label: 'Strings 2 and 1', strings: [2, 1] },
];
const ROUND_SECONDS = 60;

export function mountFretboardGame(container) {
  ensureToolStyles();
  const bag = createBag();
  const micp = micPanel();
  bag.add(() => micp.destroy());
  bag.add(() => synth.stopAll());

  let mode = 'name'; // 'name' (tap the note name) | 'play' (play it, the microphone checks)
  let maxFret = 5;
  let naturalsOnly = true;
  let stringSet = STRING_SETS[0];
  let running = false;
  let q = null;
  let score = 0;
  let asked = 0;
  let endsAt = 0;
  let locked = false;
  let run = 0;
  let revealed = false;
  let ticker = null;
  let nextTimer = null;
  bag.add(() => {
    clearInterval(ticker);
    clearTimeout(nextTimer);
  });

  const leftHanded = Boolean(settings().leftHanded);
  const boardWrap = el('div', { class: 'tl-fret' });
  const promptEl = el('div', { class: 'text-xl bold text-center', role: 'status', 'aria-live': 'polite' }, 'Learn where every note lives.');
  const optionsHost = el('div', { class: 'tl-options' });
  const feedbackEl = el('div', { class: 'stack stack--sm' });
  const scoreEl = el('div', { class: 'stat-value' }, '0');
  const timeEl = el('div', { class: 'stat-value' }, `${ROUND_SECONDS}`);
  const bestEl = el('div', { class: 'stat-value' }, '–');
  const startBtn = el('button', { type: 'button', class: 'btn btn--primary btn--lg', onClick: () => (running ? finish(true) : begin()) }, 'Start a 60-second round');
  const showBtn = el('button', { type: 'button', class: 'btn btn--ghost hidden', onClick: reveal }, 'Show me where it is');

  const key = () => `fretboard:${mode}`;
  function drawBest() {
    const best = store.get().drills[key()]?.best;
    bestEl.textContent = best ? String(best) : '–';
  }
  function board(markers = []) {
    boardWrap.className = maxFret > 5 ? 'tl-fret' : 'tl-fret tl-fret--fit';
    fill(boardWrap, fretboardView({ frets: Math.max(5, maxFret), markers, leftHanded, label: 'Fretboard' }));
  }

  function ask() {
    clearTimeout(nextTimer);
    locked = false;
    run = 0;
    revealed = false;
    let candidate = null;
    for (let tries = 0; tries < 12; tries++) {
      candidate = fretboardQuestion(Math.random, { maxFret, naturalsOnly, strings: stringSet.strings, avoid: q });
      if (!q || candidate.midi !== q.midi) break;
    }
    q = candidate;
    asked++;
    fill(feedbackEl, );
    if (mode === 'name') {
      board([{ string: q.string, fret: q.fret, label: '?', color: 'primary', pulse: true }]);
      promptEl.textContent = `Which note is this? ${stringLabel(q.string)}, ${q.fret === 0 ? 'open' : `fret ${q.fret}`}.`;
      fill(optionsHost, ...q.options.map((label, i) =>
        el('button', { type: 'button', class: 'quiz-option', onClick: () => answerName(i) }, label)));
    } else {
      board([]);
      promptEl.textContent = `Play ${q.note} on the ${stringLabel(q.string)} (string ${q.string}).`;
      fill(optionsHost, );
      showBtn.classList.remove('hidden');
    }
  }

  function answerName(i) {
    if (!running || locked) return;
    locked = true;
    const right = i === q.answer;
    if (right) score++;
    scoreEl.textContent = String(score);
    [...optionsHost.children].forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.answer) btn.classList.add('is-correct');
      else if (idx === i) btn.classList.add('is-wrong');
    });
    board([{ string: q.string, fret: q.fret, label: q.note, color: right ? 'ok' : 'err' }]);
    nextTimer = setTimeout(ask, right ? 450 : 1300);
  }

  function reveal() {
    if (!running || mode !== 'play' || !q) return;
    revealed = true;
    board([{ string: q.string, fret: q.fret, label: q.note, color: 'primary', pulse: true }]);
    fill(feedbackEl, el('p', { class: 'text-dim text-center' }, `${q.note} is at ${q.fret === 0 ? 'the open string' : `fret ${q.fret}`}. Play it to move on (no point for this one).`));
  }

  bag.add(micp.listener.on('pitch', (p) => {
    if (!running || mode !== 'play' || locked || !q || p.clarity < 0.8) return;
    if (p.nearestMidi !== q.midi) {
      run = 0;
      return;
    }
    run++;
    if (run < 2) return;
    locked = true;
    if (!revealed) score++;
    scoreEl.textContent = String(score);
    board([{ string: q.string, fret: q.fret, label: q.note, color: 'ok' }]);
    fill(feedbackEl, el('p', { class: 'text-ok text-center bold' }, `Yes: ${midiToName(q.midi)} at ${q.fret === 0 ? 'the open string' : `fret ${q.fret}`}.`));
    nextTimer = setTimeout(ask, 650);
  }));

  async function begin() {
    if (mode === 'play') {
      if (!(await micp.start())) return;
    } else {
      await wakeAudio();
    }
    running = true;
    score = 0;
    asked = 0;
    q = null;
    scoreEl.textContent = '0';
    startBtn.textContent = 'Stop';
    setControlsDisabled(true);
    endsAt = performance.now() + ROUND_SECONDS * 1000;
    ticker = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - performance.now()) / 1000));
      timeEl.textContent = String(left);
      if (left <= 0) finish(false);
    }, 200);
    ask();
  }

  function finish(stopped) {
    if (!running) return;
    running = false;
    clearInterval(ticker);
    clearTimeout(nextTimer);
    micp.stop();
    startBtn.textContent = 'Start a 60-second round';
    showBtn.classList.add('hidden');
    fill(optionsHost, );
    setControlsDisabled(false);
    timeEl.textContent = String(ROUND_SECONDS);
    board([]);
    if (stopped) {
      promptEl.textContent = 'Stopped. Nothing was saved.';
      fill(feedbackEl, );
      return;
    }
    const saved = store.recordDrill(key(), score);
    store.logPractice(ROUND_SECONDS);
    drawBest();
    promptEl.textContent = `Time! ${score} note${score === 1 ? '' : 's'} found.`;
    fill(feedbackEl, callout(saved.isBest ? 'ok' : 'tip', saved.isBest ? 'A new best.' : `Your best is ${saved.best}.`,
      score >= 20 ? 'You know this area well: widen the fret range or switch off "natural notes only".'
        : 'Tip: memorise the open strings (E A D G B e) and frets 3 and 5 on the two thickest strings first. Every chord name comes from there.'));
  }

  const controls = [];
  function setControlsDisabled(disabled) {
    controls.forEach((node) => node.querySelectorAll('button, select, input').forEach((c) => { c.disabled = disabled; }));
  }
  const modeCtl = segmented([{ value: 'name', label: 'Name the note (tap)' }, { value: 'play', label: 'Play the note (microphone)' }], mode, (v) => {
    mode = v;
    drawBest();
    promptEl.textContent = v === 'play' ? 'I name a note and a string; you find it and play it.' : 'I point at a place on the neck; you name the note.';
  }, 'Game');
  const rangeCtl = segmented(RANGES, maxFret, (v) => {
    maxFret = v;
    board([]);
  }, 'Fret range');
  const stringsSel = selectField('Strings', STRING_SETS.map((s) => ({ value: s.value, label: s.label })), stringSet.value, (v) => {
    stringSet = STRING_SETS.find((s) => s.value === v) || STRING_SETS[0];
  });
  const naturalSwitch = el('label', { class: 'switch' },
    el('input', { type: 'checkbox', checked: true, onChange: (e) => { naturalsOnly = e.target.checked; } }),
    el('span', { class: 'switch-track' }), el('span', {}, 'Natural notes only (no sharps or flats)'));
  const settingsCard = el('div', { class: 'card' },
    el('div', { class: 'field' }, el('span', { class: 'label' }, 'Game'), modeCtl),
    el('div', { class: 'field' }, el('span', { class: 'label' }, 'Fret range'), rangeCtl),
    stringsSel.node, naturalSwitch);
  controls.push(settingsCard);

  board([]);
  drawBest();
  container.append(
    el('div', { class: 'card' },
      el('div', { class: 'cluster cluster--center gap-5' },
        el('div', { class: 'stat' }, scoreEl, el('span', { class: 'stat-label' }, 'Found')),
        el('div', { class: 'stat' }, timeEl, el('span', { class: 'stat-label' }, 'Seconds')),
        el('div', { class: 'stat' }, bestEl, el('span', { class: 'stat-label' }, 'Best'))),
      promptEl, boardWrap, optionsHost, feedbackEl,
      el('div', { class: 'cluster cluster--center' }, startBtn, showBtn),
      micp.node),
    settingsCard,
    el('div', { class: 'callout callout--tip' },
      el('strong', {}, 'How the neck is laid out. '),
      'Each fret is one step up the musical alphabet with its sharps: E, F, F#, G, G#, A, A#, B, C, C#, D, D#, and round again. There is no sharp between B and C or between E and F. Fret 12 is the open string again, one octave up.'));
  return () => bag.run();
}
