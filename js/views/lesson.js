// views/lesson.js — the step-by-step lesson runner (#/lesson/<id>, optionally #/lesson/<id>/<step number>).
//
// Renders every Step type of the content contract: text, figure, chord, strum, exercise, drill (chord-change,
// tuner, scale) and quiz. Exercises run in the shared player (ui/player.js); the chord check, strum demo and
// drills come from tools/drills.js.

import { el, clear, toast, openModal, navigate } from '../core/dom.js';
import store, { dayString } from '../core/store.js';
import { getLesson, levelOf, nextLesson, previousLesson, isUnlocked } from '../data/curriculum.js';
import { getChord } from '../core/music.js';
import { changeDrillKey, secondsOn } from '../core/plan.js';
import { syncAchievements } from '../data/achievements.js';
import { chordLabel, figure, strumSlots } from '../ui/diagrams.js';
import { synth } from '../audio/synth.js';
import { mountPlayer } from '../ui/player.js';
import { mountChordCheck, mountStrumDemo, mountChordChangeDrill, mountTunerDrill, mountScaleDrill, mountEarDrill, mountSelfCheck } from '../tools/drills.js';
import { mountBackingTrack } from '../tools/explore.js';
import { PROGRESSIONS, keyLabel } from '../tools/theory.js';
import { ensureShellStyles, mountComponent, safely, icon, celebrate, percent, linkAppNames } from './shell-common.js';


const FINGER_NAMES = ['', 'index', 'middle', 'ring', 'little'];
const SCALE_NAMES = { major: 'major', naturalMinor: 'natural minor', minorPentatonic: 'minor pentatonic', majorPentatonic: 'major pentatonic', blues: 'blues' };
const KIND_LABELS = { text: 'Read', figure: 'Look', chord: 'Chord', strum: 'Strum', exercise: 'Play', drill: 'Drill', quiz: 'Quiz' };


const leftHanded = () => Boolean(store.get().settings.leftHanded);
const prettyChords = (chords) => chords.map(chordLabel).join(' → ');

/** 'Em' → "The Em chord", 'Em_easy' → "The easy Em chord", 'F_barre' → "The full-barre F chord". */
function chordTitle(key) {
  const variant = String(key).split('_')[1];
  const kind = variant === 'easy' ? 'easy ' : variant === 'barre' ? 'full-barre ' : variant === 'rock' ? 'four-finger ' : '';
  return `The ${kind}${chordLabel(key)} chord`;
}

function stepTitle(step) {
  switch (step.type) {
    case 'text': return step.title || 'Read';
    case 'figure': return 'Take a look';
    case 'chord': return chordTitle(step.chord);
    case 'strum': return 'Strumming pattern';
    case 'exercise': return step.title || 'Play along';
    case 'quiz': return 'Quick check';
    case 'drill':
      if (step.drill === 'chord-change') return `One-minute changes: ${prettyChords(step.chords || [])}`;
      if (step.drill === 'tuner') return step.listenOnly ? 'Meet the tuner (just listen)' : 'Tune your guitar';
      if (step.drill === 'scale') return `Scale practice: ${step.root} ${SCALE_NAMES[step.scale] || step.scale}`;
      if (step.drill === 'ear') return step.title || 'Ear check';
      if (step.drill === 'backing') return step.title || 'Jam with the band';
      if (step.drill === 'record') return step.title || 'Record yourself and compare';
      return 'Drill';
    default: return 'Step';
  }
}

/** Best accuracy recorded for an exercise chart, and whether that passes. */
function exerciseStatus(step) {
  const record = store.get().songs[step.chart?.id];
  const best = record ? Number(record.bestAccuracy) || 0 : 0;
  const pass = Number(step.passAccuracy) || 0.7;
  return { played: Boolean(record && record.plays > 0), best, pass, passed: Boolean(record) && best >= pass };
}

// ---------------------------------------------------------------------------------------------
// Step renderers: each returns { node, cleanup? }
// ---------------------------------------------------------------------------------------------

function renderText(step) {
  return { node: el('div', { class: 'prose', html: linkAppNames(step.html) }) };
}

function renderFigure(step) {
  const art = figure(step.figure, { markers: step.markers, leftHanded: leftHanded() });
  return { node: el('figure', { class: 'figure' }, art, step.caption ? el('figcaption', { class: 'figure-caption' }, step.caption) : null) };
}

