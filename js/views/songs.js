// views/songs.js — the song library: search, filters, stars, plus the learner's own charts from My Songs.

import { el, clear } from '../core/dom.js';
import store from '../core/store.js';
import { SONGS, customSongs } from '../data/songs.js';
import { allLessons } from '../data/curriculum.js';
import { courseProgress } from '../core/plan.js';
import { expandChart } from '../core/chart.js';
import { chordLabel } from '../ui/diagrams.js';
import { ensureShellStyles, ui, icon, starRow, difficultyPips, percent, STYLE_LABELS, ARRANGEMENT_LABELS, DIFFICULTY_LABELS } from './shell-common.js';

const STYLE_FILTERS = [
  { id: 'all', label: 'All styles', match: () => true },
  { id: 'indian', label: 'Indian & Bollywood', match: (s) => s.style === 'indian' || s.style === 'bollywood-style' },
  { id: 'poprock', label: 'Pop & rock', match: (s) => s.style === 'pop' || s.style === 'rock' || s.style === 'blues' },
  { id: 'traditional', label: 'Traditional', match: (s) => s.style === 'traditional' },
  { id: 'fingerstyle', label: 'Fingerstyle', match: (s) => s.style === 'fingerstyle' || s.arrangement === 'fingerstyle' },
];

const KIND_FILTERS = [
  { id: 'all', label: 'Melody & chords', match: () => true },
  { id: 'melody', label: 'Melody', match: (s) => s.arrangement === 'melody' },
  { id: 'chords', label: 'Chords', match: (s) => s.arrangement === 'chords' },
  { id: 'sing', label: 'With words to sing', match: (s) => hasWords(s) },
];

/** Does the song come with words (shown bar by bar while it plays)? */
function hasWords(song) {
  return Array.isArray(song.sections) && song.sections.some((x) => Array.isArray(x.lyrics) && x.lyrics.some(Boolean));
}

const LEVEL_FILTERS = [
  { id: 'ready', label: 'Ready for me' },
  { id: 'all', label: 'Everything' },
];

const chordCache = new Map();
function chordsOf(song) {
  if (!chordCache.has(song.id)) {
    let chords = [];
    try {
      chords = (expandChart(song).chordsUsed || []).map(chordLabel);
    } catch {
      chords = [];
    }
    chordCache.set(song.id, [...new Set(chords)]);
  }
  return chordCache.get(song.id);
}

function songCard(song, record, { beyond = false } = {}) {
  const chords = song.custom ? [] : chordsOf(song);
  const styleLabel = song.custom ? STYLE_LABELS.custom : STYLE_LABELS[song.style] || song.style || '';
  return el('a', { class: 'card card--interactive', href: `#/song/${encodeURIComponent(song.id)}`, dataset: { song: song.id } },
    el('div', { class: 'spread' },
      el('span', { class: 'tag' }, styleLabel),
      starRow(record?.stars ?? 0)),
    el('h3', { class: 'card-title' }, song.title || 'Untitled'),
    el('div', { class: 'sh-song-meta' },
      song.difficulty ? difficultyPips(song.difficulty) : null,
      song.difficulty ? el('span', {}, DIFFICULTY_LABELS[Math.max(1, Math.min(5, song.difficulty))]) : null,
      song.arrangement ? el('span', {}, `· ${ARRANGEMENT_LABELS[song.arrangement] || song.arrangement}`) : null,
      el('span', {}, `· ${song.bpm || 80} bpm`),
      song.capo ? el('span', {}, `· capo ${song.capo}`) : null,
      hasWords(song) ? el('span', { class: 'badge badge--ok' }, 'Words to sing') : null),
    chords.length ? el('div', { class: 'sh-song-chords', 'aria-label': `Chords: ${chords.join(', ')}` }, chords.slice(0, 8).map((c) => el('span', { class: 'sh-chordtag' }, c)), chords.length > 8 ? el('span', { class: 'sh-chordtag' }, `+${chords.length - 8}`) : null) : null,
    el('div', { class: 'card-footer' },
      record?.plays
        ? el('span', { class: 'text-sm text-dim' }, `Best ${percent(record.bestAccuracy)} · played ${record.plays}×`)
        : el('span', { class: 'text-sm text-dim' }, song.custom ? 'Your own chart' : song.artist === 'Original' ? 'Original piece' : 'Traditional'),
      beyond ? el('span', { class: 'badge badge--warn' }, `Best after Level ${song.level}`) : !song.custom && Number.isFinite(song.level) ? el('span', { class: 'badge' }, `Level ${song.level}+`) : null));
}

