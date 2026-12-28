// tools/trainers.js — the chord-change trainer page and the strumming trainer.

import { el } from '../core/dom.js';
import store from '../core/store.js';
import { getChord } from '../core/music.js';
import { synth } from '../audio/synth.js';
import { strumPatternView, strumSlots } from '../ui/diagrams.js';
import { mountChordChangeDrill } from './drills.js';
import { STRUM_PRESETS, judgeStrums, patternProblems, strumAdvice } from './theory.js';
import { clickBleed } from '../game/scoring.js';
import {
  callout, chordDisplayName, chordOptions, createBag, createTransport, ensureToolStyles, headphonesHint, heardDelay,
  micPanel, segmented, selectField, stepper, strumAny, fill,
} from './shared.js';

// ---------------------------------------------------------------------------------------------
// One-minute changes
// ---------------------------------------------------------------------------------------------

const CHANGE_PAIRS = [
  ['Em', 'Am'], ['Em', 'G'], ['G', 'C'], ['G', 'D'], ['C', 'D'], ['A', 'D'], ['A', 'E'], ['D', 'E'], ['Am', 'C'],
  ['C', 'G', 'Am'], ['Am', 'Dm'], ['E', 'B7'], ['C', 'F'], ['Am', 'F'], ['G', 'Bm'], ['D', 'F#m'],
];

export function mountChangesTrainer(container, params = []) {
  ensureToolStyles();
  // #/tools/changes/Em-Am opens straight on that change (used by the daily practice plan).
  const asked = String(params[0] || '').split('-').filter((c) => getChord(c));
  let chords = new Set(asked).size >= 2 ? [...new Set(asked)] : ['Em', 'Am'];
  let seconds = 60;
  let drillCleanup = null;
  const drillHost = el('div', { class: 'card' });
  const bestsHost = el('div', { class: 'stack stack--sm' });

  function remount() {
    if (drillCleanup) drillCleanup();
    fill(drillHost, );
    drillCleanup = mountChordChangeDrill(drillHost, { chords, seconds, onDone: drawBests });
    presetChips.forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.key === chords.join('-'))));
    selA.value = chords[0];
    selB.value = chords[1];
  }

  function drawBests() {
    const drills = store.get().drills;
    const rows = Object.keys(drills)
      .filter((k) => k.startsWith('changes:'))
      .map((k) => ({ names: k.slice(8).split('-'), best: drills[k].best, last: drills[k].history[drills[k].history.length - 1] }))
      .filter((r) => r.names.every((n) => getChord(n)))
      .sort((a, b) => a.best - b.best);
    if (!rows.length) {
      fill(bestsHost, el('p', { class: 'text-dim text-sm' }, 'Your best scores will be listed here, slowest change first, so you always know what to practise next.'));
      return;
    }
    fill(bestsHost, el('div', { class: 'list' }, rows.map((r) =>
      el('button', {
        type: 'button', class: 'list-item',
        onClick: () => {
          chords = r.names;
          remount();
          drillHost.scrollIntoView({ block: 'start', behavior: 'auto' });
        },
      },
      el('span', { class: 'list-item-main' },
        el('span', { class: 'list-item-title' }, r.names.map(chordDisplayName).join(' ↔ ')),
        el('span', { class: 'list-item-sub' }, r.last ? `Last: ${r.last.value} a minute on ${r.last.day}` : '')),
      el('span', { class: 'list-item-end bold' }, `${r.best} / min`)))));
  }

  const presetChips = CHANGE_PAIRS.map((pair) =>
    el('button', {
      type: 'button', class: 'chip', 'aria-pressed': 'false', dataset: { key: pair.join('-') },
      onClick: () => {
        chords = [...pair];
        remount();
      },
    }, pair.join(' ↔ ')));
  const selA = selectField('First chord', chordOptions(), chords[0], (v) => pickCustom(0, v));
  const selB = selectField('Second chord', chordOptions(), chords[1], (v) => pickCustom(1, v));
  function pickCustom(i, value) {
    const next = [chords[0], chords[1]];
    next[i] = value;
    if (next[0] === next[1]) {
      (i === 0 ? selA : selB).value = chords[i];
      return;
    }
    chords = next;
    remount();
  }
  const lengthCtl = segmented([{ value: 30, label: '30 seconds' }, { value: 60, label: '1 minute' }, { value: 120, label: '2 minutes' }], seconds, (v) => {
    seconds = v;
    remount();
  }, 'Length');

  container.append(
    el('div', { class: 'card' },
      el('h2', { class: 'card-title' }, 'Pick a change'),
      el('div', { class: 'cluster' }, presetChips),
      el('div', { class: 'tl-controls' }, selA.node, selB.node),
      el('div', { class: 'field' }, el('span', { class: 'label' }, 'Length'), lengthCtl)),
    drillHost,
    el('div', { class: 'card' }, el('h2', { class: 'card-title' }, 'Your changes'), bestsHost),
    el('div', { class: 'callout callout--tip' },
      el('strong', {}, 'Why this works. '),
      'Songs fall apart at the chord changes, not at the chords. One focused minute a day on your slowest change does more than half an hour of playing through it. Aim for 30 a minute, then 60.'));
  remount();
  drawBests();
  return () => {
    if (drillCleanup) drillCleanup();
  };
}

