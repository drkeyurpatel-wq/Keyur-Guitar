// views/chords.js — the chord library (#/chords) and one chord's page (#/chords/<name>).
import { el } from '../core/dom.js';
import store from '../core/store.js';
import { CHORDS, chordsInKey, getChord, libraryKey, normalizeChordName, parseChordName } from '../core/music.js';
import { chordDiagram } from '../ui/diagrams.js';
import { mountChordCheck } from '../tools/drills.js';
import { CHORD_FILTERS, KEY_NAMES, describeChord, filterChords, stringLabel } from '../tools/theory.js';
import { chordLabelLong, ensureToolStyles, pageHeader, fill,
} from '../tools/shared.js';

// Remembered while the app is open, so coming back from a chord page keeps the list where it was.
const view = { filter: 'all', query: '' };

function difficultyPips(level) {
  const words = ['', 'very easy', 'easy', 'moderate', 'hard', 'very hard'];
  return el('span', { class: 'difficulty', role: 'img', 'aria-label': `Difficulty ${level} of 5: ${words[level] || ''}` },
    [1, 2, 3, 4, 5].map((i) => el('span', { class: i <= level ? 'difficulty-pip is-on' : 'difficulty-pip' })));
}

function chordHref(key) {
  return `#/chords/${encodeURIComponent(key)}`;
}

function mountList(container) {
  const leftHanded = Boolean(store.get().settings.leftHanded);
  const grid = el('div', { class: 'tl-chord-grid' });
  const countEl = el('p', { class: 'text-dim text-sm', role: 'status', 'aria-live': 'polite' }, '');
  const chips = CHORD_FILTERS.map((f) =>
    el('button', {
      type: 'button', class: 'chip', 'aria-pressed': String(f.id === view.filter),
      onClick: () => {
        view.filter = f.id;
        chips.forEach((c, i) => c.setAttribute('aria-pressed', String(CHORD_FILTERS[i].id === f.id)));
        draw();
      },
    }, f.label));
  const search = el('input', {
    class: 'input', type: 'search', value: view.query, placeholder: 'Search: Am, F#, sus, barre…', 'aria-label': 'Search chords',
    autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    onInput: () => {
      view.query = search.value;
      draw();
    },
  });

  function draw() {
    const keys = filterChords(view.filter, view.query);
    // A chord name the library does not list still gets a shape (built from a movable barre shape).
    const typed = view.filter === 'all' && view.query.trim() ? normalizeChordName(view.query.trim()) : null;
    if (typed && !libraryKey(typed.name)) keys.unshift(typed.name);
    countEl.textContent = `${keys.length} chord${keys.length === 1 ? '' : 's'}`;
    if (!keys.length) {
      fill(grid, el('div', { class: 'card empty-state', style: { gridColumn: '1 / -1' } },
        el('h2', { class: 'empty-state-title' }, 'No chord matches that'),
        el('p', { class: 'text-dim' }, 'Try a shorter search such as "A" or "m7", or choose "All".')));
      return;
    }
    fill(grid, ...keys.map((key) => {
      const shape = getChord(key);
      const [, variant] = key.split('_');
      return el('a', { class: 'card card--interactive card--tight tl-chord-card', href: chordHref(key), 'aria-label': `${chordLabelLong(key)}, difficulty ${shape.difficulty} of 5` },
        chordDiagram(key, { size: 'sm', leftHanded }),
        variant ? el('span', { class: 'tag' }, variant === 'barre' ? 'full barre' : variant === 'rock' ? 'four fingers' : variant) : null,
        shape.generated ? el('span', { class: 'tag' }, shape.simplified ? `shown as ${shape.simplified}` : 'movable shape') : null,
        difficultyPips(shape.difficulty));
    }));
  }

  fill(container, 
    ...pageHeader({ back: { href: '#/tools', label: 'Tools' }, title: 'Chord library', subtitle: 'Every chord used in the course. Tap one to see the fingering, hear it and check it with the microphone. Type any other chord name (F#7, Bbmaj7, C/E…) and the app builds a shape for it.' }),
    el('div', { class: 'search' }, search),
    el('div', { class: 'cluster', role: 'group', 'aria-label': 'Filter chords' }, chips),
    countEl,
    grid,
    el('div', { class: 'callout callout--tip' },
      el('strong', {}, 'Reading a chord box. '),
      'Vertical lines are the strings (thickest on the left), horizontal lines are frets. Dots show where fingers go; the number is the finger (1 = index). ○ above a string means play it open, ✕ means do not play it.'));
  draw();
}

