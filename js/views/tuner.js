// views/tuner.js — the Tuner page.
import { el } from '../core/dom.js';
import store from '../core/store.js';
import { mountTuner } from '../tools/tuner.js';
import { pageHeader } from '../tools/shared.js';

export default {
  id: 'tuner',
  title: 'Tuner',
  mount(container) {
    const a4 = Number(store.get().settings.a4) || 440;
    const host = el('div', { class: 'stack' });
    container.append(
      ...pageHeader({ title: 'Tuner', subtitle: 'Tune before every session. An out-of-tune guitar makes even perfect fingers sound wrong.' }),
      host,
      el('section', { class: 'card' },
        el('h2', { class: 'card-title' }, 'How to tune'),
        el('ol', { class: 'prose' },
          el('li', {}, 'Sit somewhere quiet, with the phone or laptop close to the sound hole. Tap "Start tuner".'),
          el('li', {}, 'Pluck the thickest string (string 6, low E) on its own and let it ring. Follow that string up to the headstock to find its tuning peg.'),
          el('li', {}, 'Needle left of centre: the string is too low, so tighten it (the pitch rises). Needle right: too high, loosen it.'),
          el('li', {}, 'Turn the peg slowly while the string rings, in small moves. Stop when the needle sits in the green and the string button shows a tick.'),
          el('li', {}, 'Repeat for strings 5, 4, 3, 2, 1 (A, D, G, B, e), then go round once more: tightening one string slightly loosens the others.')),
        el('div', { class: 'callout callout--warn' },
          el('strong', {}, 'Protect your strings. '),
          'If a string reads more than a couple of notes too low, check that you are turning the right peg before tightening further. A string tuned far above its note can snap. Always finish by tuning up to the note, not down to it: it stays in tune longer.'),
        el('p', { class: 'hint' }, `Reference pitch: A = ${a4} Hz. Change it in `, el('a', { class: 'tap-link', href: '#/settings' }, 'Settings'), ' only if you need to match a recording or another instrument. No microphone? Use "Hear the string" and match it by ear.')),
    );
    return mountTuner(host);
  },
};