function fingeringLines(name) {
  const shape = getChord(name);
  if (!shape) return [];
  const lines = [];
  if (shape.barre) {
    lines.push(el('li', {}, `Finger 1 (index) lies flat across fret ${shape.barre.fret}, from string ${shape.barre.fromString} to string ${shape.barre.toString}.`));
  }
  const byFinger = new Map();
  shape.frets.forEach((fret, i) => {
    const string = 6 - i;
    const finger = shape.fingers[i];
    if (fret > 0 && finger > 0 && !(shape.barre && finger === shape.barre.finger && fret === shape.barre.fret)) {
      if (!byFinger.has(finger)) byFinger.set(finger, []);
      byFinger.get(finger).push({ string, fret });
    }
  });
  for (const finger of [...byFinger.keys()].sort()) {
    for (const { string, fret } of byFinger.get(finger)) {
      lines.push(el('li', {}, `Finger ${finger} (${FINGER_NAMES[finger]}) on string ${string}, fret ${fret}.`));
    }
  }
  const open = [];
  const muted = [];
  shape.frets.forEach((fret, i) => {
    if (fret === 0) open.push(6 - i);
    if (fret < 0) muted.push(6 - i);
  });
  const list = (arr) => (arr.length === 1 ? `string ${arr[0]}` : `strings ${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`);
  if (open.length) lines.push(el('li', {}, `Open (no finger): ${list(open)}.`));
  if (muted.length) lines.push(el('li', {}, `Do not play ${list(muted)}.`));
  return lines;
}

function renderChord(step) {
  const name = step.chord;
  // The chord box, "hear it" and "check my chord" are one widget (tools/drills.js).
  const widget = el('div', { class: 'sh-chord-diagram' });
  const cleanupCheck = mountComponent(widget, mountChordCheck, { chord: name });
  const lines = fingeringLines(name);
  const node = el(
    'div',
    { class: 'stack' },
    el(
      'div',
      { class: 'sh-chord-top' },
      widget,
      el(
        'div',
        { class: 'sh-chord-info' },
        lines.length ? el('div', {}, el('h3', { class: 'section-title' }, 'Where the fingers go'), el('ul', { class: 'sh-fingering' }, lines)) : null,
        step.tips?.length ? el('div', {}, el('h3', { class: 'section-title' }, 'How to play it'), el('ul', { class: 'tip-list' }, step.tips.map((t) => el('li', {}, t)))) : null,
      ),
    ),
    step.commonMistakes?.length
      ? el('div', {}, el('h3', { class: 'section-title' }, 'If it does not sound right'), el('ul', { class: 'mistake-list' }, step.commonMistakes.map((t) => el('li', {}, t))))
      : null,
    el('p', { class: 'hint' }, 'The listening is a helpful guess: it can usually tell whether the chord is right and which string sounds quiet, but your own ears have the final say.'),
  );
  return { node, cleanup: cleanupCheck };
}

function strumWords(pattern, beatsPerBar) {
  const slots = strumSlots(pattern, beatsPerBar);
  return slots.map((s) => (s.kind === 'rest' ? `(${s.count || '·'})` : `${s.kind === 'muted' ? 'chuck' : s.kind} on ${s.count || 'the beat'}`)).join(', ');
}

function renderStrum(step, lesson, index) {
  // Demonstrate on the most recent chord taught in this lesson, so it sounds like what the learner is holding.
  let chord = 'Em';
  for (let i = index; i >= 0; i--) {
    const s = lesson.steps[i];
    if (s.type === 'chord' && getChord(s.chord)) {
      chord = s.chord;
      break;
    }
  }
  const host = el('div', { class: 'card card--flat stack' });
  const cleanup = mountComponent(host, mountStrumDemo,
    { pattern: step.pattern, beatsPerBar: step.beatsPerBar || 4, bpm: step.bpm || 80, chord, tips: step.tips, onDone: () => {} });
  const node = el(
    'div',
    { class: 'stack' },
    el('p', { class: 'text-dim' }, `${step.beatsPerBar || 4} beats in a bar at ${step.bpm || 80} beats per minute. Arrows show which way the hand moves; faint arrows are silent swings that keep your hand in time.`),
    host,
    el('p', { class: 'sr-only' }, `Pattern: ${strumWords(step.pattern, step.beatsPerBar || 4)}.`),
    step.tips?.length ? el('div', {}, el('h3', { class: 'section-title' }, 'How to play it'), el('ul', { class: 'tip-list' }, step.tips.map((t) => el('li', {}, t)))) : null,
  );
  return { node, cleanup };
}

