// tools/drills.js — embeddable practice widgets, used by the lesson runner and by the tool pages.
//
//   mountChordChangeDrill(container, { chords, seconds = 60, target, onDone(result) }) → cleanup
//   mountTunerDrill(container, { onDone }) → cleanup
//   mountScaleDrill(container, { root, scale, bpm, onDone }) → cleanup
//   mountChordCheck(container, { chord, capo = 0 }) → cleanup          diagram + hear it + check with the mic
//   mountStrumDemo(container, { pattern, beatsPerBar = 4, bpm = 70 }) → cleanup   animated pattern + hear it
//
// Every cleanup stops the microphone, the synth and all timers the widget started.

import { el } from '../core/dom.js';
import store from '../core/store.js';
import { NOTE_NAMES, chordNotes, getChord, midiToName, noteToPc, pcOf } from '../core/music.js';
import { synth } from '../audio/synth.js';
import { mic } from '../audio/mic.js';
import { expandChart } from '../core/chart.js';
import { chordDiagram, fretboardView, strumPatternView, strumSlots } from '../ui/diagrams.js';
import { mountTuner } from './tuner.js';
import {
  EAR_MODES, SCALE_INFO, changesVerdict, chordDisplayName, chordFeedback, createChangeCounter, drillKeyForChanges, earQuestion, median,
  scaleBox, stringLabel,
} from './theory.js';
import {
  arpeggiate, audioNow, callout, chordLabelLong, createBag, createTransport, ensureToolStyles, headphonesHint, micPanel,
  playEarSound, settings, stepper, strumAny, wakeAudio, fill,
} from './shared.js';

// ---------------------------------------------------------------------------------------------
// Chord check
// ---------------------------------------------------------------------------------------------

