// tools/metronome.js — metronome with tap tempo, accents and subdivisions.

import { el } from '../core/dom.js';
import { synth } from '../audio/synth.js';
import { createBag, createTransport, ensureToolStyles, segmented, softTick, stepper, fill,
} from './shared.js';

const TEMPO_WORDS = [
  [60, 'Very slow: for learning a new change'], [76, 'Slow: ballad'], [100, 'Walking pace'], [120, 'Medium: most pop songs'],
  [144, 'Lively'], [176, 'Fast'], [999, 'Very fast'],
];
const SUBDIVISIONS = [
  { value: 1, label: 'Beats', say: '1  2  3  4' },
  { value: 2, label: 'Eighths', say: '1 & 2 & 3 & 4 &' },
  { value: 3, label: 'Triplets', say: '1-and-a 2-and-a' },
  { value: 4, label: 'Sixteenths', say: '1 e & a 2 e & a' },
];

export function mountMetronome(container) {
  ensureToolStyles();
  const bag = createBag();
  let bpm = 80;
  let beats = 4;
  let sub = 1;
  let accent = true;
  let taps = [];

  const beatsWrap = el('div', { class: 'tl-beats', role: 'img', 'aria-label': 'Beats in the bar' });
  const bpmEl = el('div', { class: 'tl-big' }, String(bpm));
  const wordEl = el('div', { class: 'text-dim' }, '');
  const sayEl = el('p', { class: 'text-dim text-sm text-center' }, '');
  let dots = [];

  function drawBeats() {
    dots = Array.from({ length: beats }, (_, i) => el('div', { class: i === 0 && accent ? 'tl-beat is-accent' : 'tl-beat' }, String(i + 1)));
    fill(beatsWrap, ...dots);
  }
  function describe() {
    bpmEl.textContent = String(bpm);
    wordEl.textContent = TEMPO_WORDS.find(([limit]) => bpm < limit)[1];
    sayEl.textContent = `Count: ${SUBDIVISIONS.find((s) => s.value === sub).say}`;
  }

  const transport = createTransport({
    bpm,
    stepsPerBeat: sub,
    onStep(step, time) {
      const perBar = beats * sub;
      const inBar = step % perBar;
      const beat = Math.floor(inBar / sub);
      if (inBar % sub === 0) {
        synth.click(time, accent && beat === 0);
        transport.visual(time, () => dots.forEach((d, i) => d.classList.toggle('is-active', i === beat)));
      } else {
        softTick(time);
      }
    },
    onStop() {
      dots.forEach((d) => d.classList.remove('is-active'));
      startBtn.textContent = 'Start';
      startBtn.setAttribute('aria-pressed', 'false');
    },
  });
  bag.add(() => transport.stop());

  // Changing the grid restarts from beat 1 so the count on screen always matches the sound.
  async function restartIfRunning() {
    if (!transport.running) return;
    transport.stop();
    if (await transport.start()) {
      startBtn.textContent = 'Stop';
      startBtn.setAttribute('aria-pressed', 'true');
    }
  }

  const startBtn = el('button', {
    type: 'button', class: 'btn btn--primary btn--lg', 'aria-pressed': 'false',
    onClick: async () => {
      if (transport.running) {
        transport.stop();
        return;
      }
      if (await transport.start()) {
        startBtn.textContent = 'Stop';
        startBtn.setAttribute('aria-pressed', 'true');
      }
    },
  }, 'Start');

  const tempo = stepper({
    label: 'Tempo', value: bpm, min: 30, max: 240, step: 1, bigStep: 5, unit: 'bpm',
    onChange: (v) => {
      bpm = v;
      transport.setBpm(v);
      describe();
    },
  });

  const tapBtn = el('button', {
    type: 'button', class: 'btn btn--secondary btn--lg',
    onClick: () => {
      const now = performance.now();
      taps = taps.filter((t) => now - t < 2500);
      taps.push(now);
      if (taps.length < 2) {
        tapBtn.textContent = 'Tap again…';
        return;
      }
      const gaps = taps.slice(1).map((t, i) => t - taps[i]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      const next = Math.max(30, Math.min(240, Math.round(60000 / avg)));
      bpm = next;
      tempo.value = next;
      transport.setBpm(next);
      describe();
      tapBtn.textContent = 'Tap tempo';
      if (taps.length > 6) taps.shift();
    },
  }, 'Tap tempo');

  const beatsCtl = segmented([2, 3, 4, 6].map((n) => ({ value: n, label: String(n) })), beats, (v) => {
    beats = v;
    drawBeats();
    restartIfRunning();
  }, 'Beats in a bar');
  const subCtl = segmented(SUBDIVISIONS.map((s) => ({ value: s.value, label: s.label })), sub, (v) => {
    sub = v;
    transport.setStepsPerBeat(v);
    describe();
    restartIfRunning();
  }, 'Subdivision');
  const accentSwitch = el('label', { class: 'switch' },
    el('input', {
      type: 'checkbox', checked: true,
      onChange: (e) => {
        accent = e.target.checked;
        drawBeats();
      },
    }),
    el('span', { class: 'switch-track' }), el('span', {}, 'Accent beat 1'));

  drawBeats();
  describe();
  container.append(
    el('div', { class: 'card tl-center' },
      beatsWrap,
      el('div', {}, bpmEl, el('div', { class: 'tag' }, 'beats per minute')),
      wordEl,
      el('div', { class: 'cluster cluster--center' }, startBtn, tapBtn),
      sayEl),
    el('div', { class: 'card' },
      tempo.node,
      el('div', { class: 'tl-controls' },
        el('div', { class: 'field' }, el('span', { class: 'label' }, 'Beats in a bar'), beatsCtl),
        el('div', { class: 'field' }, el('span', { class: 'label' }, 'Clicks between beats'), subCtl)),
      accentSwitch),
    el('div', { class: 'callout callout--tip' },
      el('strong', {}, 'How to practise with a click. '),
      'Set it slow enough that you never have to stop. Play four bars perfectly, then add 5 bpm. If you stumble, go back 10. "Tap tempo": tap the button in time with a song in your head to find its speed.'));
  return () => bag.run();
}