function renderDrill(step) {
  const host = el('div', { class: 'card card--flat stack' });
  let intro = null;
  let cleanup = null;
  if (step.drill === 'chord-change') {
    const chords = step.chords || [];
    const seconds = step.seconds || 60;
    const target = step.target || 20;
    const best = store.get().drills[changeDrillKey(chords)]?.best;
    intro = el('div', { class: 'stack stack--sm' },
      el('p', {}, 'Timed chord changes are the quickest way to make your fingers find a chord without thinking. Land every chord cleanly before you move on; the number climbs by itself over a few days.'),
      el('div', { class: 'cluster' },
        el('span', { class: 'badge badge--primary' }, `Goal: ${target} changes`),
        best ? el('span', { class: 'badge badge--ok' }, `Your best: ${best}`) : null));
    cleanup = mountComponent(host, mountChordChangeDrill, { chords, seconds, target, onDone: () => {} });
  } else if (step.drill === 'tuner') {
    intro = step.listenOnly
      ? el('p', {}, el('strong', {}, 'Just listen for now: do not turn anything yet. '), 'Pluck one string at a time, let it ring and watch the needle find it. Tuning itself (which peg, which way, how far) is the whole of the next lesson.')
      : el('p', {}, 'Tune every string before you play. Pluck one string at a time and let it ring; turn the tuning peg slowly until the needle sits in the middle.');
    cleanup = mountComponent(host, mountTunerDrill, { listenOnly: Boolean(step.listenOnly), onDone: (r) => toast(r && r.complete ? 'All six strings are in tune.' : 'Good. On with the lesson.', 'success') });
  } else if (step.drill === 'scale') {
    intro = el('p', {}, `Play the ${step.root} ${SCALE_NAMES[step.scale] || step.scale} scale up and down at ${step.bpm || 66} beats per minute, one note per click. Even and clean matters more than fast.`);
    cleanup = mountComponent(host, mountScaleDrill, { root: step.root, scale: step.scale, bpm: step.bpm || 66, onDone: () => {} });
  } else if (step.drill === 'ear') {
    intro = el('p', {}, step.intro || 'Listen, then answer. Nothing is held against you: wrong answers are how the ear learns.');
    cleanup = mountComponent(host, mountEarDrill, { mode: step.mode, chords: step.chords, semitones: step.semitones, questions: step.questions || 8, pass: step.pass || 6, id: step.id, onDone: () => {} });
  } else if (step.drill === 'backing') {
    const prog = PROGRESSIONS.find((x) => x.id === step.progression);
    intro = el('div', { class: 'stack stack--sm' },
      el('p', {}, step.intro || 'The band plays the chords round and round; you play single notes over the top. Nothing is scored here.'),
      el('div', { class: 'cluster' },
        el('span', { class: 'badge badge--primary' }, prog && prog.id === 'blues' ? `Blues in ${step.key}` : `Key: ${keyLabel(step.key, prog ? prog.mode : 'major')}`),
        prog ? el('span', { class: 'badge' }, prog.name) : null,
        step.minutes ? el('span', { class: 'badge' }, `Aim for ${step.minutes} minute${step.minutes === 1 ? '' : 's'}`) : null));
    host.className = 'stack';
    cleanup = mountComponent(host, mountBackingTrack, { key: step.key, progression: step.progression, bpm: step.bpm });
  } else if (step.drill === 'record') {
    intro = el('p', {}, step.intro || 'The microphone cannot judge this technique, so be your own teacher: record a few seconds, then listen to yourself next to the app playing the same thing.');
    cleanup = mountComponent(host, mountSelfCheck, { chart: step.chart, seconds: step.seconds || 8, listenFor: step.listenFor || [] });
  } else {
    intro = el('p', { class: 'callout' }, 'This practice activity is not available in this version of the app. Carry on with the next step.');
  }
  return { node: el('div', { class: 'stack' }, intro, cleanup ? host : null), cleanup };
}

