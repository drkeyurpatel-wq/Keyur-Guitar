// tools/explore.js — scale explorer, capo / transpose calculator and the backing-track jammer.

import { el } from '../core/dom.js';
import store from '../core/store.js';
import { NOTE_NAMES, SCALES, chordsInKey, getChord, keyNoteNames, noteToPc, pcOf, scaleFretboard } from '../core/music.js';
import { synth } from '../audio/synth.js';
import { chordDiagram, fretboardView, strumSlots } from '../ui/diagrams.js';
import { mountScaleDrill } from './drills.js';
import {
  KEY_NAMES, PROGRESSIONS, SCALE_INFO, buildProgression, capoOptions, jamScale, keyLabel, parseChordList, scaleBox, shapesToSounding,
  transposeAll,
} from './theory.js';
import {
  audioNow, callout, createBag, createTransport, ensureToolStyles, segmented, selectField, settings, stepper, strumAny, wakeAudio, fill,
} from './shared.js';

function chordChip(name) {
  if (getChord(name)) return el('a', { class: 'chip', href: `#/chords/${encodeURIComponent(name)}`, title: `Open ${name} in the chord library` }, name);
  return el('span', { class: 'chip', title: 'Not in the chord library' }, name);
}

// ---------------------------------------------------------------------------------------------
// Scale explorer
// ---------------------------------------------------------------------------------------------

export function mountScaleExplorer(container) {
  ensureToolStyles();
  const bag = createBag();
  bag.add(() => synth.stopAll());
  let root = 'A';
  let scale = 'minorPentatonic';
  let labels = 'notes';
  let drillCleanup = null;
  bag.add(() => drillCleanup && drillCleanup());
  const leftHanded = Boolean(settings().leftHanded);

  const boardWrap = el('div', { class: 'tl-fret' });
  const infoEl = el('div', { class: 'stack stack--sm' });
  const drillHost = el('div', { class: 'card' });

  function draw() {
    const rootPc = noteToPc(root);
    const info = SCALE_INFO[scale];
    const positions = scaleFretboard(rootPc, scale, { fromFret: 0, toFret: 12 });
    fill(boardWrap, fretboardView({
      frets: 12, leftHanded,
      markers: positions.map((p) => ({ string: p.string, fret: p.fret, label: labels === 'notes' ? NOTE_NAMES[pcOf(p.midi)] : String(p.degree), root: p.isRoot })),
      label: `${root} ${info.label} across the first twelve frets`,
    }));
    const notes = SCALES[scale].map((i) => NOTE_NAMES[(rootPc + i) % 12]);
    const family = scale === 'major' ? chordsInKey(root, 'major') : scale === 'naturalMinor' ? chordsInKey(root, 'minor') : null;
    fill(infoEl, 
      el('h2', { class: 'card-title' }, `${root} ${info.label.toLowerCase()}`),
      el('p', {}, info.use),
      el('div', { class: 'spread' }, el('span', { class: 'text-dim' }, 'Notes'), el('span', { class: 'bold mono' }, notes.join('  '))),
      el('div', { class: 'spread' }, el('span', { class: 'text-dim' }, 'Formula'), el('span', { class: 'bold mono' }, info.formula)),
      family ? el('div', { class: 'stack stack--sm' },
        el('span', { class: 'text-dim' }, 'Chords built from this scale (the chords of the key)'),
        el('div', { class: 'cluster' }, family.map((c) => el('span', { class: 'row gap-1' }, el('span', { class: 'tag' }, c.numeral), chordChip(c.name))))) : null);
    if (drillCleanup) drillCleanup();
    fill(drillHost, );
    drillCleanup = mountScaleDrill(drillHost, { root, scale, bpm: 70 });
  }

  async function hear() {
    if (!(await wakeAudio())) return;
    synth.stopAll();
    const box = scaleBox(noteToPc(root), scale);
    const oneOctave = box.positions.filter((p) => p.midi <= box.positions[0].midi + 12);
    const run = [...oneOctave, ...oneOctave.slice(0, -1).reverse()];
    const at = audioNow() + 0.06;
    run.forEach((p, i) => synth.note(p.string, p.fret, at + i * 0.32, 0.5));
  }

  const rootSel = selectField('Root note', KEY_NAMES.map((k) => ({ value: k, label: k })), root, (v) => { root = v; draw(); });
  const scaleSel = selectField('Scale', Object.keys(SCALE_INFO).map((k) => ({ value: k, label: SCALE_INFO[k].label })), scale, (v) => { scale = v; draw(); });
  const labelCtl = segmented([{ value: 'notes', label: 'Note names' }, { value: 'degrees', label: 'Scale steps (1 = root)' }], labels, (v) => { labels = v; draw(); }, 'Dot labels');

  container.append(
    el('div', { class: 'card' },
      el('div', { class: 'tl-controls' }, rootSel.node, scaleSel.node),
      el('div', { class: 'field' }, el('span', { class: 'label' }, 'Dot labels'), labelCtl),
      boardWrap,
      el('p', { class: 'hint' }, 'Dots with a white ring are the root. Each dot has the colour of its string. Thinnest string on top, as in tab. On a phone, swipe sideways to see the whole neck.'),
      el('div', { class: 'cluster' }, el('button', { type: 'button', class: 'btn btn--secondary', onClick: hear }, 'Hear one octave'))),
    el('div', { class: 'card' }, infoEl),
    drillHost);
  draw();
  return () => bag.run();
}