// ---------------------------------------------------------------------------------------------
// Strumming trainer
// ---------------------------------------------------------------------------------------------

export function mountStrumTrainer(container) {
  ensureToolStyles();
  const bag = createBag();
  const micp = micPanel();
  bag.add(() => micp.destroy());
  bag.add(() => synth.stopAll());

  let preset = STRUM_PRESETS.find((p) => p.id === 'down-down-up');
  let pattern = preset.pattern;
  let beatsPerBar = preset.beatsPerBar;
  let bpm = 70;
  let bars = 4;
  let chord = 'Em';
  let guide = false;
  let phase = 'idle'; // 'idle' | 'demo' | 'run'
  let onsets = [];
  let expected = [];
  let countClicks = []; // when each count-in click is heard
  let clickMuted = false; // the microphone hears the click: no click (and no guide strums) while judging
  let view = null;

  const viewHost = el('div', { class: 'center' });
  const hintEl = el('p', { class: 'text-dim text-sm text-center' }, '');
  const statusEl = el('p', { class: 'text-center bold', role: 'status', 'aria-live': 'polite' }, '');
  const resultEl = el('div', { class: 'stack stack--sm' });
  const customInput = el('input', {
    class: 'input mono', type: 'text', value: pattern, maxlength: 32, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    'aria-label': 'Custom strum pattern', onInput: () => applyCustom(customInput.value),
  });
  const customProblem = el('p', { class: 'hint text-warn hidden' }, '');
  const bleedEl = el('p', { class: 'hint text-warn text-center hidden', role: 'status', dataset: { role: 'click-muted' } }, '');

  function drawPattern() {
    view = strumPatternView(pattern, { beatsPerBar });
    fill(viewHost, view);
    hintEl.textContent = preset ? preset.hint : 'Your own pattern.';
  }
  function applyCustom(text) {
    const cleaned = text.replace(/\s+/g, '').replace(/d/g, 'D').replace(/u/g, 'U').replace(/X/g, 'x');
    const problems = patternProblems(cleaned, beatsPerBar);
    customProblem.textContent = problems[0] || '';
    customProblem.classList.toggle('hidden', problems.length === 0);
    if (problems.length) return;
    stop();
    pattern = cleaned;
    preset = STRUM_PRESETS.find((p) => p.pattern === pattern && p.beatsPerBar === beatsPerBar) || null;
    presetSel.value = preset ? preset.id : 'custom';
    drawPattern();
  }

  const presetSel = selectField('Pattern', [
    ...STRUM_PRESETS.map((p) => ({ value: p.id, label: `${p.name}  (${p.beatsPerBar === 4 ? '4/4' : p.beatsPerBar === 3 ? '3/4' : '6/8'})` })),
    { value: 'custom', label: 'My own pattern' },
  ], preset.id, (id) => {
    const found = STRUM_PRESETS.find((p) => p.id === id);
    if (!found) return;
    stop();
    preset = found;
    pattern = found.pattern;
    beatsPerBar = found.beatsPerBar;
    customInput.value = pattern;
    customProblem.classList.add('hidden');
    drawPattern();
  });
  const chordSel = selectField('Chord to hold', chordOptions(), chord, (v) => { chord = v; });
  const tempoCtl = stepper({ label: 'Tempo', value: bpm, min: 40, max: 160, step: 1, bigStep: 5, unit: 'bpm', onChange: (v) => { bpm = v; transport.setBpm(v); } });
  const barsCtl = segmented([2, 4, 8].map((n) => ({ value: n, label: `${n} bars` })), bars, (v) => { bars = v; }, 'Length');
  const guideSwitch = el('label', { class: 'switch' },
    el('input', { type: 'checkbox', onChange: (e) => { guide = e.target.checked; } }),
    el('span', { class: 'switch-track' }), el('span', {}, 'Play the strums along with me (use headphones)'));

  const slotsOf = () => strumSlots(pattern, beatsPerBar);

  const transport = createTransport({
    bpm,
    onStep(step, time) {
      const slots = slotsOf();
      const count = slots.length;
      const bar = Math.floor(step / count) - 1; // bar −1 is the count-in
      const slot = step % count;
      const s = slots[slot];
      const total = phase === 'demo' ? 2 : bars;
      if (bar >= total) {
        transport.visual(time + 0.25, finishRun);
        return;
      }
      if (phase === 'run' && bar === 0 && slot === 0) checkClickBleed(60 / transport.bpm);
      if (s.isBeat && !(clickMuted && bar >= 0)) synth.click(time, slot === 0);
      if (bar < 0) {
        if (s.isBeat) {
          if (phase === 'run') countClicks.push(time + heardDelay());
          transport.visual(time, () => { statusEl.textContent = `Count-in: ${s.beat}`; });
        }
        return;
      }
      const playSound = phase === 'demo' || (guide && !clickMuted);
      if (s.char !== '-') {
        if (playSound) strumAny(chord, s.char === 'U' ? 'U' : 'D', time, { muted: s.char === 'x', gain: 0.45 });
        if (phase === 'run') expected.push({ t: time + heardDelay(), slot, bar });
      }
      transport.visual(time, () => {
        view.setActive(slot);
        if (slot === 0) statusEl.textContent = `Bar ${bar + 1} of ${total}`;
      });
    },
    onStop() {
      if (view) view.setActive(-1);
      if (phase !== 'idle') stop(); // stopped from outside (the page was hidden): tidy up the rest too
    },
  });
  bag.add(() => transport.stop());

  bag.add(micp.listener.on('onset', (o) => {
    if (phase === 'run') onsets.push(o.time);
  }));

  /**
   * The count-in is over: did the microphone hear the clicks themselves (speakers, no headphones)? Then
   * every click would be scored as a perfectly timed strum, so the click falls silent for the judged bars
   * and the arrows keep the beat.
   */
  function checkClickBleed(beat) {
    const reach = Math.min(0.45, beat * 0.8);
    let now = 0;
    try {
      now = micp.listener.now();
    } catch {
      now = 0;
    }
    const done = countClicks.filter((c) => c + reach <= now); // the last click's echo may still be on its way
    if (!clickBleed(done, onsets, { reach }).bleed) return;
    clickMuted = true;
    bleedEl.textContent = 'I can hear the click through your speaker, so it is muted while I listen — follow the arrows. With headphones you keep the click.';
    bleedEl.classList.remove('hidden');
  }

  function setButtons() {
    demoBtn.textContent = phase === 'demo' ? 'Stop' : 'Hear the pattern';
    startBtn.textContent = phase === 'run' ? 'Stop' : 'Start, and listen to me';
  }
  function stop() {
    phase = 'idle';
    transport.stop();
    synth.stopAll();
    micp.stop();
    setButtons();
  }
  async function begin(kind) {
    if (phase !== 'idle') {
      stop();
      statusEl.textContent = '';
      return;
    }
    fill(resultEl, );
    if (kind === 'run' && !(await micp.start())) return;
    onsets = [];
    expected = [];
    countClicks = [];
    clickMuted = false;
    bleedEl.classList.add('hidden');
    transport.setBpm(bpm);
    transport.setStepsPerBeat(slotsOf().length / beatsPerBar);
    synth.preload([chord]);
    phase = kind;
    setButtons();
    statusEl.textContent = 'Count-in…';
    if (!(await transport.start(0.2))) stop();
  }
  function finishRun() {
    const kind = phase;
    const heard = [...onsets];
    const wanted = [...expected];
    stop();
    statusEl.textContent = '';
    if (kind !== 'run' || !wanted.length) return;
    // What was heard during the count-in is not part of the judged bars.
    const judged = judgeStrums(wanted, heard.filter((t) => t >= wanted[0].t - 0.16));
    const slots = slotsOf();
    const percent = Math.round(judged.accuracy * 100);
    const key = `strum:${pattern}@${beatsPerBar}`;
    const saved = store.recordDrill(key, percent);
    store.logPractice(Math.round((bars + 1) * beatsPerBar * 60 / bpm));
    const perSlot = slots.map((s, i) => {
      if (s.char === '-') return { text: '·', cls: '' };
      const rs = judged.results.filter((r) => r.slot === i);
      const hit = rs.filter((r) => r.result !== 'miss').length;
      const rate = rs.length ? hit / rs.length : 0;
      return { text: `${hit}/${rs.length}`, cls: rate >= 0.8 ? 'is-ok' : rate >= 0.5 ? 'is-warn' : 'is-err' };
    });
    fill(resultEl, 
      callout(percent >= 80 ? 'ok' : percent >= 50 ? 'tip' : 'warn', `Timing: ${percent}%.`,
        `${judged.perfect} spot on, ${judged.good} close, ${judged.misses} missed${judged.extras ? `, ${judged.extras} extra` : ''}.`,
        saved.isBest && percent > 0 ? ' A new best for this pattern.' : percent === 0 ? '' : ` Your best for this pattern: ${saved.best}%.`),
      el('div', { class: 'center' }, strumPatternView(pattern, { beatsPerBar })),
      el('div', { class: 'center' }, el('div', { class: 'tl-slot-stats', style: { '--slots': String(slots.length) }, role: 'img', 'aria-label': 'Strums heard in time, per position in the bar' },
        perSlot.map((p) => el('div', { class: `tl-slot-stat ${p.cls}` }, p.text)))),
      el('p', { class: 'hint text-center' }, 'Under each arrow: strums heard in time out of bars played.'),
      el('ul', { class: 'tip-list' }, strumAdvice(judged, pattern, slots.map((s) => s.count)).map((t) => el('li', {}, t))),
      el('p', { class: 'hint' }, 'Only the timing is judged. A microphone cannot tell a down-strum from an up-strum, so watch your hand: down on the numbers, up on the "ands".'));
  }

  const demoBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => begin('demo') }, 'Hear the pattern');
  const startBtn = el('button', { type: 'button', class: 'btn btn--primary btn--lg', onClick: () => begin('run') }, 'Start, and listen to me');

  drawPattern();
  container.append(
    el('div', { class: 'card' },
      viewHost, hintEl, statusEl, bleedEl,
      el('div', { class: 'cluster cluster--center' }, startBtn, demoBtn),
      micp.node),
    resultEl,
    el('div', { class: 'card' },
      el('div', { class: 'tl-controls' }, presetSel.node, chordSel.node),
      el('div', { class: 'field' },
        el('label', { class: 'label' }, 'Or type your own: D down, U up, x muted, - miss'), customInput, customProblem),
      tempoCtl.node,
      el('div', { class: 'field' }, el('span', { class: 'label' }, 'Length'), barsCtl),
      guideSwitch,
      headphonesHint()),
    el('div', { class: 'callout callout--tip' },
      el('strong', {}, 'The one rule of strumming. '),
      'Your hand never stops: it swings down on every beat and up in between, like a pendulum. A rest is not a pause, it is a swing that misses the strings. After one bar of count-in, strum along with the click.'));
  return () => bag.run();
}
