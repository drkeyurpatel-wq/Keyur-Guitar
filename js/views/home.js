// views/home.js — the front door. A first-time learner is walked through: welcome → microphone test → tuning →
// Lesson 1. A returning learner gets a one-tap "Continue", today's practice plan, and quick links.

import { el, clear, toast, navigate, progressRing } from '../core/dom.js';
import store, { dayString, levelFromXp } from '../core/store.js';
import { allLessons, levelOf, firstIncompleteLesson } from '../data/curriculum.js';
import { SONGS } from '../data/songs.js';
import reference from '../data/reference.js';
import { buildPlan, practiceToday, planLength, PLAN_LENGTHS, courseProgress, dayNumber, formatDuration } from '../core/plan.js';
import { installAchievementWatcher } from '../data/achievements.js';
import { midiToName } from '../core/music.js';
import { resumeAudio } from '../audio/context.js';
import { createListener } from '../audio/listener.js';
import { mountTunerDrill } from '../tools/drills.js';
import { ensureShellStyles, ui, icon, mountComponent, safely, announceAchievements } from './shell-common.js';

// Badges are awarded wherever the learner is in the app: watch the store from the moment the app loads.
if (typeof document !== 'undefined') installAchievementWatcher(store, announceAchievements);

const WIZARD_STEPS = ['Welcome', 'Microphone', 'Tune', 'Lesson 1'];

function hasProgress(state) {
  return state.xp > 0 || Object.keys(state.lessons).length > 0 || Object.keys(state.steps).length > 0 || Object.keys(state.songs).length > 0;
}

function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'Playing late';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function segmented(label, options, current, onPick) {
  const group = el('div', { class: 'segmented sh-seg', role: 'group', 'aria-label': label });
  const buttons = options.map((opt) =>
    el('button', {
      type: 'button', class: 'segmented-option', 'aria-pressed': String(opt.value === current),
      onClick: () => {
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i].value === opt.value)));
        onPick(opt.value);
      },
    }, opt.label));
  group.append(...buttons);
  return group;
}

// ---------------------------------------------------------------------------------------------
// First run
// ---------------------------------------------------------------------------------------------