export function mountChordCheck(container, { chord, capo = 0 } = {}) {
  ensureToolStyles();
  const bag = createBag();
  const micp = micPanel();
  bag.add(() => micp.destroy());
  bag.add(() => synth.stopAll());

  const name = chordDisplayName(chord);
  const known = Boolean(getChord(chord));
  const notes = chordNotes(chord, capo); // low → high
  const leftHanded = Boolean(settings().leftHanded);

  let mode = 'idle'; // 'idle' | 'strum' | 'strings'
  let deafUntil = 0;
  let pendingTimer = null;
  let lastJudgedAt = 0;
  // string-by-string state
  let idx = 0;
  let armedAt = 0;
  let readings = [];
  let matchRun = 0;
  let outcomes = [];
  let advanceTimer = null;

  const diagramWrap = el('div', { class: 'tl-diagram' });
  const resultEl = el('div', { class: 'stack stack--sm', role: 'status', 'aria-live': 'polite' });
  const hearBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: hear }, 'Hear it');
  const arpBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: hearStrings }, 'Hear each string');
  const checkBtn = el('button', { type: 'button', class: 'btn btn--primary', onClick: () => toggle('strum') }, 'Check my chord');
  const stringsBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => toggle('strings') }, 'Check string by string');
  const skipBtn = el('button', { type: 'button', class: 'btn btn--ghost btn--sm hidden', onClick: () => finishString('skipped') }, 'Skip this string');
  const buildBtn = el('button', { type: 'button', class: 'btn btn--secondary', dataset: { action: 'build-chord' }, onClick: buildUp }, 'Show me finger by finger');
  const buildEl = el('p', { class: 'text-center bold', role: 'status', 'aria-live': 'polite', dataset: { role: 'build-caption' } }, '');
  let buildTimer = null;

  /** The order a teacher places the fingers: the barre or lowest finger first, then the rest one at a time. */
  function fingerSteps() {
    const shape = getChord(chord);
    if (!shape) return [];
    const names = { 1: 'index', 2: 'middle', 3: 'ring', 4: 'little' };
    const steps = [];
    for (let finger = 1; finger <= 4; finger++) {
      const held = [];
      shape.frets.forEach((fret, i) => { if (fret > 0 && shape.fingers[i] === finger) held.push({ string: 6 - i, fret }); });
      if (!held.length) continue;
      const strings = held.map((h) => h.string);
      const isBarre = shape.barre && shape.barre.finger === finger && held.length > 1;
      steps.push({
        strings,
        text: isBarre
          ? `Finger ${finger} (${names[finger]}) lies flat across fret ${shape.barre.fret}, from string ${shape.barre.fromString} to string ${shape.barre.toString}.`
          : `Finger ${finger} (${names[finger]}): string ${strings.join(' and ')}, fret ${held[0].fret}.`,
      });
    }
    const open = [];
    const muted = [];
    shape.frets.forEach((fret, i) => { if (fret === 0) open.push(6 - i); else if (fret < 0) muted.push(6 - i); });
    if (open.length) steps.push({ strings: open, text: `Open, no finger: string${open.length > 1 ? 's' : ''} ${open.join(', ')}. Keep the fingers arched so ${open.length > 1 ? 'they ring' : 'it rings'}.` });
    if (muted.length) steps.push({ strings: [], text: `Leave out string${muted.length > 1 ? 's' : ''} ${muted.join(' and ')}.` });
    return steps;
  }

  async function buildUp() {
    clearTimeout(buildTimer);
    if (mode !== 'idle') setMode('idle');
    const steps = fingerSteps();
    if (!steps.length) return;
    const pause = settings().reducedMotion ? 2200 : 1700;
    let k = 0;
    const next = async () => {
      if (k >= steps.length) {
        draw();
        buildEl.textContent = 'All together. Squeeze, then strum.';
        if (await wakeAudio()) {
          synth.stopAll();
          strumAny(chord, 'D', audioNow() + 0.05, { capo });
          deafUntil = performance.now() + 2600;
        }
        buildTimer = setTimeout(() => { buildEl.textContent = ''; }, 3500);
        return;
      }
      const step = steps[k++];
      draw(step.strings, 'ok');
      buildEl.textContent = `${k} of ${steps.length}: ${step.text}`;
      buildTimer = setTimeout(next, pause);
    };
    next();
  }
  bag.add(() => clearTimeout(buildTimer));

  // The first time a chord is met, the exact check (one string at a time) is the one offered first; the
  // quick strum check takes over once the shape has been proved clean.
  const drillKey = `strings:${chord}${capo ? `@${capo}` : ''}`;
  const provenBefore = () => {
    try {
      return Boolean(store.get().drills[drillKey]);
    } catch {
      return true;
    }
  };
  function paintPrimary() {
    const stringsFirst = known && !provenBefore();
    checkBtn.className = `btn ${stringsFirst ? 'btn--secondary' : 'btn--primary'}`;
    stringsBtn.className = `btn ${stringsFirst ? 'btn--primary' : 'btn--secondary'}`;
    return stringsFirst;
  }

  function draw(highlight = [], kind = 'warn') {
    fill(diagramWrap, chordDiagram(chord, { size: 'xl', leftHanded, capo, highlightStrings: highlight, highlightKind: kind }));
  }
  draw();

  /** Show a verdict where the learner is looking: right under the diagram, scrolled into view if need be. */
  function say(...children) {
    fill(resultEl, ...children);
    try {
      const box = resultEl.getBoundingClientRect();
      const bottomBars = document.body.classList.contains('has-action-bar') ? 150 : 76;
      if (box.height && (box.top < 0 || box.bottom > window.innerHeight - bottomBars)) resultEl.scrollIntoView({ block: 'center', behavior: 'auto' });
    } catch {
      // not laid out (tests)
    }
  }

  container.append(el('div', { class: 'stack' },
    diagramWrap,
    capo ? el('p', { class: 'text-dim text-sm text-center' }, `With a capo on fret ${capo}. Fret numbers are counted from the capo.`) : null,
    buildEl,
    resultEl,
    el('div', { class: 'cluster cluster--center' }, stringsBtn, checkBtn, skipBtn),
    el('div', { class: 'cluster cluster--center' }, buildBtn, hearBtn, arpBtn),
    micp.node));
  if (paintPrimary()) {
    resultEl.append(el('p', { class: 'hint text-center', dataset: { role: 'strings-first' } }, `New chord: use "Check string by string" first. It listens to each string on its own, so it can tell you exactly which finger to fix. The quick strum check is for afterwards.`));
  }

  if (!known) {
    resultEl.append(callout('warn', 'This chord is not in the chord library.', 'It can be heard but not checked.'));
    checkBtn.disabled = true;
    stringsBtn.disabled = true;
  }

  async function hear() {
    if (!(await wakeAudio())) return;
    synth.stopAll();
    strumAny(chord, 'D', audioNow() + 0.04, { capo });
    deafUntil = performance.now() + 2600;
  }
  async function hearStrings() {
    if (!(await wakeAudio())) return;
    synth.stopAll();
    const secs = arpeggiate(chord, { capo });
    deafUntil = performance.now() + secs * 1000 + 600;
  }

  function setMode(next) {
    mode = next;
    clearTimeout(pendingTimer);
    clearTimeout(advanceTimer);
    checkBtn.textContent = mode === 'strum' ? 'Stop listening' : 'Check my chord';
    stringsBtn.textContent = mode === 'strings' ? 'Stop checking' : 'Check string by string';
    checkBtn.setAttribute('aria-pressed', String(mode === 'strum'));
    stringsBtn.setAttribute('aria-pressed', String(mode === 'strings'));
    skipBtn.classList.toggle('hidden', mode !== 'strings');
    if (mode === 'idle') micp.stop();
  }

  async function toggle(which) {
    if (mode === which) {
      setMode('idle');
      draw();
      return;
    }
    const ok = await micp.start();
    if (!ok) {
      setMode('idle');
      return;
    }
    setMode(which);
    // A chord strummed slowly arrives string by string (up to ~0.1 s apart) and is still one strum; single
    // strings plucked one after another are not.
    micp.listener.configure(which === 'strum' ? { strumGapMs: 110, strumMaxMs: 500 } : { strumGapMs: 45, strumMaxMs: 250 });
    if (which === 'strum') {
      draw();
      say(callout('info', `Hold ${name} and strum once, slowly.`, 'Let it ring for a moment. I will tell you what I hear after every strum.'));
    } else {
      idx = 0;
      outcomes = [];
      promptString();
    }
  }

  // ---- whole-chord check --------------------------------------------------------------------
  function judgeStrum() {
    pendingTimer = null;
    if (mode !== 'strum') return;
    const verdict = micp.listener.analyzeChord(chord, { capo });
    const fb = chordFeedback(chord, verdict, capo);
    lastJudgedAt = performance.now();
    draw(fb.quietStrings, fb.kind === 'ok' ? 'ok' : 'warn');
    say(
      callout(fb.kind, fb.title),
      fb.lines.length ? el('ul', { class: fb.kind === 'ok' ? 'tip-list' : 'mistake-list' }, fb.lines.map((l) => el('li', {}, l))) : null,
      el('p', { class: 'hint' }, 'Strum again whenever you like. This is a hint from the microphone, not a verdict: trust your ears too.'));
  }

  // ---- string-by-string check ----------------------------------------------------------------
  function promptString() {
    armedAt = 0;
    readings = [];
    matchRun = 0;
    if (idx >= notes.length) {
      const clear = outcomes.filter((o) => o.result === 'ok').map((o) => o.string);
      const problem = outcomes.filter((o) => o.result !== 'ok').map((o) => o.string);
      draw(problem, 'warn');
      say(
        callout(problem.length ? 'warn' : 'ok', problem.length ? `${clear.length} of ${notes.length} strings rang clearly.` : `All ${notes.length} strings ring clearly. That is a clean ${name}.`),
        problem.length ? el('p', {}, `Work on string${problem.length > 1 ? 's' : ''} ${problem.join(', ')} (ringed on the diagram), then check again.`) : null);
      if (!outcomes.some((o) => o.result === 'skipped')) {
        try {
          store.recordDrill(drillKey, clear.length);
        } catch {
          // progress is a nicety here
        }
      }
      setMode('idle');
      paintPrimary();
      return;
    }
    const n = notes[idx];
    draw([n.string], 'ok');
    say(callout('info', `String ${idx + 1} of ${notes.length}: pluck the ${stringLabel(n.string)} (string ${n.string}).`,
      `Keep holding ${name}. It should sound ${midiToName(n.midi)}${n.fret === 0 ? ' (open string)' : ` (finger ${n.finger || '?'} on fret ${n.fret})`}.`));
  }

  function finishString(result, detail = '') {
    if (mode !== 'strings' || idx >= notes.length) return;
    const n = notes[idx];
    outcomes.push({ string: n.string, result });
    if (result === 'ok') {
      say(callout('ok', `String ${n.string} rings clearly (${midiToName(n.midi)}).`));
    } else if (result === 'skipped') {
      say(callout('info', `Skipped string ${n.string}.`));
    } else {
      say(callout('warn', `String ${n.string}:`, detail));
    }
    idx++;
    armedAt = 0;
    clearTimeout(advanceTimer);
    advanceTimer = setTimeout(promptString, result === 'ok' ? 700 : 2600);
  }

  function retryString(detail) {
    const n = notes[idx];
    armedAt = 0;
    readings = [];
    matchRun = 0;
    say(
      callout('warn', `The ${stringLabel(n.string)} (string ${n.string}) is not clear yet.`, detail),
      el('p', { class: 'hint' }, 'Adjust and pluck it again, or skip this string.'));
  }

  // "Strum once, slowly": every further string of the strum pushes the verdict back, so the whole chord has
  // sounded (and rung for a moment) before it is judged.
  bag.add(micp.listener.on('strum-more', () => {
    if (mode !== 'strum' || performance.now() < deafUntil || !pendingTimer) return;
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(judgeStrum, 300);
  }));

  bag.add(micp.listener.on('onset', () => {
    const now = performance.now();
    if (now < deafUntil) return;
    if (mode === 'strum') {
      if (now - lastJudgedAt < 350) return;
      clearTimeout(pendingTimer);
      pendingTimer = setTimeout(judgeStrum, 300);
    } else if (mode === 'strings' && idx < notes.length && !armedAt) {
      armedAt = now;
      readings = [];
      matchRun = 0;
    }
  }));

  bag.add(micp.listener.on('pitch', (p) => {
    if (mode !== 'strings' || !armedAt || idx >= notes.length) return;
    const n = notes[idx];
    const elapsed = performance.now() - armedAt;
    if (p.clarity >= 0.8) {
      readings.push(p.nearestMidi);
      matchRun = p.nearestMidi === n.midi ? matchRun + 1 : 0;
      if (matchRun >= 3) {
        finishString('ok');
        return;
      }
    }
    if (elapsed > 1100) judgeSilentString();
  }));

  // A muted string produces no pitch events at all, so the verdict also needs a timer.
  bag.interval(() => {
    if (mode === 'strings' && armedAt && idx < notes.length && performance.now() - armedAt > 1300) judgeSilentString();
  }, 200);

  function judgeSilentString() {
    const n = notes[idx];
    if (readings.length >= 4) {
      const heard = Math.round(median(readings));
      if (heard === n.midi) {
        finishString('ok');
      } else if (pcOf(heard) === pcOf(n.midi)) {
        retryString(`I heard ${midiToName(heard)}, the right note in a different octave. Another string may be ringing over it: rest your picking hand on the strings, then pluck just this one.`);
      } else {
        const diff = heard - n.midi;
        retryString(`That sounded like ${midiToName(heard)}, but this string should give ${midiToName(n.midi)}. ${Math.abs(diff) <= 2 ? `You may be ${Math.abs(diff)} fret${Math.abs(diff) === 1 ? '' : 's'} too ${diff > 0 ? 'high' : 'low'}, or the guitar may need tuning.` : 'You may have plucked a different string, or another string is ringing over it.'}`);
      }
    } else {
      retryString(n.fret === 0
        ? 'I heard a pluck but no clear note. A finger is probably touching this open string: arch the neighbouring finger more.'
        : `I heard a pluck but no clear note, which usually means a muted or buzzing string. Press finger ${n.finger || ''} down firmly, right behind fret ${n.fret}.`);
    }
  }

  bag.add(() => {
    clearTimeout(pendingTimer);
    clearTimeout(advanceTimer);
  });
  return () => bag.run();
}