function renderQuiz(step, memory) {
  const questions = step.questions || [];
  const answers = memory.answers || (memory.answers = new Array(questions.length).fill(null));
  const summary = el('p', { class: 'text-dim', role: 'status' });
  const updateSummary = () => {
    const answered = answers.filter((a) => a !== null).length;
    const right = answers.filter((a, i) => a === questions[i].answer).length;
    summary.textContent = answered < questions.length
      ? `${answered} of ${questions.length} answered.`
      : `You got ${right} of ${questions.length}. ${right === questions.length ? 'Spot on.' : 'Read the explanations, then carry on. Nothing here is held against you.'}`;
  };
  const cards = questions.map((question, qi) => {
    const explain = el('p', { class: 'callout hidden', 'aria-live': 'polite' });
    const buttons = question.options.map((option, oi) =>
      el('button', { type: 'button', class: 'quiz-option', onClick: () => choose(oi) }, option));
    const paint = () => {
      const chosen = answers[qi];
      if (chosen === null) return;
      buttons.forEach((b, oi) => {
        b.disabled = true;
        b.classList.toggle('is-correct', oi === question.answer);
        b.classList.toggle('is-wrong', oi === chosen && chosen !== question.answer);
        if (oi === question.answer) b.setAttribute('aria-label', `${question.options[oi]} (correct answer)`);
        else if (oi === chosen) b.setAttribute('aria-label', `${question.options[oi]} (your answer, not correct)`);
      });
      const right = chosen === question.answer;
      explain.className = `callout ${right ? 'callout--ok' : 'callout--warn'}`;
      clear(explain).append(el('strong', {}, right ? 'Correct. ' : 'Not quite. '), question.explain || '');
    };
    function choose(oi) {
      if (answers[qi] !== null) return;
      answers[qi] = oi;
      paint();
      updateSummary();
    }
    paint();
    return el('div', { class: 'card stack stack--sm' },
      el('p', { class: 'sh-quiz-q' }, questions.length > 1 ? `${qi + 1}. ${question.q}` : question.q),
      el('div', { class: 'stack stack--sm', role: 'group', 'aria-label': 'Answers' }, buttons),
      explain);
  });
  updateSummary();
  return { node: el('div', { class: 'stack' }, cards, summary) };
}

// ---------------------------------------------------------------------------------------------
// The view
// ---------------------------------------------------------------------------------------------

function problemCard(title, message, actions) {
  return el('section', { class: 'card empty-state' }, el('h1', { class: 'empty-state-title' }, title), el('p', { class: 'text-dim' }, message), el('div', { class: 'cluster cluster--center' }, actions));
}