function mountOnboarding(container, onFinished) {
  let step = Math.max(0, Math.min(WIZARD_STEPS.length - 1, Number(ui.get('onboardStep', 0)) || 0));
  let stepCleanup = null;
  const firstLesson = allLessons()[0];

  const stepsList = el('ol', { class: 'sh-wizard-steps', 'aria-label': 'Setup steps' });
  const body = el('div', { class: 'stack' });
  const card = el('section', { class: 'card sh-wizard' }, stepsList, body);
  container.append(
    el('header', { class: 'page-header' },
      el('h1', { class: 'page-title' }, 'Welcome to Guitar Teacher'),
      el('p', { class: 'page-subtitle' }, 'Two minutes of setup, then you play your first notes.')),
    card,
    el('p', { class: 'text-center' }, el('button', { type: 'button', class: 'link sh-link-tap', onClick: () => finish(false) }, 'I have used this before: skip setup')),
  );

  function finish(startLesson) {
    ui.set('onboarded', startLesson ? true : 'skipped');
    ui.set('onboardStep', 0);
    if (stepCleanup) safely(stepCleanup);
    stepCleanup = null;
    if (startLesson && firstLesson) navigate(`#/lesson/${firstLesson.id}`);
    else onFinished();
  }

  function show(next) {
    if (stepCleanup) safely(stepCleanup);
    stepCleanup = null;
    step = next;
    ui.set('onboardStep', step);
    clear(stepsList).append(...WIZARD_STEPS.map((label, i) =>
      el('li', { class: ['sh-wizard-step', i < step && 'is-done', i === step && 'is-current'], 'aria-current': i === step ? 'step' : null },
        el('span', { class: 'sh-wizard-step-num' }, i < step ? '✓' : String(i + 1)),
        el('span', { class: 'sh-wizard-step-label' }, label))));
    clear(body);
    [welcomeStep, micStep, tuneStep, readyStep][step]();
    window.scrollTo(0, 0);
  }

  const nav = (back, nextLabel, onNext, nextKind = 'primary') =>
    el('div', { class: 'spread' },
      back ? el('button', { type: 'button', class: 'btn btn--ghost', onClick: () => show(step - 1) }, 'Back') : el('span', {}),
      el('button', { type: 'button', class: `btn btn--${nextKind} btn--lg`, onClick: onNext }, nextLabel));

  function welcomeStep() {
    const settings = store.get().settings;
    body.append(
      el('h2', { class: 'card-title' }, 'Your own guitar teacher'),
      el('p', {}, 'This app takes you from never having held a guitar to strumming and singing songs: the lessons, the tools and a songbook are all here, so you can learn without a book or videos. Famous copyrighted songs cannot be included, so the app also teaches you to put any song you love into it yourself.'),
      el('div', { class: 'sh-promise' },
        el('div', { class: 'sh-promise-item' }, icon('book'), el('div', {}, el('strong', {}, 'Step-by-step lessons'), el('p', { class: 'text-dim text-sm' }, 'Short lessons from the very first note to barre chords, fingerstyle and lead.'))),
        el('div', { class: 'sh-promise-item' }, icon('play'), el('div', {}, el('strong', {}, 'Play along like a game'), el('p', { class: 'text-dim text-sm' }, 'Notes, chords and strums come towards you. Play each one as it reaches the line.'))),
        el('div', { class: 'sh-promise-item' }, icon('ear'), el('div', {}, el('strong', {}, 'It listens to you'), el('p', { class: 'text-dim text-sm' }, 'Through the microphone the app hears your guitar and tells you what to fix.')))),
      el('div', { class: 'field' },
        el('span', { class: 'label', id: 'ob-hand' }, 'Which hand do you strum with?'),
        segmented('Strumming hand', [{ value: false, label: 'Right hand (most players)' }, { value: true, label: 'Left hand' }], Boolean(settings.leftHanded),
          (value) => store.update((s) => { s.settings.leftHanded = value; })),
        el('p', { class: 'hint' }, 'Left-handed turns every diagram around to match a left-handed guitar. You can change this in Settings.')),
      el('div', { class: 'field' },
        el('span', { class: 'label' }, 'How long can you practise on most days?'),
        segmented('Daily practice goal', PLAN_LENGTHS.map((m) => ({ value: m, label: `${m} minutes` })), planLength(settings.dailyMinutes),
          (value) => store.update((s) => { s.settings.dailyMinutes = value; })),
        el('p', { class: 'hint' }, 'Ten focused minutes every day beats one long session a week.')),
      el('div', { class: 'callout callout--tip' }, el('strong', {}, 'You will need: '), 'your guitar, a fairly quiet room, and this device close enough to hear you. A pick (plectrum) is useful but not essential.'),
      nav(false, 'Get started', () => show(1)),
    );
  }

  function micStep() {
    const listener = createListener();
    let heard = false;
    const offs = [];
    const fill = el('div', { class: 'meter-fill' });
    const meter = el('div', { class: 'meter', role: 'img', 'aria-label': 'Microphone level' }, fill);
    const status = el('p', { class: 'mic-status', role: 'status' }, 'Microphone off');
    const prompt = el('p', { class: 'sh-heard', 'aria-live': 'polite' });
    const live = el('div', { class: 'stack stack--sm hidden' }, meter, prompt);
    const problem = el('div', { 'aria-live': 'polite' });
    const stop = () => {
      while (offs.length) offs.pop()();
      safely(() => listener.stop());
    };
    const start = async () => {
      clear(problem);
      button.disabled = true;
      try {
        await resumeAudio();
        await listener.start();
      } catch (err) {
        button.disabled = false;
        button.textContent = 'Try again';
        status.className = 'mic-status is-error';
        status.textContent = 'Microphone not available';
        const denied = err && err.code === 'denied';
        problem.append(el('div', { class: 'callout callout--warn' },
          el('strong', {}, denied ? 'The microphone is blocked. ' : 'The microphone could not be started. '),
          denied
            ? 'Allow microphone access for this site in your browser (usually the padlock or settings icon beside the address), then try again. '
            : (err && err.message ? `${err.message} ` : ''),
          ' You can also carry on without it: the lessons, diagrams and play-along still work, but the app cannot check your playing.'));
        return;
      }
      button.classList.add('hidden');
      status.className = 'mic-status is-live';
      status.textContent = 'Microphone on';
      live.classList.remove('hidden');
      prompt.textContent = 'Now pluck any string and let it ring.';
      offs.push(listener.on('level', ({ rms }) => {
        fill.style.width = `${Math.min(100, Math.round(Math.sqrt(Math.max(0, rms)) * 220))}%`;
      }));
      const success = (text) => {
        heard = true;
        nextButton.textContent = 'Next';
        nextButton.className = 'btn btn--primary btn--lg';
        prompt.textContent = text;
        prompt.classList.add('text-ok');
      };
      offs.push(listener.on('pitch', (p) => {
        if (p.clarity >= 0.85 && p.stable) success(`I can hear your guitar. That was close to ${midiToName(p.nearestMidi)}.`);
      }));
      offs.push(listener.on('onset', () => {
        if (!heard) success('I can hear you playing.');
      }));
      offs.push(listener.on('error', () => {
        status.className = 'mic-status is-error';
        status.textContent = 'The microphone stopped';
        button.classList.remove('hidden');
        button.disabled = false;
        button.textContent = 'Turn it on again';
      }));
    };
    const button = el('button', { type: 'button', class: 'btn btn--primary btn--lg', onClick: start }, icon('mic'), 'Turn on the microphone');
    const nextRow = nav(true, 'Skip for now', () => show(2), 'secondary');
    const nextButton = nextRow.lastChild;
    body.append(
      el('h2', { class: 'card-title' }, 'Let the app hear your guitar'),
      el('p', {}, 'The app listens while you play so it can tell you which notes were right and what to fix. Your browser will ask for permission to use the microphone.'),
      el('p', { class: 'text-dim text-sm' }, 'The sound is analysed on this device as you play. Nothing is recorded, saved or sent anywhere.'),
      el('div', { class: 'cluster' }, button, status),
      live,
      problem,
      nextRow,
    );
    stepCleanup = stop;
  }

  function tuneStep() {
    const host = el('div', { class: 'stack' });
    const cleanup = mountComponent(host, mountTunerDrill, { listenOnly: true, autoStart: true, onDone: (result) => {
      toast(result && result.complete ? 'All six strings are in tune.' : 'Good. On to the first lesson.', 'success');
      show(3);
    } });
    body.append(
      el('h2', { class: 'card-title' }, 'Meet the tuner'),
      el('p', {}, 'Pluck any string and let it ring: the tuner shows which string it hears and whether it is too low, too high or in tune. Just see what it says for each of the six strings.'),
      el('p', { class: 'callout callout--tip' }, el('strong', {}, 'You do not need to fix anything yet. '), 'If a string is out, leave it: lesson 2 shows you which peg to turn, which way and how far. If you already know how to tune, go ahead and do it now.'),
      host,
      nav(true, 'Continue', () => show(3), 'primary'),
    );
    stepCleanup = cleanup;
  }

  function readyStep() {
    body.append(
      el('h2', { class: 'card-title' }, 'You are ready'),
      el('p', {}, firstLesson
        ? `Your first lesson, "${firstLesson.title}", takes about ${firstLesson.minutes || 10} minutes. Keep the guitar on your lap.`
        : 'Open the Learn tab to begin.'),
      el('ul', { class: 'tip-list' },
        el('li', {}, 'Lessons unlock one after another. Finish one and the next opens.'),
        el('li', {}, 'Sore fingertips in the first weeks are normal. Short daily sessions let them toughen up.'),
        el('li', {}, 'Stuck or curious? The Handbook answers the questions every beginner has.'),
        el('li', {},
          'Bluetooth headphones or speakers play everything a little late, which can make you look late on every note. ',
          el('a', { href: '#/settings' }, 'Settings → Timing delay'),
          ' measures that in ten seconds, and the results screen offers to correct it when it notices.')),
      nav(true, 'Start Lesson 1', () => finish(true)),
    );
  }

  show(step);
  return () => {
    if (stepCleanup) safely(stepCleanup);
    stepCleanup = null;
  };
}