// ---------------------------------------------------------------------------------------------
// Capo and transposing
// ---------------------------------------------------------------------------------------------

export function mountCapoTool(container) {
  ensureToolStyles();
  let text = 'B E F# G#m';
  let capo = 2;
  let shift = 2;

  const input = el('input', {
    class: 'input', type: 'text', value: text, id: 'capo-chords', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    placeholder: 'e.g. B E F# G#m', onInput: () => { text = input.value; draw(); },
  });
  const unknownEl = el('p', { class: 'hint text-warn hidden' }, '');
  const optionsHost = el('div', { class: 'stack stack--sm' });
  const soundingHost = el('div', { class: 'stack stack--sm' });
  const transposeHost = el('div', { class: 'stack stack--sm' });
  const chipRow = (names) => el('div', { class: 'cluster' }, names.map(chordChip));
  const examples = [['Barre-heavy song', 'B E F# G#m'], ['Flat key', 'Eb Ab Bb Cm'], ['Already easy', 'G D Em C'], ['F and Bb', 'F Bb C Dm']];

  function draw() {
    const { chords, unknown } = parseChordList(text);
    unknownEl.textContent = unknown.length ? `Not recognised as chord names: ${unknown.join(', ')}` : '';
    unknownEl.classList.toggle('hidden', unknown.length === 0);
    if (chords.length === 0) {
      const empty = () => el('p', { class: 'text-dim' }, 'Type some chord names above.');
      fill(optionsHost, empty());
      fill(soundingHost, empty());
      fill(transposeHost, empty());
      return;
    }
    const unique = [...new Set(chords)];
    const options = capoOptions(unique, 7);
    const best = options[0];
    const noCapo = options.find((o) => o.capo === 0);
    const summary = best.capo === 0
      ? callout('ok', 'No capo needed.', 'These chords are already the easiest shapes available.')
      : callout('ok', `Easiest: capo on fret ${best.capo}.`, `Play ${best.shapes.join(', ')} and it sounds exactly like ${unique.join(', ')}.${noCapo ? ` Without a capo: ${noCapo.verdict.toLowerCase()}.` : ''}`);
    fill(optionsHost, 
      summary,
      el('div', { class: 'scroll-x' }, el('table', { class: 'tl-capo-table' },
        el('thead', {}, el('tr', {}, el('th', {}, 'Capo'), el('th', {}, 'Play these shapes'), el('th', {}, 'How hard'))),
        el('tbody', {}, options.slice(0, 5).map((o, i) => el('tr', { class: i === 0 ? 'is-best' : '' },
          el('td', { class: 'bold nowrap' }, o.capo === 0 ? 'None' : `Fret ${o.capo}`),
          el('td', {}, chipRow(o.shapes)),
          el('td', { class: 'text-sm' }, o.verdict)))))));

    fill(soundingHost, 
      el('p', {}, capo === 0 ? 'With no capo, shapes sound as they are named:' : `Shapes ${unique.join(', ')} with a capo on fret ${capo} really sound as:`),
      chipRow(shapesToSounding(unique, capo)));

    const moved = transposeAll(chords, shift);
    fill(transposeHost, 
      el('p', {}, shift === 0 ? 'Unchanged:' : `${Math.abs(shift)} semitone${Math.abs(shift) === 1 ? '' : 's'} ${shift > 0 ? 'higher' : 'lower'}:`),
      chipRow(moved),
      el('p', { class: 'hint' }, 'Too high to sing? Go down 2 or 3. Too low? Go up. Then check the capo table above with the new chords to find easy shapes.'),
      el('button', {
        type: 'button', class: 'btn btn--secondary btn--sm',
        onClick: () => {
          text = moved.join(' ');
          input.value = text;
          shiftCtl.value = 0;
          shift = 0;
          draw();
        },
      }, 'Use these as the song chords'));
  }

  const capoCtl = stepper({ label: 'Capo on fret', value: capo, min: 0, max: 9, onChange: (v) => { capo = v; draw(); } });
  const shiftCtl = stepper({ label: 'Move by (semitones)', value: shift, min: -6, max: 6, format: (v) => (v > 0 ? `+${v}` : String(v)), onChange: (v) => { shift = v; draw(); } });

  container.append(
    el('div', { class: 'card' },
      el('div', { class: 'field' },
        el('label', { class: 'label', for: 'capo-chords' }, 'Chords of the song, as written'),
        input,
        el('p', { class: 'hint' }, 'Separate them with spaces. Minor chords end in m (Am), sevenths in 7 (D7).'),
        unknownEl),
      el('div', { class: 'cluster' }, examples.map(([label, value]) =>
        el('button', { type: 'button', class: 'chip', onClick: () => { text = value; input.value = value; draw(); } }, `${label}: ${value}`)))),
    el('div', { class: 'card' }, el('h2', { class: 'card-title' }, 'Where should the capo go?'), optionsHost),
    el('div', { class: 'card' }, el('h2', { class: 'card-title' }, 'What am I really playing?'), capoCtl.node, soundingHost),
    el('div', { class: 'card' }, el('h2', { class: 'card-title' }, 'Change the key (transpose)'), shiftCtl.node, transposeHost),
    el('div', { class: 'callout callout--tip' },
      el('strong', {}, 'How a capo works. '),
      'A capo is a movable nut. Every fret it moves up raises everything by one semitone, so easy open shapes can stand in for hard chords. Clip it just behind the fret wire, then re-check your tuning.'));
  draw();
  return () => {};
}