// ---------------------------------------------------------------------------------------------
// Strum demo
// ---------------------------------------------------------------------------------------------

export function mountStrumDemo(container, { pattern = 'D-DU-UDU', beatsPerBar = 4, bpm = 70, chord = 'Em' } = {}) {
  ensureToolStyles();
  const bag = createBag();
  const slots = strumSlots(pattern, beatsPerBar);
  const count = slots.length || 1;
  const perBeat = count / beatsPerBar;
  const view = strumPatternView(pattern, { beatsPerBar });
  let click = true;

  const transport = createTransport({
    bpm,
    stepsPerBeat: perBeat,
    onStep(step, time) {
      const slot = step % count;
      const s = slots[slot];
      if (!s) return;
      if (click && s.isBeat) synth.click(time, slot === 0);
      if (s.char === 'D' || s.char === 'U') strumAny(chord, s.char, time, { gain: s.isBeat ? 0.5 : 0.42 });
      else if (s.char === 'x') strumAny(chord, 'D', time, { muted: true, gain: 0.5 });
      transport.visual(time, () => view.setActive(slot));
    },
    onStop() {
      view.setActive(-1);
      synth.stopAll();
      playBtn.textContent = 'Hear it';
      playBtn.setAttribute('aria-pressed', 'false');
    },
  });
  bag.add(() => transport.stop());

  const playBtn = el('button', {
    type: 'button', class: 'btn btn--primary', 'aria-pressed': 'false',
    onClick: async () => {
      if (transport.running) {
        transport.stop();
        return;
      }
      synth.preload([chord]);
      if (await transport.start()) {
        playBtn.textContent = 'Stop';
        playBtn.setAttribute('aria-pressed', 'true');
      }
    },
  }, 'Hear it');
  const tempo = stepper({ label: 'Tempo', value: bpm, min: 40, max: 180, step: 1, bigStep: 5, unit: 'bpm', onChange: (v) => transport.setBpm(v) });
  const clickSwitch = el('label', { class: 'switch' },
    el('input', { type: 'checkbox', checked: true, onChange: (e) => { click = e.target.checked; } }),
    el('span', { class: 'switch-track' }), el('span', {}, 'Click on the beat'));
  const spoken = slots.map((s) => (s.kind === 'rest' ? `(${s.count})` : s.count)).join(' ');

  container.append(el('div', { class: 'stack' },
    el('div', { class: 'center' }, view),
    el('p', { class: 'text-dim text-sm text-center' }, `Count out loud: ${spoken}. Brackets are counted but not strummed: the hand still moves, it just misses the strings.`),
    el('div', { class: 'cluster cluster--center' }, playBtn, clickSwitch),
    tempo.node));
  return () => bag.run();
}