function mountDetail(container, key) {
  const shape = getChord(key);
  const realKey = shape ? libraryKey(key) || (shape.generated ? shape.name : null) : null;
  if (!shape || !realKey) {
    fill(container, 
      ...pageHeader({ back: { href: '#/chords', label: 'Chord library' }, title: 'Chord not found' }),
      el('div', { class: 'card empty-state' },
        el('h2', { class: 'empty-state-title' }, `"${key}" is not in the chord library`),
        el('p', { class: 'text-dim' }, 'Check the spelling, or browse the library.'),
        el('a', { class: 'btn btn--primary', href: '#/chords' }, 'Browse all chords')));
    return undefined;
  }
  const info = describeChord(realKey);
  const checkHost = el('div', {});
  const base = info.title;
  const parsed = parseChordName(base);
  const sameRoot = Object.keys(CHORDS).filter((k) => k !== realKey && !info.variants.includes(k) && parseChordName(k)?.root === parsed.root).slice(0, 12);
  const keys = [];
  if (shape.quality === 'maj' || shape.quality === 'min') {
    for (const k of KEY_NAMES) {
      const hit = chordsInKey(k, 'major').find((c) => c.name === base);
      if (hit) keys.push(`${k} major (${hit.numeral})`);
    }
  }
  const link = (k) => el('a', { class: 'chip', href: chordHref(k) }, k === 'F' && realKey !== 'F' ? 'F (small version)' : chordLabelLong(k));
  const otherWays = info.variants.filter((k) => k !== info.easier);
  const playWord = { muted: 'Do not play', open: 'Open', fretted: 'Fretted' };

  fill(container, 
    ...pageHeader({
      back: { href: '#/chords', label: 'Chord library' }, title: chordLabelLong(realKey), subtitle: `${info.qualityName}. ${info.feel}`,
      extra: el('div', { class: 'cluster' }, el('span', { class: 'badge badge--primary' }, shape.category === 'barre' ? 'Barre chord' : shape.category === 'power' ? 'Power chord' : shape.category === 'easy' ? 'Easy version' : 'Open chord'), difficultyPips(shape.difficulty)),
    }),
    shape.generated ? el('div', { class: 'callout callout--tip', dataset: { role: 'generated-chord' } },
      el('strong', {}, shape.simplified ? `Shown as ${shape.simplified}. ` : 'A shape built for you. '),
      shape.simplified
        ? `${base} has no comfortable shape here, so this is the closest chord that is easy to hold. It can stand in for ${base} in almost any song.`
        : 'This chord is not one of the course\'s own shapes. The app has built it from a shape that moves along the neck (Level 5 explains how), or by giving a chord you know a different bass note.') : null,
    el('div', { class: 'split' },
      el('section', { class: 'card' }, checkHost),
      el('div', { class: 'stack' },
        el('section', { class: 'card' },
          el('h2', { class: 'card-title' }, 'Where the fingers go'),
          info.fingering.length ? el('ul', { class: 'prose' }, info.fingering.map((f) => el('li', {}, f))) : el('p', {}, 'No fingers needed: every string is open or left out.'),
          el('div', { class: 'scroll-x' }, el('table', { class: 'tl-string-table' },
            el('thead', {}, el('tr', {}, el('th', {}, 'String'), el('th', {}, 'Play'), el('th', {}, 'Note'), el('th', {}, 'Part of chord'))),
            el('tbody', {}, info.strings.map((s) => el('tr', {},
              el('td', {}, el('span', { class: 'row gap-2' }, el('span', { class: `string-swatch string-${s.string}` }, String(s.string)), stringLabel(s.string).replace(' string', ''))),
              el('td', {}, s.state === 'fretted' ? `Fret ${s.fret}, finger ${s.finger || '–'}` : playWord[s.state]),
              el('td', { class: 'bold' }, s.note || '–'),
              el('td', { class: 'text-dim' }, s.role || '–'))))))),
        el('section', { class: 'card' },
          el('h2', { class: 'card-title' }, 'Getting it clean'),
          el('ul', { class: 'tip-list' }, info.tips.map((t) => el('li', {}, t)))))),
    info.easier || info.variants.length || sameRoot.length || keys.length ? el('section', { class: 'card' },
      el('h2', { class: 'card-title' }, 'Related'),
      info.easier ? el('div', { class: 'stack stack--sm' }, el('span', { class: 'text-dim text-sm' }, 'Too hard for now? Start with'), el('div', { class: 'cluster' }, link(info.easier))) : null,
      otherWays.length ? el('div', { class: 'stack stack--sm' }, el('span', { class: 'text-dim text-sm' }, 'Other ways to play it'), el('div', { class: 'cluster' }, otherWays.map(link))) : null,
      sameRoot.length ? el('div', { class: 'stack stack--sm' }, el('span', { class: 'text-dim text-sm' }, `More chords on ${parsed.root}`), el('div', { class: 'cluster' }, sameRoot.map(link))) : null,
      keys.length ? el('p', { class: 'text-dim text-sm' }, `You will meet ${base} in the keys of ${keys.join(', ')}.`) : null) : null);
  return mountChordCheck(checkHost, { chord: realKey });
}

export default {
  id: 'chords',
  title: 'Chord Library',
  mount(container, params = []) {
    ensureToolStyles();
    if (params.length) return mountDetail(container, params.join('/'));
    mountList(container);
    return undefined;
  },
};
