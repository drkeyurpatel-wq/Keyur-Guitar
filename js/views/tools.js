// views/tools.js — the Tools hub (#/tools) and the individual tool pages (#/tools/<id>).
import { el, svg } from '../core/dom.js';
import { ensureToolStyles, fill, pageHeader } from '../tools/shared.js';
import { mountMetronome } from '../tools/metronome.js';
import { mountChangesTrainer, mountStrumTrainer } from '../tools/trainers.js';
import { mountEarTrainer, mountFretboardGame } from '../tools/ear.js';
import { mountBackingTrack, mountCapoTool, mountScaleExplorer } from '../tools/explore.js';

const icon = (d) => svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, svg('path', { d }));

export const TOOLS = [
  { id: 'metronome', title: 'Metronome', mic: false, blurb: 'A steady click with tap tempo, accents and subdivisions.', subtitle: 'Keep time. Start slow, stay even.', icon: 'M9 3h6l4 18H5zM12 14l5-8M8 17h8', mount: mountMetronome },
  { id: 'changes', title: 'One-minute changes', mic: true, blurb: 'How many clean chord changes can you make in a minute? Saves your bests.', subtitle: 'The fastest way to smooth chord changes.', icon: 'M4 8h13l-3-3M20 16H7l3 3', mount: mountChangesTrainer },
  { id: 'strum', title: 'Strumming trainer', mic: true, blurb: 'Pick a pattern and a tempo; the microphone judges your timing.', subtitle: 'Strum with the click and see exactly where you drift.', icon: 'M8 4v14M4.5 14.5 8 18l3.5-3.5M16 20V6M12.5 9.5 16 6l3.5 3.5', mount: mountStrumTrainer },
  { id: 'ear', title: 'Ear training', mic: false, blurb: 'Higher or lower, major or minor, name the chord, intervals.', subtitle: 'Teach your ears what your fingers are doing.', icon: 'M7 10a5 5 0 0 1 10 0c0 3-2.5 3.5-2.5 6a2.5 2.5 0 0 1-5 0M10 10a2 2 0 0 1 4 0', mount: mountEarTrainer },
  { id: 'scales', title: 'Scale explorer', mic: true, blurb: 'See any scale on the neck, hear it, then play it with the microphone.', subtitle: 'The notes behind melodies and solos.', icon: 'M4 18h3v-3h3v-3h3V9h3V6h4', mount: mountScaleExplorer },
  { id: 'fretboard', title: 'Note finder', mic: true, blurb: 'A 60-second game to learn where the notes are on the fretboard.', subtitle: 'Learn the neck one note at a time.', icon: 'M3 7h18v10H3zM8 7v10M13 7v10M18 7v10M10.5 12h.01', mount: mountFretboardGame },
  { id: 'capo', title: 'Capo & transpose', mic: false, blurb: 'Find the capo position that turns hard chords into easy shapes.', subtitle: 'Make any song fit your fingers and your voice.', icon: 'M8 3v18M16 3v18M5 9h14v4H5z', mount: mountCapoTool },
  { id: 'backing', title: 'Backing band', mic: false, blurb: 'Choose a key and a progression; the app strums while you jam.', subtitle: 'A patient band that never gets tired.', icon: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z', mount: mountBackingTrack },
];

const MORE = [
  { href: '#/tuner', title: 'Tuner', blurb: 'Tune all six strings with the needle.', icon: 'M12 21v-7M8 3v7a4 4 0 0 0 8 0V3' },
  { href: '#/chords', title: 'Chord library', blurb: 'Every chord shape, with Check my chord.', icon: 'M5 4h14v16H5zM5 9.3h14M5 14.6h14M9.7 4v16M14.3 4v16' },
  { href: '#/mysongs', title: 'My Songs', blurb: 'Write your own chord charts and play them.', icon: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3' },
  { href: '#/reference', title: 'Handbook', blurb: 'Look up anything: strings, theory, care.', icon: 'M6 3.5h10.5a2 2 0 0 1 2 2V20.5H7.5a1.5 1.5 0 0 1 0-3H18.5M9.5 8h5.5M9.5 11.5h5.5' },
];

function card(href, title, blurb, iconPath, mic) {
  return el('a', { class: 'card card--interactive tl-tool-card', href },
    el('div', { class: 'row gap-3' },
      el('span', { class: 'tl-tool-icon' }, icon(iconPath)),
      el('div', { class: 'stack stack--sm grow' },
        el('span', { class: 'card-title' }, title),
        mic ? el('span', { class: 'tag' }, 'Uses the microphone') : null)),
    el('p', { class: 'text-dim text-sm' }, blurb));
}

export default {
  id: 'tools',
  title: 'Tools',
  mount(container, params = []) {
    ensureToolStyles();
    const tool = TOOLS.find((t) => t.id === params[0]);
    if (tool) {
      const host = el('div', { class: 'stack' });
      fill(container, 
        ...pageHeader({ back: { href: '#/tools', label: 'All tools' }, title: tool.title, subtitle: tool.subtitle }),
        host);
      return tool.mount(host, params.slice(1));
    }
    fill(container, 
      ...pageHeader({ title: 'Tools', subtitle: 'Everything for practising between lessons.' }),
      params[0] ? el('div', { class: 'callout callout--warn' }, el('strong', {}, 'No such tool. '), 'Pick one from the list below.') : null,
      el('section', { class: 'section' },
        el('h2', { class: 'section-title' }, 'Essentials'),
        el('div', { class: 'grid grid--auto' }, MORE.map((m) => card(m.href, m.title, m.blurb, m.icon, false)))),
      el('section', { class: 'section' },
        el('h2', { class: 'section-title' }, 'Practice tools'),
        el('div', { class: 'grid grid--auto' }, TOOLS.map((t) => card(`#/tools/${t.id}`, t.title, t.blurb, t.icon, t.mic)))));
    return undefined;
  },
};