// ---------------------------------------------------------------------------------------------
// Backing-track jammer
// ---------------------------------------------------------------------------------------------

const FEELS = [
  { id: 'D-DU-UDU', label: 'Classic strum (D DU UDU)' },
  { id: 'DDDD', label: 'Four steady downs' },
  { id: 'D-D-DUDU', label: 'Ballad' },
  { id: 'D-DUDUDU', label: 'Pop-rock drive' },
  { id: 'D---D---', label: 'Sparse: two strums a bar' },
];

/**
 * The backing band. On its own page it is called with the route parameters (ignored). A lesson embeds it
 * with options: { key, progression, bpm, lockKey } preset the band; `onPlayed(seconds)` reports jamming time.
 */
export function mountBackingTrack(container, options = {}) {
  ensureToolStyles();
  const opts = options && !Array.isArray(options) ? options : {};
  const bag = createBag();
  bag.add(() => synth.stopAll());
  let key = KEY_NAMES.includes(opts.key) ? opts.key : 'G';
  let progId = PROGRESSIONS.some((p) => p.id === opts.progression) ? opts.progression : 'pop';
  let bpm = Number.isFinite(opts.bpm) ? Math.max(50, Math.min(160, Math.round(opts.bpm))) : 84;
  let feel = FEELS[0].id;
  let click = true;
  let chords = [];
  let startedAt = 0;
  const leftHanded = Boolean(settings().leftHanded);

  const nowEl = el('div', { class: 'chord-name chord-name--xl' }, '');
  const nextEl = el('div', { class: 'tl-now-next' }, '');
  const keyNameEl = el('div', { class: 'tag', dataset: { role: 'key-name' } }, '');
  const barsHost = el('div', { class: 'tl-bars', role: 'img' });
  const shapesHost = el('div', { class: 'tl-chord-row' });
  const scaleHost = el('div', { class: 'stack stack--sm' });
  let barEls = [];

  const prog = () => PROGRESSIONS.find((p) => p.id === progId);

  function rebuild() {
    const wasRunning = transport.running;
    if (wasRunning) transport.stop();
    chords = buildProgression(key, progId);
    barEls = chords.map((c, i) => el('div', { class: 'tl-bar' }, el('span', { class: 'tl-bar-num' }, String(i + 1)), c));
    fill(barsHost, ...barEls);
    barsHost.setAttribute('aria-label', `Bars: ${chords.join(', ')}`);
    nowEl.textContent = chords[0] || '';
    nextEl.textContent = chords.length > 1 ? `Next: ${chords[1]}` : '';
    const unique = [...new Set(chords)];
    fill(shapesHost, ...unique.map((c) => (getChord(c)
      ? el('a', { class: 'tl-chord-tile', href: `#/chords/${encodeURIComponent(c)}`, 'aria-label': `${c}: open in the chord library` }, chordDiagram(c, { size: 'sm', leftHanded }))
      : el('div', { class: 'tl-chord-tile' }, el('span', { class: 'chord-name' }, c), el('span', { class: 'text-xs text-dim' }, 'no shape yet')))));
    const mode = prog().mode;
    const tonic = keyNoteNames(key, mode)[0] || key;
    keyNameEl.textContent = progId === 'blues' ? `Playing a blues in ${tonic}` : `Playing in ${keyLabel(key, mode)}`;
    const jam = jamScale(key, mode, progId);
    const box = scaleBox(jam.rootPc, jam.scale);
    const from = Math.max(0, box.fromFret - 1);
    const scaleName = SCALE_INFO[jam.scale].label.toLowerCase();
    const blue = ['Gb', 'G', 'Ab', 'A', 'Bb', 'B', 'C', 'Db', 'D', 'Eb', 'E', 'F'][jam.rootPc];
    const fourth = keyNoteNames(key, 'major')[3] || '';
    const advice = progId === 'blues'
      ? `Solo with the ${tonic} blues scale, frets ${box.fromFret}–${box.toFret}: the ${tonic} minor pentatonic box plus one "blue note" (${blue}). It fits all twelve bars. Pass through the blue note without resting on it, and land on a ringed ${tonic} to sound finished.`
      : `Solo with the ${tonic} ${scaleName}, frets ${box.fromFret}–${box.toFret}. Any of these notes fits; land on a ringed one (${tonic}) to sound finished.`;
    let hint = 'Start with long notes, leave gaps, and repeat short ideas. Two good notes beat twenty rushed ones.';
    if (progId === 'blues') {
      const alt = scaleBox(jam.rootPc, 'majorPentatonic');
      hint = `For a sweeter, country-blues colour try the ${tonic} major pentatonic (frets ${alt.fromFret}–${alt.toFret}), but keep it to the ${tonic}7 bars: over ${fourth}7 its major third rubs against that chord's seventh.`;
    } else if (mode === 'major') {
      hint += ` The box you learned in Level 7 is the minor pentatonic; over a major key it sounds wrong on the same root. Use the box shown here${opts.key ? '' : ', or pick a progression from the "Minor keys" group to use the minor box'}.`;
    }
    fill(scaleHost, 
      el('p', {}, advice),
      el('div', { class: 'tl-fret tl-fret--fit' }, fretboardView({
        frets: Math.max(5, box.toFret - from + (from === 0 ? 0 : 1)), fromFret: from, leftHanded,
        markers: box.positions.map((p) => ({ string: p.string, fret: p.fret, label: NOTE_NAMES[pcOf(p.midi)], root: p.isRoot })),
        label: `${tonic} ${SCALE_INFO[jam.scale].label} box`,
      })),
      el('p', { class: 'hint' }, hint));
    if (wasRunning) start();
  }

  const transport = createTransport({
    bpm,
    onStep(step, time) {
      const slots = strumSlots(feel, 4);
      const count = slots.length;
      const barIndex = Math.floor(step / count) % chords.length;
      const slot = step % count;
      const s = slots[slot];
      const chord = chords[barIndex];
      if (click && s.isBeat) synth.click(time, slot === 0);
      if (s.char === 'D' || s.char === 'U') strumAny(chord, s.char, time, { gain: s.isBeat ? 0.42 : 0.34 });
      if (slot === 0) {
        transport.visual(time, () => {
          barEls.forEach((b, i) => b.classList.toggle('is-active', i === barIndex));
          nowEl.textContent = chord;
          nextEl.textContent = `Next: ${chords[(barIndex + 1) % chords.length]}`;
        });
      }
    },
    onStop() {
      barEls.forEach((b) => b.classList.remove('is-active'));
      playBtn.textContent = 'Start the band';
      playBtn.setAttribute('aria-pressed', 'false');
      synth.stopAll();
      if (startedAt) {
        const secs = Math.round((performance.now() - startedAt) / 1000);
        if (secs >= 20) store.logPractice(secs);
        startedAt = 0;
        if (typeof opts.onPlayed === 'function') opts.onPlayed(secs);
      }
    },
  });
  bag.add(() => transport.stop());

  async function start() {
    transport.setBpm(bpm);
    transport.setStepsPerBeat(feel.length / 4);
    synth.preload([...new Set(chords)].filter((c) => getChord(c)));
    if (await transport.start(0.15)) {
      startedAt = performance.now();
      playBtn.textContent = 'Stop';
      playBtn.setAttribute('aria-pressed', 'true');
    }
  }
  const playBtn = el('button', {
    type: 'button', class: 'btn btn--primary btn--lg', 'aria-pressed': 'false',
    onClick: () => (transport.running ? transport.stop() : start()),
  }, 'Start the band');

  const keySel = selectField('Key', KEY_NAMES.map((k) => ({ value: k, label: k })), key, (v) => { key = v; rebuild(); });
  const progSel = selectField('Progression', [
    { group: 'Major keys', options: PROGRESSIONS.filter((p) => p.mode === 'major').map((p) => ({ value: p.id, label: `${p.name}: ${p.hint}` })) },
    { group: 'Minor keys', options: PROGRESSIONS.filter((p) => p.mode === 'minor').map((p) => ({ value: p.id, label: `${p.name}: ${p.hint}` })) },
  ], progId, (v) => { progId = v; rebuild(); });
  const feelSel = selectField('Strumming feel', FEELS.map((f) => ({ value: f.id, label: f.label })), feel, (v) => {
    feel = v;
    if (transport.running) {
      transport.stop();
      start();
    }
  });
  const tempoCtl = stepper({ label: 'Tempo', value: bpm, min: 50, max: 160, step: 1, bigStep: 4, unit: 'bpm', onChange: (v) => { bpm = v; transport.setBpm(v); } });
  const clickSwitch = el('label', { class: 'switch' },
    el('input', { type: 'checkbox', checked: true, onChange: (e) => { click = e.target.checked; } }),
    el('span', { class: 'switch-track' }), el('span', {}, 'Click on the beat'));

  container.append(
    el('div', { class: 'card' },
      el('div', { class: 'tl-center' }, keyNameEl),
      el('div', { class: 'tl-now' }, el('div', { class: 'tl-center' }, el('span', { class: 'tag' }, 'Now'), nowEl), nextEl),
      barsHost,
      el('div', { class: 'cluster cluster--center' }, playBtn, clickSwitch)),
    el('div', { class: 'card' },
      el('div', { class: 'tl-controls' }, keySel.node, progSel.node, feelSel.node),
      tempoCtl.node),
    el('div', { class: 'card' }, el('h2', { class: 'card-title' }, 'Play along: the chords'), shapesHost,
      el('p', { class: 'hint' }, 'Strum along with the band, one chord per bar, or let the band hold the chords while you play single notes on top.')),
    el('div', { class: 'card' }, el('h2', { class: 'card-title' }, 'Play along: lead notes'), scaleHost));
  rebuild();
  return () => bag.run();
}