// ---------------------------------------------------------------------------------------------
// One-minute chord changes
// ---------------------------------------------------------------------------------------------

export function mountChordChangeDrill(container, { chords = ['Em', 'Am'], seconds = 60, target = 0, capo = 0, onDone = null } = {}) {
  ensureToolStyles();
  const bag = createBag();
  const micp = micPanel();
  bag.add(() => micp.destroy());
  const list = [...new Set(chords)].filter((c) => getChord(c));
  const counter = createChangeCounter(list);
  const key = drillKeyForChanges(list);
  const leftHanded = Boolean(settings().leftHanded);
  const total = Math.max(5, Math.round(seconds));

  let phase = 'idle'; // 'idle' | 'countin' | 'running' | 'done'
  let useMic = false;
  let endsAt = 0;
  let ticker = null;
  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };
  bag.add(() => {
    clearInterval(ticker);
    for (const id of timers) clearTimeout(id);
    synth.stopAll();
  });

  const tiles = list.map((c) => el('div', { class: 'tl-chord-tile', dataset: { chord: c } }, chordDiagram(c, { size: 'md', leftHanded, capo })));
  const countEl = el('div', { class: 'tl-big', 'aria-label': 'Changes counted' }, '0');
  const timeEl = el('div', { class: 'stat-value' }, formatTime(total));
  const statusEl = el('p', { class: 'text-dim text-center', role: 'status', 'aria-live': 'polite' }, intro());
  const best = () => store.get().drills[key]?.best || 0;
  const bestEl = el('div', { class: 'stat-value' }, best() ? String(best()) : '–');
  const micBtn = el('button', { type: 'button', class: 'btn btn--primary btn--lg', onClick: () => begin(true) }, 'Start with microphone');
  const tapStartBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => begin(false) }, 'Start, I will tap to count');
  const tapBtn = el('button', { type: 'button', class: 'btn btn--primary btn--lg btn--block hidden', onClick: tap }, 'Tap after every change');
  const stopBtn = el('button', { type: 'button', class: 'btn btn--ghost hidden', onClick: () => finish(true) }, 'Stop');
  const resultEl = el('div', { class: 'stack stack--sm' });

  if (list.length < 2) {
    container.append(callout('warn', 'This drill needs two different chords.', 'Pick two chords to switch between.'));
    return () => bag.run();
  }

  container.append(el('div', { class: 'stack' },
    el('div', { class: 'tl-chord-row' }, tiles),
    el('div', { class: 'tl-center' },
      countEl,
      el('div', { class: 'tag' }, 'changes'),
      el('div', { class: 'cluster cluster--center gap-5' },
        el('div', { class: 'stat' }, timeEl, el('span', { class: 'stat-label' }, 'Time left')),
        target ? el('div', { class: 'stat' }, el('div', { class: 'stat-value' }, String(target)), el('span', { class: 'stat-label' }, 'Target')) : null,
        el('div', { class: 'stat' }, bestEl, el('span', { class: 'stat-label' }, 'Your best / min')))),
    statusEl,
    el('div', { class: 'cluster cluster--center' }, micBtn, tapStartBtn, stopBtn),
    tapBtn,
    micp.node,
    resultEl));

  function intro() {
    return `Switch ${list.map(chordDisplayName).join(' → ')} and back, as many times as you can in ${total} seconds. One strum per chord is enough. Clean beats fast.`;
  }
  function formatTime(s) {
    const v = Math.max(0, Math.ceil(s));
    return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
  }
  function paint() {
    countEl.textContent = String(counter.count);
    tiles.forEach((t) => {
      t.classList.toggle('is-next', phase === 'running' && t.dataset.chord === counter.expected);
    });
  }
  function flash(chordName) {
    const tile = tiles.find((t) => t.dataset.chord === chordName);
    if (!tile) return;
    tile.classList.add('is-hit');
    later(() => tile.classList.remove('is-hit'), 220);
  }
  function tap() {
    if (phase !== 'running' || useMic) return;
    const landed = counter.expected;
    if (counter.current === null) counter.feed(landed);
    else counter.bump();
    flash(landed);
    paint();
  }

  async function begin(withMic) {
    if (phase === 'countin' || phase === 'running') return;
    await wakeAudio();
    useMic = withMic ? await micp.start() : false;
    if (withMic && !useMic) {
      statusEl.textContent = 'No microphone, so count by tapping the big button after every change.';
    }
    counter.reset();
    fill(resultEl, );
    phase = 'countin';
    micBtn.classList.add('hidden');
    tapStartBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');
    tapBtn.classList.toggle('hidden', useMic);
    paint();
    timeEl.textContent = formatTime(total);
    const t0 = audioNow() + 0.1;
    [3, 2, 1].forEach((n, i) => {
      synth.click(t0 + i, false);
      later(() => {
        if (phase === 'countin') statusEl.textContent = `Get ${chordDisplayName(list[0])} ready… ${n}`;
      }, i * 1000 + 100);
    });
    synth.click(t0 + 3, true);
    later(run, 3100);
  }

  function run() {
    if (phase !== 'countin') return;
    phase = 'running';
    endsAt = performance.now() + total * 1000;
    statusEl.textContent = useMic
      ? `Go! Strum ${chordDisplayName(list[0])}, then change. The highlighted chord is the one to move to.`
      : `Go! Play ${chordDisplayName(list[0])}, then tap the button every time you land a change.`;
    paint();
    ticker = setInterval(() => {
      const left = (endsAt - performance.now()) / 1000;
      timeEl.textContent = formatTime(left);
      if (left <= 0) finish(false);
    }, 100);
  }

  function finish(stoppedEarly) {
    if (phase !== 'running' && phase !== 'countin') return;
    const wasRunning = phase === 'running';
    const elapsed = wasRunning ? Math.min(total, total - Math.max(0, (endsAt - performance.now()) / 1000)) : 0;
    phase = 'done';
    clearInterval(ticker);
    for (const id of timers) clearTimeout(id);
    timers.clear();
    micp.stop();
    synth.click(audioNow() + 0.02, true);
    micBtn.classList.remove('hidden');
    micBtn.textContent = 'Go again with microphone';
    tapStartBtn.classList.remove('hidden');
    tapStartBtn.textContent = 'Go again, tapping';
    stopBtn.classList.add('hidden');
    tapBtn.classList.add('hidden');
    paint();
    if (stoppedEarly && elapsed < 10) {
      statusEl.textContent = 'Stopped. Nothing was saved. Start again when you are ready.';
      timeEl.textContent = formatTime(total);
      return;
    }
    const perMinute = Math.round((counter.count * 60) / Math.max(1, elapsed));
    const previousBest = best();
    const saved = store.recordDrill(key, perMinute);
    store.logPractice(Math.round(elapsed) + 3);
    bestEl.textContent = String(saved.best);
    const passed = target ? perMinute >= target : true;
    statusEl.textContent = 'Time!';
    fill(resultEl, 
      callout(passed ? 'ok' : 'tip', `${counter.count} changes in ${Math.round(elapsed)} seconds${Math.round(elapsed) !== 60 ? ` (${perMinute} a minute)` : ''}.`, changesVerdict(perMinute, target)),
      saved.isBest && previousBest > 0 ? callout('ok', 'New personal best!', `Up from ${previousBest} to ${perMinute} a minute.`) : null,
      useMic ? el('p', { class: 'hint' }, 'The microphone counts a change each time it hears the next chord. Chord listening is approximate, so treat the number as a guide and compare it with your own previous scores.') : null);
    if (onDone) {
      onDone({ chords: list, changes: counter.count, perMinute, seconds: Math.round(elapsed), target, passed, best: saved.best, isBest: saved.isBest, counted: useMic ? 'microphone' : 'tap' });
    }
  }

  bag.add(micp.listener.on('onset', () => {
    if (phase !== 'running' || !useMic) return;
    later(() => {
      if (phase !== 'running') return;
      const expected = counter.expected;
      const verdict = micp.listener.analyzeChord(expected, { capo, candidates: list });
      if (!verdict.heard) return;
      let heard = null;
      if (verdict.matched) heard = expected;
      else if (verdict.best.name && list.includes(verdict.best.name) && verdict.best.score >= 0.5) heard = verdict.best.name;
      if (!heard) return;
      const first = counter.current === null;
      if (counter.feed(heard) || first) flash(heard);
      paint();
    }, 270);
  }));

  return () => bag.run();
}