export default {
  id: 'lesson',
  title: 'Lesson',

  mount(container, params = []) {
    ensureShellStyles();
    const lessonId = params[0];
    const lesson = getLesson(lessonId);

    if (!lesson) {
      container.append(problemCard('Lesson not found', 'This lesson does not exist. It may have been renamed.', [el('a', { class: 'btn btn--primary', href: '#/learn' }, 'See all lessons')]));
      return null;
    }
    const level = levelOf(lessonId);
    if (!isUnlocked(lessonId, store.get())) {
      const prev = previousLesson(lessonId);
      container.append(problemCard(
        'This lesson is still locked',
        prev ? `Finish "${prev.title}" first. Each lesson builds on the one before it.` : 'Finish the earlier lessons first.',
        [
          prev ? el('a', { class: 'btn btn--primary', href: `#/lesson/${prev.id}` }, 'Go to the previous lesson') : null,
          el('a', { class: 'btn btn--secondary', href: '#/learn' }, 'See all lessons'),
          el('a', { class: 'btn btn--ghost', href: '#/settings' }, 'Unlock everything in Settings'),
        ],
      ));
      return null;
    }

    document.title = `${lesson.title} · Guitar Teacher`;
    const steps = lesson.steps || [];
    const INTRO = -1;
    const DONE = steps.length;
    const memory = steps.map(() => ({}));
    let index = INTRO;
    let stepCleanup = null;
    let finishInfo = null;
    let nextOverride = null; // an exercise step turns the big button into "Start playing" until it has been tried
    const mountedAt = Date.now();
    document.body.classList.add('has-action-bar');

    // Where to open: an explicit step in the address, else where the learner left off, else the overview.
    const requested = Number.parseInt(params[1], 10);
    const saved = Number(store.get().steps[lessonId]) || 0;
    if (Number.isInteger(requested) && requested >= 1 && requested <= steps.length) index = requested - 1;
    else if (!store.get().lessons[lessonId]?.done && saved > 0) index = Math.min(saved, steps.length - 1);

    // Practice time: count the time this lesson is on screen (at most six minutes per step without moving on).
    // The player and the drills log their own playing time, so only the remainder is added here.
    let timeMark = Date.now();
    let stepBudget = 360;
    let loggedMark = secondsOn(store.get(), dayString());
    const flushTime = () => {
      const now = Date.now();
      const today = dayString();
      const loggedNow = secondsOn(store.get(), today);
      const byOthers = Math.max(0, loggedNow - loggedMark);
      const onScreen = document.hidden ? 0 : Math.min(stepBudget, Math.round((now - timeMark) / 1000));
      const mine = Math.max(0, onScreen - byOthers);
      timeMark = now;
      if (mine >= 5) {
        stepBudget -= mine;
        store.logPractice(mine);
      }
      loggedMark = secondsOn(store.get(), today);
    };
    const onVisibility = () => {
      if (document.hidden) flushTime();
      else timeMark = Date.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const backLink = el('a', { class: 'back-link', href: '#/learn' }, `‹ Level ${level.level}: ${level.title}`);
    const meta = el('span', {});
    const stepsButton = el('button', { type: 'button', class: 'btn btn--ghost', onClick: () => openStepList() }, icon('list'), 'All steps');
    const bar = el('div', { class: 'progress-bar' });
    const progress = el('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(steps.length), 'aria-label': 'Lesson progress' }, bar);
    const head = el('header', { class: 'sh-lesson-head' },
      backLink,
      el('h1', { class: 'sh-lesson-title' }, lesson.title),
      el('div', { class: 'sh-lesson-meta' }, meta, stepsButton),
      progress);
    const body = el('div', { class: 'lesson-step' });
    const backBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => go(index - 1) }, 'Back');
    const nextBtn = el('button', { type: 'button', class: 'btn btn--primary btn--lg', onClick: () => advance() }, 'Next');
    const actionBar = el('div', { class: 'action-bar' }, backBtn, nextBtn);
    container.append(head, body, actionBar);

    function setNext(label, kind = 'primary') {
      nextBtn.textContent = label;
      nextBtn.className = `btn btn--${kind} btn--lg`;
    }

    function openStepList() {
      const furthest = Math.max(Number(store.get().steps[lessonId]) || 0, index);
      let close = () => {};
      const rows = steps.map((step, i) => {
        let state = '';
        if (step.type === 'exercise') {
          const status = exerciseStatus(step);
          state = status.passed ? `Passed (${percent(status.best)})` : status.played ? `Best ${percent(status.best)}` : 'Not played yet';
        }
        return el('li', {}, el('button', {
          type: 'button', class: ['sh-step-link', i === index && 'is-current'],
          'aria-current': i === index ? 'step' : null,
          onClick: () => {
            close();
            go(i);
          },
        },
        el('span', { class: 'sh-step-kind' }, `${i + 1}. ${KIND_LABELS[step.type] || 'Step'}`),
        el('span', { class: 'grow' }, stepTitle(step)),
        state ? el('span', { class: 'sh-step-state' }, state) : i <= furthest ? el('span', { class: 'sh-step-state' }, 'Seen') : null));
      });
      close = openModal({
        title: 'Steps in this lesson',
        content: el('ol', { class: 'sh-step-list' }, rows),
        actions: [{ label: 'Close' }],
      });
    }

    function mountStep(step, i) {
      switch (step.type) {
        case 'text': return renderText(step);
        case 'figure': return renderFigure(step);
        case 'chord': return renderChord(step);
        case 'strum': return renderStrum(step, lesson, i);
        case 'exercise': return renderExercise(step);
        case 'drill': return renderDrill(step);
        case 'quiz': return renderQuiz(step, memory[i]);
        default: return { node: el('p', { class: 'callout' }, 'This kind of step is not supported in this version of the app. Carry on with the next one.') };
      }
    }

    function renderExercise(step) {
      const statusLine = el('div', { class: 'cluster', 'aria-live': 'polite' });
      const feedback = el('div', { 'aria-live': 'polite' });
      const paintStatus = () => {
        const status = exerciseStatus(step);
        clear(statusLine).append(
          status.passed
            ? el('span', { class: 'badge badge--ok' }, `Passed · best ${percent(status.best)}`)
            : el('span', { class: 'badge' }, `To pass: ${percent(status.pass)} accuracy`),
        );
        if (!status.passed && status.played) statusLine.append(el('span', { class: 'badge badge--warn' }, `Your best: ${percent(status.best)}`));
        if (steps[index] !== step) return;
        if (status.passed) {
          nextOverride = null;
          setNext(index === steps.length - 1 ? 'Finish lesson' : 'Next', 'primary');
        } else if (!status.played && !startedOnce) {
          // Nothing attempted yet: the big button starts the exercise; skipping is a quiet link underneath.
          setNext('Start playing', 'primary');
          nextOverride = () => {
            const start = playerHost.querySelector('[data-action="start"]');
            startedOnce = true;
            if (start) start.click();
            else playerHost.scrollIntoView({ block: 'start' });
            paintStatus();
          };
        } else {
          nextOverride = null;
          setNext("I'll come back to this", 'secondary');
        }
        skipLink.classList.toggle('hidden', status.passed || status.played || startedOnce);
      };
      let startedOnce = false;
      const skipLink = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', dataset: { action: 'skip-exercise' }, onClick: () => { nextOverride = null; advance(); } }, 'Skip this exercise for now');
      const playerHost = el('div', { class: 'sh-rel' });
      const mem = memory[steps.indexOf(step)];
      mem.plays = store.get().songs[step.chart?.id]?.plays ?? 0;
      let wasPassed = exerciseStatus(step).passed;
      const pass = Number(step.passAccuracy) || 0.7;
      const onDone = (summary) => {
        const accuracy = Math.max(0, Math.min(1, Number(summary?.accuracy) || 0));
        // The player saves each run before it reports here; if a build of it does not, save the result now.
        const plays = store.get().songs[step.chart.id]?.plays ?? 0;
        if (plays <= mem.plays && summary && Number.isFinite(Number(summary.accuracy))) store.recordPlay(step.chart.id, summary);
        mem.plays = store.get().songs[step.chart.id]?.plays ?? 0;
        clear(feedback);
        startedOnce = true;
        // A lesson that had only been read through is completed for real by the first exercise played.
        if (store.get().lessons[lessonId]?.read) {
          const got = store.completeLesson(lessonId, accuracy, { played: true });
          if (got.xpGained) toast(`Lesson completed: +${got.xpGained} XP.`, 'success');
          safely(() => syncAchievements(store));
        }
        if (accuracy >= pass) {
          if (!wasPassed) {
            celebrate(playerHost);
            toast('Exercise passed. Nicely played.', 'success');
          }
          wasPassed = true;
          feedback.append(el('p', { class: 'callout callout--ok' }, el('strong', {}, `Passed with ${percent(accuracy)}. `),
            'Play it again for a higher score, or move on.'));
        } else {
          feedback.append(el('p', { class: 'callout' }, el('strong', {}, `${percent(accuracy)} this time; ${percent(pass)} passes. `),
            'Try again a little slower, or use "Wait for me" mode. You can also move on and come back to this later.'));
        }
        paintStatus();
      };
      const cleanup = mountComponent(playerHost, mountPlayer,
        { chart: step.chart, passAccuracy: step.passAccuracy, startMode: step.startMode, title: step.title, onDone });
      paintStatus();
      const node = el('div', { class: 'stack' },
        step.instructions ? el('p', { class: 'text-lg' }, step.instructions) : null,
        statusLine,
        playerHost,
        feedback,
        el('div', { class: 'cluster cluster--center' }, skipLink));
      const onPlayerStart = () => { startedOnce = true; paintStatus(); };
      playerHost.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('[data-action="start"]')) onPlayerStart(); });
      return { node, cleanup: () => {
        nextOverride = null;
        cleanup();
        document.body.classList.remove('play-mode');
      } };
    }

    function renderIntro() {
      const done = Boolean(store.get().lessons[lessonId]?.done);
      const exercises = steps.filter((s) => s.type === 'exercise').length;
      return el('div', { class: 'stack' },
        el('p', { class: 'text-lg' }, lesson.summary || ''),
        el('div', { class: 'cluster' },
          el('span', { class: 'sh-pill' }, icon('clock'), `About ${lesson.minutes || 10} minutes`),
          el('span', { class: 'sh-pill' }, `${steps.length} steps`),
          exercises ? el('span', { class: 'sh-pill' }, `${exercises} to play`) : null,
          done ? el('span', { class: 'badge badge--ok' }, 'Completed') : null),
        lesson.goals?.length
          ? el('div', { class: 'card' }, el('h2', { class: 'card-title' }, 'By the end you will'), el('ul', { class: 'tip-list' }, lesson.goals.map((g) => el('li', {}, g))))
          : null,
        el('p', { class: 'text-dim' }, 'Have your guitar in your lap and in tune. Go at your own pace: you can repeat any step, and skip a playing exercise and come back to it.'),
        el('div', { class: 'cluster' }, el('a', { class: 'btn btn--ghost', href: '#/tuner' }, icon('tuner'), 'Tune first')));
    }

    function finishLesson() {
      const exercises = steps.filter((s) => s.type === 'exercise');
      const statuses = exercises.map((s) => ({ step: s, ...exerciseStatus(s) }));
      const accuracy = statuses.length ? statuses.reduce((n, s) => n + s.best, 0) / statuses.length : 1;
      const xpBefore = store.get().xp;
      const streakBefore = store.get().streak.count;
      // "Played" means something was actually tried: an exercise attempted, a quiz answered, or (in a lesson
      // with neither) a couple of minutes spent on it. Tapping Next through every screen is only "read".
      const attempted = statuses.some((s) => s.played);
      const quizzed = memory.some((m) => Array.isArray(m.answers) && m.answers.some((a) => a !== null));
      const minutesIn = (Date.now() - mountedAt) / 60000;
      const played = statuses.length ? attempted : quizzed || minutesIn >= Math.min(2, (lesson.minutes || 10) / 5);
      const result = store.completeLesson(lessonId, accuracy, { played });
      store.setStep(lessonId, steps.length - 1);
      const unlocked = safely(() => syncAchievements(store)) || [];
      finishInfo = {
        firstTime: result.firstTime,
        xp: store.get().xp - xpBefore,
        streak: store.get().streak.count,
        streakGrew: store.get().streak.count > streakBefore,
        accuracy,
        pending: statuses.filter((s) => !s.passed),
        hadExercises: statuses.length > 0,
        unlocked,
        read: Boolean(store.get().lessons[lessonId]?.read),
      };
    }

    function renderDone() {
      const info = finishInfo || { firstTime: false, xp: 0, streak: store.get().streak.count, streakGrew: false, accuracy: store.get().lessons[lessonId]?.best ?? 1, pending: [], hadExercises: false, unlocked: [] };
      const next = nextLesson(lessonId);
      const nextLevel = next ? levelOf(next.id) : null;
      const levelFinished = !next || nextLevel.level !== level.level;
      const readOnly = Boolean(info.read ?? store.get().lessons[lessonId]?.read);
      const hero = readOnly
        ? el('section', { class: 'card sh-done-hero', dataset: { role: 'lesson-read' } },
          el('p', { class: 'card-kicker' }, 'Lesson read'),
          el('h2', { class: 'sh-done-title' }, 'Now play it'),
          el('p', { class: 'text-dim' }, info.hadExercises
            ? `You have been through "${lesson.title}" without playing any of its exercises. The lesson's 50 XP, and its tick on the course map, arrive when you have played at least one of them. The next lesson is open if you want to look ahead.`
            : `You went through "${lesson.title}" very quickly. Its 50 XP arrive when you have spent a little time on it or answered its quiz. The next lesson is open if you want to look ahead.`))
        : el('section', { class: 'card card--ok sh-done-hero' },
        el('p', { class: 'card-kicker' }, levelFinished ? `Level ${level.level} complete` : 'Lesson complete'),
        el('h2', { class: 'sh-done-title' }, levelFinished && !next ? 'You finished the whole course' : 'Well played'),
        el('p', { class: 'text-dim' }, `You finished "${lesson.title}".`),
        el('div', { class: 'results-grid' },
          el('div', { class: 'hud-stat' }, el('span', { class: 'hud-value' }, info.xp > 0 ? `+${info.xp}` : '0'), el('span', { class: 'hud-label' }, 'XP earned')),
          el('div', { class: 'hud-stat' }, el('span', { class: 'hud-value' }, String(info.streak)), el('span', { class: 'hud-label' }, info.streak === 1 ? 'Day streak' : 'Days in a row')),
          el('div', { class: 'hud-stat' }, el('span', { class: 'hud-value' }, info.hadExercises ? percent(info.accuracy) : 'Done'), el('span', { class: 'hud-label' }, info.hadExercises ? 'Exercise score' : 'All steps')),
        ));
      if (info.firstTime && !readOnly) setTimeout(() => celebrate(hero, 30), 60);

      const parts = [hero];
      if (info.unlocked.length) {
        parts.push(el('div', { class: 'callout callout--ok' }, el('strong', {}, info.unlocked.length === 1 ? 'Badge earned: ' : 'Badges earned: '), info.unlocked.map((a) => a.title).join(', '), '.'));
      }
      if (info.pending.length) {
        parts.push(el('section', { class: readOnly ? 'card card--accent' : 'card' },
          el('h3', { class: 'card-title' }, readOnly ? 'Play these to complete the lesson' : info.pending.length === 1 ? 'One exercise to come back to' : `${info.pending.length} exercises to come back to`),
          el('p', { class: 'text-dim text-sm' }, readOnly ? 'Start with the first one. "Wait for me" mode gives you all the time you need.' : 'The lesson counts as done. These are worth another go when your fingers are fresh; passing them raises your lesson score.'),
          el('div', { class: 'list' }, info.pending.map((s) => el('button', { type: 'button', class: 'list-item', onClick: () => go(steps.indexOf(s.step)) },
            el('span', { class: 'list-item-main' }, el('span', { class: 'list-item-title' }, s.step.title || 'Exercise'),
              el('span', { class: 'list-item-sub' }, s.played ? `Best ${percent(s.best)}, passes at ${percent(s.pass)}` : `Not played yet, passes at ${percent(s.pass)}`)),
            el('span', { class: readOnly ? 'btn btn--primary btn--sm' : 'list-item-end' }, 'Play'))))));
      }
      if (next) {
        parts.push(el('a', { class: 'card card--accent card--interactive', href: `#/lesson/${next.id}` },
          el('p', { class: 'card-kicker' }, levelFinished ? `Next: Level ${nextLevel.level}, ${nextLevel.title}` : 'Next lesson'),
          el('h3', { class: 'card-title' }, next.title),
          el('p', { class: 'text-dim' }, next.summary || ''),
          el('div', { class: 'card-footer' }, el('span', { class: 'text-dim text-sm' }, `About ${next.minutes || 10} minutes`), el('span', { class: readOnly ? 'btn btn--secondary' : 'btn btn--primary' }, 'Start next lesson'))));
      } else {
        parts.push(el('div', { class: 'callout callout--ok' }, el('strong', {}, 'That was the last lesson. '),
          'From here it is all music: play the songs, write your own charts in My Songs, and revisit any lesson you like.'));
      }
      parts.push(el('div', { class: 'cluster' },
        el('a', { class: 'btn btn--secondary', href: '#/songs' }, icon('songs'), 'Play a song'),
        el('a', { class: 'btn btn--secondary', href: '#/learn' }, 'Back to the course'),
        el('a', { class: 'btn btn--ghost', href: '#/home' }, 'Home')));
      return el('div', { class: 'stack' }, parts);
    }

    function advance() {
      if (nextOverride) {
        nextOverride();
        return;
      }
      if (index === DONE) {
        const next = nextLesson(lessonId);
        navigate(next ? `#/lesson/${next.id}` : '#/learn');
        return;
      }
      if (index === steps.length - 1) {
        finishLesson();
        go(DONE);
        return;
      }
      go(index + 1);
    }

    function go(target) {
      const to = Math.max(INTRO, Math.min(DONE, target));
      flushTime();
      stepBudget = 360;
      if (stepCleanup) safely(stepCleanup);
      stepCleanup = null;
      nextOverride = null;
      document.body.classList.remove('play-mode');
      index = to;
      clear(body);
      body.className = 'lesson-step';

      if (index >= 0 && index < steps.length) {
        store.setStep(lessonId, index);
        safely(() => history.replaceState(null, '', `#/lesson/${lessonId}/${index + 1}`));
      } else {
        safely(() => history.replaceState(null, '', `#/lesson/${lessonId}`));
      }

      const shown = index === INTRO ? 0 : index === DONE ? steps.length : index + 1;
      bar.style.width = `${steps.length ? (shown / steps.length) * 100 : 100}%`;
      progress.setAttribute('aria-valuenow', String(shown));
      progress.classList.toggle('progress--ok', index === DONE);
      stepsButton.classList.toggle('hidden', index === DONE);
      backBtn.disabled = index === INTRO;
      backBtn.classList.toggle('hidden', index === INTRO);

      if (index === INTRO) {
        meta.textContent = `Level ${level.level} · Overview`;
        setNext(saved > 0 || store.get().lessons[lessonId]?.done ? 'Go through the lesson' : 'Start lesson');
        body.append(renderIntro());
      } else if (index === DONE) {
        meta.textContent = 'Finished';
        const next = nextLesson(lessonId);
        const pendingFirst = store.get().lessons[lessonId]?.read && finishInfo && finishInfo.pending.length ? finishInfo.pending[0] : null;
        if (pendingFirst) {
          setNext('Play the first exercise');
          nextOverride = () => { nextOverride = null; go(steps.indexOf(pendingFirst.step)); };
        } else setNext(next ? 'Next lesson' : 'Back to the course');
        backBtn.textContent = 'Review';
        body.append(renderDone());
      } else {
        const step = steps[index];
        backBtn.textContent = 'Back';
        meta.textContent = `Step ${index + 1} of ${steps.length} · ${KIND_LABELS[step.type] || 'Step'}`;
        setNext(index === steps.length - 1 ? 'Finish lesson' : 'Next');
        let rendered;
        try {
          rendered = mountStep(step, index);
        } catch (err) {
          console.error('Lesson step failed to render', err);
          rendered = { node: el('p', { class: 'callout callout--error' }, 'This step could not be shown. Your progress is safe; carry on with the next step.') };
        }
        stepCleanup = rendered.cleanup || null;
        body.append(el('h2', { class: 'sh-step-title' }, stepTitle(step)), rendered.node);
      }
      window.scrollTo(0, 0);
    }

    go(index);

    return () => {
      flushTime();
      document.removeEventListener('visibilitychange', onVisibility);
      if (stepCleanup) safely(stepCleanup);
      stepCleanup = null;
      document.body.classList.remove('play-mode', 'has-action-bar');
      safely(() => synth.stopAll());
    };
  },
};