// ---------------------------------------------------------------------------------------------
// Returning learner
// ---------------------------------------------------------------------------------------------

const QUICK_LINKS = [
  { href: '#/tuner', icon: 'tuner', title: 'Tuner', sub: 'Tune up first' },
  { href: '#/songs', icon: 'songs', title: 'Songs', sub: 'Play along' },
  { href: '#/chords', icon: 'chords', title: 'Chord Library', sub: 'Every shape' },
  { href: '#/tools/metronome', icon: 'metronome', title: 'Metronome', sub: 'Keep time' },
  { href: '#/mysongs', icon: 'mysongs', title: 'My Songs', sub: 'Write your own' },
  { href: '#/reference', icon: 'book', title: 'Handbook', sub: 'Answers and tips' },
  { href: '#/progress', icon: 'chart', title: 'Progress', sub: 'Streak and badges' },
  { href: '#/settings', icon: 'settings', title: 'Settings', sub: 'Make it yours' },
];

function mountDashboard(container, rerunSetup) {
  const today = dayString();
  const lessons = allLessons();
  const root = el('div', { class: 'stack stack--lg' });
  container.append(root);

  function continueCard(state) {
    const next = firstIncompleteLesson(state);
    if (!next) {
      return el('section', { class: 'card card--ok' },
        el('p', { class: 'card-kicker' }, 'Course complete'),
        el('h2', { class: 'card-title' }, 'You have finished every lesson'),
        el('p', { class: 'text-dim' }, 'Keep the habit going: play songs, write your own charts, and revisit any lesson.'),
        el('div', { class: 'cluster' }, el('a', { class: 'btn btn--primary btn--lg', href: '#/songs' }, 'Play a song'), el('a', { class: 'btn btn--secondary', href: '#/learn' }, 'Revisit lessons')));
    }
    const level = levelOf(next.id);
    const total = next.steps.length;
    const reached = Math.min(total, Number(state.steps[next.id]) || 0);
    const started = reached > 0;
    return el('a', { class: 'card card--accent card--interactive sh-continue', href: `#/lesson/${next.id}`, dataset: { continue: next.id } },
      el('div', { class: 'sh-continue-row' },
        el('div', { class: 'sh-continue-main' },
          el('p', { class: 'card-kicker' }, `${started ? 'Continue' : 'Up next'} · Level ${level.level}: ${level.title}`),
          el('h2', { class: 'card-title' }, next.title),
          el('p', { class: 'text-dim' }, started ? `Step ${reached + 1} of ${total} · about ${next.minutes || 10} minutes in all` : `${next.summary || ''}`)),
        el('span', { class: 'btn btn--primary btn--lg' }, icon('play', { filled: true }), started ? 'Continue' : 'Start lesson')),
      started ? el('div', { class: 'progress', role: 'img', 'aria-label': `${reached} of ${total} steps done` }, el('div', { class: 'progress-bar', style: { width: `${(reached / total) * 100}%` } })) : null);
  }

  function todayCard(state) {
    const practice = practiceToday(state, today);
    const course = courseProgress(state, lessons);
    const practisedToday = state.streak.lastDay === today;
    const streakText = state.streak.count > 0
      ? practisedToday ? `${state.streak.count}-day streak. Today is counted.` : `${state.streak.count}-day streak. Play today to keep it going.`
      : 'Play today to start a streak.';
    return el('section', { class: 'card' },
      el('div', { class: 'row gap-4' },
        progressRing(practice.fraction, { size: 72, stroke: 8, label: practice.done ? '✓' : `${Math.round(practice.fraction * 100)}%`, class: practice.done ? 'ring--ok' : '', title: `Today's practice: ${Math.round(practice.fraction * 100)}% of your goal` }),
        el('div', { class: 'stack stack--sm grow' },
          el('h2', { class: 'card-title' }, practice.done ? 'Daily goal reached' : "Today's practice"),
          el('p', { class: 'text-dim' }, `${formatDuration(practice.seconds)} of ${state.settings.dailyMinutes} min`),
          el('p', { class: 'text-sm text-dim' }, streakText))),
      el('div', { class: 'spread text-sm text-dim' },
        el('span', {}, `${course.doneCount} of ${course.total} lessons done`),
        el('a', { class: 'sh-link-tap', href: '#/progress' }, 'See progress')));
  }

  function planCard(state) {
    const length = planLength(state.settings.dailyMinutes);
    const plan = buildPlan({ state, lessons, songs: SONGS, minutes: length, today });
    const list = el('ol', { class: 'sh-plan' }, plan.items.map((item, i) => {
      const inner = [
        el('span', { class: 'sh-plan-num', 'aria-hidden': 'true' }, String(i + 1)),
        el('span', { class: 'sh-plan-main' }, el('span', { class: 'sh-plan-title' }, item.title), el('span', { class: 'sh-plan-detail' }, item.detail)),
        el('span', { class: 'sh-plan-end' }, el('span', {}, `${item.minutes} min`), item.href ? icon('arrow') : null),
      ];
      const cls = ['sh-plan-item', item.kind === 'lesson' && 'sh-plan-item--main'];
      return el('li', {}, item.href
        ? el('a', { class: cls, href: item.href, 'aria-label': `${item.title}, ${item.minutes} minutes. ${item.cta || 'Open'}` }, inner)
        : el('div', { class: cls }, inner));
    }));
    return el('section', { class: 'card' },
      el('div', { class: 'spread' },
        el('h2', { class: 'card-title' }, "Today's plan"),
        segmented('Plan length', PLAN_LENGTHS.map((m) => ({ value: m, label: `${m} min` })), length,
          (value) => store.update((s) => { s.settings.dailyMinutes = value; }))),
      list,
      el('p', { class: 'text-sm text-faint' }, 'Work down the list, or jump straight to the part you feel like. Any practice counts.'));
  }

  function handbookCard() {
    if (!reference.length) return null;
    const article = reference[dayNumber(today) % reference.length];
    return el('a', { class: 'card card--interactive', href: `#/reference/${article.id}` },
      el('p', { class: 'card-kicker' }, `From the handbook · ${article.category}`),
      el('h2', { class: 'card-title' }, article.title),
      el('span', { class: 'text-sm text-primary' }, 'Read it'));
  }

  function render() {
    const state = store.get();
    const xp = levelFromXp(state.xp);
    const micTested = ui.get('onboarded') === true;
    clear(root).append(...[
      el('header', { class: 'page-header sh-hero' },
        el('div', {},
          el('h1', { class: 'page-title' }, greeting()),
          el('p', { class: 'page-subtitle' }, state.streak.lastDay === today ? 'Nice work showing up today.' : 'Ready to play?')),
        el('div', { class: 'sh-hero-stats' },
          el('a', { class: ['sh-pill', state.streak.count > 0 && 'sh-pill--hot'], href: '#/progress', 'aria-label': `${state.streak.count} day streak` }, icon('flame'), `${state.streak.count} day${state.streak.count === 1 ? '' : 's'}`),
          el('a', { class: 'sh-pill', href: '#/progress', 'aria-label': `Player level ${xp.level}, ${state.xp} XP` }, icon('star'), `${state.xp} XP`))),
      continueCard(state),
      el('div', { class: 'split' }, planCard(state), el('div', { class: 'stack' }, todayCard(state), handbookCard())),
      el('section', { class: 'section' },
        el('h2', { class: 'section-title' }, 'Quick links'),
        el('div', { class: 'grid grid--auto-sm' }, QUICK_LINKS.map((q) =>
          el('a', { class: 'sh-tile', href: q.href }, icon(q.icon), el('span', { class: 'sh-tile-title' }, q.title), el('span', { class: 'sh-tile-sub' }, q.sub))))),
      micTested ? null : el('div', { class: 'callout' }, el('strong', {}, 'New on this device? '), 'Run the two-minute setup to test your microphone and tune up. ',
        el('button', { type: 'button', class: 'link sh-link-tap', onClick: rerunSetup }, 'Run setup')),
    ].filter(Boolean));
  }

  render();
  // Re-draw when progress or settings change (plan length, a badge, another tab).
  let pending = false;
  const unsubscribe = store.subscribe(() => {
    if (pending) return;
    pending = true;
    queueMicrotask(() => {
      pending = false;
      if (root.isConnected) render();
    });
  });
  return unsubscribe;
}

export default {
  id: 'home',
  title: 'Home',

  mount(container) {
    ensureShellStyles();
    let cleanup = null;
    const showDashboard = () => {
      if (cleanup) safely(cleanup);
      clear(container);
      cleanup = mountDashboard(container, () => {
        ui.set('onboarded', false);
        ui.set('onboardStep', 1);
        showOnboarding();
      });
    };
    const showOnboarding = () => {
      if (cleanup) safely(cleanup);
      clear(container);
      cleanup = mountOnboarding(container, () => {
        toast('Setup skipped. You can run it again from Home at any time.', 'info');
        showDashboard();
      });
    };
    const firstRun = ui.get('onboarded') === undefined && !hasProgress(store.get());
    const resumeSetup = ui.get('onboarded') === false;
    if (firstRun || resumeSetup) showOnboarding();
    else showDashboard();
    return () => {
      if (cleanup) safely(cleanup);
      cleanup = null;
    };
  },
};