// ---------------------------------------------------------------------------------------------
// Tuner drill
// ---------------------------------------------------------------------------------------------

export function mountTunerDrill(container, { onDone = null, listenOnly = false, autoStart = false } = {}) {
  const tunedStrings = new Set();
  let reported = false;
  const report = (complete) => {
    if (reported && !complete) return;
    reported = true;
    if (onDone) onDone({ complete, tuned: [...tunedStrings] });
  };
  const host = el('div', { class: 'stack' });
  container.append(host);
  const cleanup = mountTuner(host, {
    autoStart,
    onAllTuned: ({ tuned }) => {
      tuned.forEach((s) => tunedStrings.add(s));
      report(true);
    },
  });
  host.append(el('div', { class: 'cluster cluster--center' },
    el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => report(tunedStrings.size === 6) }, listenOnly ? 'I have seen how it works' : 'My guitar is in tune')));
  return cleanup;
}

// ---------------------------------------------------------------------------------------------
// Scale drill
// ---------------------------------------------------------------------------------------------

export function mountScaleDrill(container, { root = 'A', scale = 'minorPentatonic', bpm = 70, onDone = null } = {}) {
  ensureToolStyles();
  const bag = createBag();
  const micp = micPanel();
  bag.add(() => micp.destroy());
  bag.add(() => synth.stopAll());

  const rootPc = Math.max(0, noteToPc(root));
  const info = SCALE_INFO[scale] || SCALE_INFO.minorPentatonic;
  const scaleName = SCALE_INFO[scale] ? scale : 'minorPentatonic';
  const box = scaleBox(rootPc, scaleName);
  const seq = box.sequence;
  const leftHanded = Boolean(settings().leftHanded);
  const windowFrom = Math.max(0, box.fromFret - 1);
  const windowFrets = Math.max(5, box.toFret - windowFrom + (windowFrom === 0 ? 0 : 1));

  let mode = 'idle'; // 'idle' | 'listen' | 'play'
  let pos = 0;
  let run = 0;
  let wrongRun = 0;
  let slips = 0;
  let slipped = false;
  let startedAt = 0;
  let tempo = bpm;

  const boardWrap = el('div', { class: 'tl-fret tl-fret--fit' });
  const statusEl = el('p', { class: 'text-center bold', role: 'status', 'aria-live': 'polite' }, '');
  const resultEl = el('div', { class: 'stack stack--sm' });
  const listenBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => (mode === 'listen' ? stop() : listen()) }, 'Listen first');
  const playBtn = el('button', { type: 'button', class: 'btn btn--primary', onClick: () => (mode === 'play' ? stop() : play()) }, 'Play it with the microphone');
  const tempoCtl = stepper({ label: 'Listening tempo', value: bpm, min: 40, max: 160, step: 1, bigStep: 5, unit: 'bpm', onChange: (v) => { tempo = v; transport.setBpm(v); } });

  function draw(activeIndex = -1) {
    const active = activeIndex >= 0 ? seq[activeIndex] : null;
    const markers = box.positions.map((p) => {
      const isActive = active && p.string === active.string && p.fret === active.fret;
      return {
        string: p.string, fret: p.fret, label: NOTE_NAMES[pcOf(p.midi)],
        color: isActive ? 'ok' : undefined, root: p.isRoot, pulse: Boolean(isActive),
      };
    });
    fill(boardWrap, fretboardView({
      frets: windowFrets, fromFret: windowFrom, markers, leftHanded,
      label: `${root} ${info.label}, frets ${box.fromFret} to ${box.toFret}`,
    }));
  }
  function describe(i) {
    const n = seq[i];
    return `Note ${i + 1} of ${seq.length}: ${stringLabel(n.string)} (string ${n.string}), ${n.fret === 0 ? 'open' : `fret ${n.fret}`} — ${NOTE_NAMES[pcOf(n.midi)]}`;
  }

  const transport = createTransport({
    bpm,
    stepsPerBeat: 1,
    onStep(step, time) {
      if (step >= seq.length) {
        transport.visual(time, stop);
        return;
      }
      const n = seq[step];
      synth.note(n.string, n.fret, time, 60 / tempo + 0.25);
      transport.visual(time, () => {
        draw(step);
        statusEl.textContent = describe(step);
      });
    },
    onStop() {
      if (mode !== 'listen') return;
      mode = 'idle'; // stopped from outside (the page was hidden)
      setButtons();
      draw();
    },
  });
  bag.add(() => transport.stop());

  function setButtons() {
    listenBtn.textContent = mode === 'listen' ? 'Stop' : 'Listen first';
    playBtn.textContent = mode === 'play' ? 'Stop' : 'Play it with the microphone';
  }
  function stop() {
    transport.stop();
    synth.stopAll();
    micp.stop();
    mode = 'idle';
    setButtons();
    draw();
    if (!resultEl.childElementCount) statusEl.textContent = '';
  }
  async function listen() {
    stop();
    fill(resultEl, );
    if (!(await transport.start())) return;
    mode = 'listen';
    setButtons();
  }
  async function play() {
    stop();
    fill(resultEl, );
    if (!(await micp.start())) return;
    mode = 'play';
    pos = 0;
    run = 0;
    wrongRun = 0;
    slips = 0;
    slipped = false;
    startedAt = 0;
    setButtons();
    draw(0);
    statusEl.textContent = `${describe(0)}. Take your time: I wait for each note.`;
  }

  bag.add(micp.listener.on('pitch', (p) => {
    if (mode !== 'play' || pos >= seq.length || p.clarity < 0.8) return;
    const targetNote = seq[pos];
    if (p.nearestMidi === targetNote.midi) {
      run++;
      wrongRun = 0;
      if (run < 2) return;
      if (!startedAt) startedAt = performance.now();
      pos++;
      run = 0;
      slipped = false;
      if (pos >= seq.length) {
        complete();
        return;
      }
      draw(pos);
      statusEl.textContent = describe(pos);
      return;
    }
    run = 0;
    const previous = pos > 0 ? seq[pos - 1].midi : null;
    if (p.nearestMidi === previous) return; // the last note is still ringing
    wrongRun++;
    if (wrongRun >= 6 && !slipped) {
      slipped = true;
      slips++;
      statusEl.textContent = `${describe(pos)}. I heard ${midiToName(p.nearestMidi)}; find the pulsing dot.`;
    }
  }));

  function complete() {
    const seconds = Math.max(1, (performance.now() - startedAt) / 1000);
    const notesPerMinute = Math.round(((seq.length - 1) * 60) / seconds);
    const accuracy = seq.length / (seq.length + slips);
    micp.stop();
    mode = 'idle';
    setButtons();
    draw();
    const saved = store.recordDrill(`scale:${root}-${scaleName}`, notesPerMinute);
    store.logPractice(Math.round(seconds));
    statusEl.textContent = 'Up and back down: done.';
    fill(resultEl, 
      callout('ok', `All ${seq.length} notes in ${Math.round(seconds)} seconds.`,
        slips === 0 ? 'No wrong notes heard. ' : `${slips} slip${slips === 1 ? '' : 's'} along the way. `,
        `That is about ${notesPerMinute} notes a minute${saved.isBest ? ', your best so far' : ` (best: ${saved.best})`}.`),
      el('p', { class: 'hint' }, 'Even and clean matters more than fast. Use one finger per fret and alternate your pick: down, up, down, up.'));
    if (onDone) onDone({ root, scale: scaleName, notes: seq.length, seconds: Math.round(seconds), slips, accuracy, notesPerMinute, best: saved.best });
  }

  draw();
  container.append(el('div', { class: 'stack' },
    el('div', {},
      el('h3', { class: 'card-title' }, `${root} ${info.label.toLowerCase()}`),
      el('p', { class: 'text-dim text-sm' }, `One position, frets ${box.fromFret}–${box.toFret}. Dots with a white ring are the root note (${root}). Play from the lowest ${root} up to the top and back down.`)),
    boardWrap,
    statusEl,
    el('div', { class: 'cluster cluster--center' }, listenBtn, playBtn),
    tempoCtl.node,
    micp.node,
    headphonesHint(),
    resultEl));
  return () => bag.run();
}