export default {
  id: 'songs',
  title: 'Songs',

  mount(container) {
    ensureShellStyles();
    const state = store.get();
    const progress = courseProgress(state, allLessons());
    const filters = { style: 'all', kind: 'all', level: 'ready', difficulty: 0, query: '', ...(ui.get('songFilters') || {}) };
    const PAGE = 12;
    let shown = PAGE;
    // "Ready for me" hides songs that need chords or techniques from later levels.
    const reachable = (song) => progress.courseComplete || (Number(song.level) || 0) <= progress.level;

    const results = el('div', { class: 'grid grid--auto' });
    const more = el('div', { class: 'cluster cluster--center' });
    const count = el('p', { class: 'text-sm text-dim', role: 'status' });

    const chipRow = (label, options, key) => {
      const row = el('div', { class: 'cluster', role: 'group', 'aria-label': label });
      const chips = options.map((opt) => el('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(filters[key] === opt.id),
        onClick: () => {
          filters[key] = opt.id;
          shown = PAGE;
          chips.forEach((c, i) => c.setAttribute('aria-pressed', String(options[i].id === opt.id)));
          apply();
        },
      }, opt.label));
      row.append(...chips);
      return el('div', { class: 'sh-filter' }, el('span', { class: 'sh-filter-label' }, label), row);
    };

    const search = el('input', {
      class: 'input', type: 'search', id: 'song-search', placeholder: 'Search by title, style or chord', value: filters.query, autocomplete: 'off',
      onInput: () => {
        filters.query = search.value;
        shown = PAGE;
        apply();
      },
    });

    const difficultyOptions = [{ id: 0, label: 'Any' }, { id: 1, label: 'Very easy' }, { id: 2, label: 'Easy' }, { id: 3, label: 'Medium' }, { id: 4, label: 'Hard' }, { id: 5, label: 'Very hard' }];

    function apply() {
      ui.set('songFilters', filters);
      const style = STYLE_FILTERS.find((f) => f.id === filters.style) || STYLE_FILTERS[0];
      const kind = KIND_FILTERS.find((f) => f.id === filters.kind) || KIND_FILTERS[0];
      const q = filters.query.trim().toLowerCase();
      const list = SONGS.filter((song) => {
        if (!style.match(song) || !kind.match(song)) return false;
        if (filters.difficulty && song.difficulty !== filters.difficulty) return false;
        if (filters.level === 'ready' && !reachable(song)) return false;
        if (!q) return true;
        const haystack = [song.title, STYLE_LABELS[song.style], song.artist, ARRANGEMENT_LABELS[song.arrangement], ...chordsOf(song)].join(' ').toLowerCase();
        return q.split(/\s+/).every((word) => haystack.includes(word) || chordsOf(song).some((c) => c.toLowerCase() === word));
      }).sort((a, b) => (a.level - b.level) || (a.difficulty - b.difficulty));
      clear(results);
      if (!list.length) {
        results.className = '';
        results.append(el('div', { class: 'card empty-state' },
          el('h3', { class: 'empty-state-title' }, 'No songs match'),
          el('p', { class: 'text-dim' }, 'Try a different style, or clear the filters.'),
          el('button', { type: 'button', class: 'btn btn--secondary', onClick: reset }, 'Clear filters')));
      } else {
        results.className = 'grid grid--auto';
        results.append(...list.slice(0, shown).map((song) => songCard(song, state.songs[song.id], { beyond: !reachable(song) })));
      }
      clear(more);
      if (list.length > shown) {
        more.append(el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => {
          shown += PAGE * 2;
          apply();
        } }, `Show more songs (${list.length - shown} left)`));
      }
      count.textContent = filters.level === 'ready' && list.length < SONGS.length && !q && style.id === 'all' && kind.id === 'all' && !filters.difficulty
        ? `${list.length} songs at your level so far, ${SONGS.length} in all`
        : `${list.length} of ${SONGS.length} songs`;
    }

    function reset() {
      Object.assign(filters, { style: 'all', kind: 'all', level: 'all', difficulty: 0, query: '' });
      shown = PAGE;
      ui.set('songFilters', filters);
      clear(container);
      build();
    }

    const build = () => {
      search.value = filters.query;
      const starsTotal = SONGS.reduce((n, s) => n + (state.songs[s.id]?.stars ?? 0), 0);
      const mine = customSongs();
      container.append(
        el('header', { class: 'page-header' },
          el('h1', { class: 'page-title' }, 'Songs'),
          el('p', { class: 'page-subtitle' }, `Play along and earn stars. ${starsTotal} of ${SONGS.length * 3} stars collected.`)),
        el('section', { class: 'card stack' },
          el('div', { class: 'field' }, el('label', { class: 'label', for: 'song-search' }, 'Find a song'), search),
          chipRow('Style', STYLE_FILTERS, 'style'),
          chipRow('Show', LEVEL_FILTERS, 'level'),
          el('details', { class: 'sh-filters', open: filters.kind !== 'all' || filters.difficulty !== 0 },
            el('summary', { class: 'btn btn--ghost' }, 'More filters'),
            el('div', { class: 'stack mt-3' },
              chipRow('What you play', KIND_FILTERS, 'kind'),
              chipRow('Difficulty', difficultyOptions, 'difficulty')))),
        el('section', { class: 'section' },
          el('div', { class: 'spread' }, el('h2', { class: 'section-title' }, 'Library'), count),
          results,
          more),
        el('section', { class: 'section' },
          el('div', { class: 'spread' },
            el('h2', { class: 'section-title' }, 'My Songs'),
            el('a', { class: 'btn btn--secondary', href: '#/mysongs' }, icon('mysongs'), mine.length ? 'Edit my songs' : 'Create a song')),
          mine.length
            ? el('div', { class: 'grid grid--auto' }, mine.map((song) => songCard(song, state.songs[song.id])))
            : el('div', { class: 'card card--flat' }, el('p', { class: 'text-dim' }, 'Know the chords to a song you love? Type them into My Songs and play it here with the same play-along screen.'))),
        el('p', { class: 'text-sm text-faint' }, 'Every piece here is a traditional tune or an original written for this course in a familiar style, so you learn the moves that the songs you love are built from.'),
      );
      apply();
    };
    build();
    return null;
  },
};