// ---------------------------------------------------------------------------------------------
// Ear drill (inside a lesson): a fixed number of questions with a pass mark
// ---------------------------------------------------------------------------------------------

export function mountEarDrill(container, { mode = 'major-minor', chords = null, semitones = null, questions = 8, pass = 6, id = '', onDone = null } = {}) {
  ensureToolStyles();
  const bag = createBag();
  bag.add(() => synth.stopAll());
  const total = Math.max(3, Math.min(20, Math.round(questions)));
  const need = Math.max(1, Math.min(total, Math.round(pass)));
  let n = 0;
  let right = 0;
  let question = null;
  let answered = false;
  let last = null;

  const progressEl = el('div', { class: 'cluster cluster--center', role: 'status' });
  const optionsHost = el('div', { class: 'tl-options' });
  const feedbackEl = el('div', { class: 'stack stack--sm', role: 'status', 'aria-live': 'polite' });
  const playBtn = el('button', { type: 'button', class: 'btn btn--primary btn--lg', dataset: { action: 'ear-play' }, onClick: () => (question ? play() : next()) }, 'Play the first sound');
  const nextBtn = el('button', { type: 'button', class: 'btn btn--secondary hidden', dataset: { action: 'ear-next' }, onClick: () => next() }, 'Next question');

  function paintProgress() {
    fill(progressEl,
      el('span', { class: 'badge badge--primary' }, n === 0 ? `${total} questions` : `Question ${Math.min(n, total)} of ${total}`),
      el('span', { class: 'badge' }, `${right} right`),
      el('span', { class: 'badge' }, `${need} to pass`));
  }

  async function play() {
    if (!question || !(await wakeAudio())) return;
    synth.stopAll();
    playEarSound(question.play, audioNow() + 0.06);
  }

  function next() {
    if (n >= total) return;
    question = earQuestion(mode, Math.random, { chords: chords || undefined, semitones: semitones || undefined, avoid: last });
    last = question.play.type === 'chord' ? question.play.name : question.avoidKey || null;
    answered = false;
    n++;
    fill(feedbackEl);
    nextBtn.classList.add('hidden');
    playBtn.textContent = 'Play it again';
    optionsHost.className = question.options.length > 4 ? 'tl-options tl-options--wide' : 'tl-options';
    fill(optionsHost, ...question.options.map((label, i) => el('button', { type: 'button', class: 'quiz-option', dataset: { option: String(i) }, onClick: () => answer(i) }, label)));
    paintProgress();
    play();
  }

  function answer(i) {
    if (!question || answered) return;
    answered = true;
    const ok = i === question.answer;
    if (ok) right++;
    [...optionsHost.children].forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === question.answer) btn.classList.add('is-correct');
      else if (idx === i) btn.classList.add('is-wrong');
    });
    fill(feedbackEl, callout(ok ? 'ok' : 'error', ok ? 'Yes.' : `Not this time: it was "${question.options[question.answer]}".`, question.explain));
    paintProgress();
    if (n >= total) finish();
    else nextBtn.classList.remove('hidden');
  }

  function finish() {
    const passed = right >= need;
    try {
      store.recordDrill(`eardrill:${id || mode}`, right);
      store.logPractice(Math.max(30, total * 12));
    } catch {
      // progress is a nicety here
    }
    playBtn.classList.add('hidden');
    feedbackEl.append(
      callout(passed ? 'ok' : 'warn', passed ? `${right} of ${total}: passed.` : `${right} of ${total} this time; ${need} passes.`,
        passed ? 'Your ears are doing the work. A few minutes of this a day keeps sharpening them.' : 'That is normal at first. Go again: the same sounds get easier to tell apart every round.'),
      el('div', { class: 'cluster cluster--center' },
        el('button', { type: 'button', class: 'btn btn--primary', dataset: { action: 'ear-again' }, onClick: reset }, 'Another round'),
        el('a', { class: 'btn btn--ghost', href: '#/tools/ear' }, 'Open the full ear trainer')));
    if (onDone) onDone({ right, total, passed });
  }

  function reset() {
    synth.stopAll();
    n = 0;
    right = 0;
    question = null;
    answered = false;
    fill(optionsHost);
    fill(feedbackEl);
    playBtn.classList.remove('hidden');
    playBtn.textContent = 'Play the first sound';
    nextBtn.classList.add('hidden');
    paintProgress();
  }

  const m = EAR_MODES.find((x) => x.id === mode);
  paintProgress();
  container.append(el('div', { class: 'stack' },
    m ? el('p', { class: 'text-dim' }, m.intro) : null,
    progressEl,
    el('div', { class: 'cluster cluster--center' }, playBtn, nextBtn),
    optionsHost,
    feedbackEl));
  return () => bag.run();
}

// ---------------------------------------------------------------------------------------------
// Record yourself and compare (for techniques the microphone cannot judge)
// ---------------------------------------------------------------------------------------------

/** Play a chart once through the synth, starting now. → seconds it lasts. */
function playChartOnce(chart) {
  const full = expandChart(chart);
  const spb = 60 / full.bpm;
  const t0 = audioNow() + 0.12;
  for (const e of full.events) {
    const when = t0 + e.t * spb;
    if (e.type === 'strum') synth.strum(e.chord, e.dir, when, { capo: full.capo, muted: e.muted, gain: 0.5 });
    else synth.note(e.string, e.fret, when, Math.max(0.25, e.dur * spb), { capo: full.capo, gain: 0.55 });
  }
  return full.totalBeats * spb + 0.6;
}

export function mountSelfCheck(container, { chart = null, seconds = 8, listenFor = [] } = {}) {
  ensureToolStyles();
  const bag = createBag();
  const micp = micPanel();
  bag.add(() => micp.destroy());
  bag.add(() => synth.stopAll());
  const length = Math.max(3, Math.min(20, Math.round(seconds)));
  let recorder = null;
  let chunks = [];
  let url = null;
  let player = null;
  let timer = null;
  const canRecord = typeof MediaRecorder === 'function';

  const statusEl = el('p', { class: 'text-center bold', role: 'status', 'aria-live': 'polite' }, '');
  const recBtn = el('button', { type: 'button', class: 'btn btn--primary btn--lg', dataset: { action: 'record' }, onClick: () => (recorder ? stopRecording() : startRecording()) }, `Record ${length} seconds`);
  const mineBtn = el('button', { type: 'button', class: 'btn btn--secondary', disabled: true, dataset: { action: 'play-mine' }, onClick: playMine }, 'Play my recording');
  const refBtn = chart ? el('button', { type: 'button', class: 'btn btn--secondary', dataset: { action: 'play-reference' }, onClick: playReference }, 'Hear how it should sound') : null;

  function dropRecording() {
    if (player) {
      try {
        player.pause();
      } catch {
        // not playing
      }
    }
    player = null;
    if (url) URL.revokeObjectURL(url);
    url = null;
  }
  bag.add(() => {
    clearTimeout(timer);
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // already stopped
      }
    }
    recorder = null;
    dropRecording();
  });

  async function playReference() {
    if (!(await wakeAudio())) return;
    synth.stopAll();
    if (player) player.pause();
    const secs = playChartOnce(chart);
    statusEl.textContent = 'Playing the reference…';
    clearTimeout(timer);
    timer = setTimeout(() => { statusEl.textContent = ''; }, secs * 1000);
  }

  async function startRecording() {
    if (!canRecord) return;
    synth.stopAll();
    dropRecording();
    mineBtn.disabled = true;
    const ok = await micp.start();
    if (!ok || !mic.stream) return;
    chunks = [];
    try {
      recorder = new MediaRecorder(mic.stream);
    } catch (err) {
      statusEl.textContent = 'This browser cannot record here. Listen to the reference and judge by ear with the checklist.';
      micp.stop();
      return;
    }
    const mine = recorder;
    mine.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mine.onstop = () => {
      if (recorder === mine) recorder = null;
      micp.stop();
      recBtn.textContent = `Record again (${length} seconds)`;
      if (!chunks.length) {
        statusEl.textContent = 'Nothing was recorded. Try again.';
        return;
      }
      url = URL.createObjectURL(new Blob(chunks, { type: mine.mimeType || 'audio/webm' }));
      mineBtn.disabled = false;
      statusEl.textContent = 'Recorded. Play it back, then play the reference, and compare.';
    };
    mine.start();
    recBtn.textContent = 'Stop recording';
    let left = length;
    statusEl.textContent = `Recording… ${left}`;
    const tick = () => {
      left--;
      if (!recorder || recorder !== mine) return;
      if (left <= 0) return stopRecording();
      statusEl.textContent = `Recording… ${left}`;
      timer = setTimeout(tick, 1000);
      return undefined;
    };
    clearTimeout(timer);
    timer = setTimeout(tick, 1000);
  }

  function stopRecording() {
    clearTimeout(timer);
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }

  function playMine() {
    if (!url) return;
    synth.stopAll();
    if (player) player.pause();
    player = new Audio(url);
    player.play().catch(() => { statusEl.textContent = 'The recording could not be played in this browser.'; });
    statusEl.textContent = 'Playing your recording…';
    player.onended = () => { statusEl.textContent = ''; };
  }

  container.append(el('div', { class: 'stack' },
    listenFor.length ? el('div', {}, el('h3', { class: 'section-title' }, 'What to listen for'), el('ul', { class: 'tip-list' }, listenFor.map((t) => el('li', {}, t)))) : null,
    canRecord ? null : callout('warn', 'This browser cannot record.', 'Listen to the reference, play it yourself and judge by ear with the list above.'),
    el('div', { class: 'cluster cluster--center' }, refBtn, canRecord ? recBtn : null, canRecord ? mineBtn : null),
    statusEl,
    micp.node,
    el('p', { class: 'hint' }, 'The recording stays in this page\'s memory only. It is never saved or sent anywhere, and it is thrown away when you leave this step.')));
  return () => bag.run();
}

export { chordLabelLong };
