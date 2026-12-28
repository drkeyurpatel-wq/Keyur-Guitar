// views/song.js — one song: what it is, what you need for it, then the play-along player.
// Route: #/song/<id> (optionally #/song/<id>/<listen|wait|tempo> to preselect a mode). Custom songs from
// My Songs resolve through the same getSong().

import { el, injectStyles } from '../core/dom.js';
import store from '../core/store.js';
import { expandChart, flattenBars, validateChart } from '../core/chart.js';
import { getSong } from '../data/songs.js';
import { chordDiagram, strumPatternView, chordLabel } from '../ui/diagrams.js';
import { mountPlayer } from '../ui/player.js';
import { noteLabel } from '../game/scoring.js';

const STYLE_LABELS = {
  traditional: 'Traditional',
  indian: 'Indian traditional',
  'bollywood-style': 'Bollywood style',
  pop: 'Pop',
  rock: 'Rock',
  fingerstyle: 'Fingerstyle',
  blues: 'Blues',
};
const ARRANGEMENT_LABELS = { melody: 'Melody (single notes)', chords: 'Chords & strumming', fingerstyle: 'Fingerstyle' };

const CSS = `
.song-meta { display: flex; flex-wrap: wrap; gap: var(--s-2); align-items: center; }
.song-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: var(--s-2); }
.song-chords { display: flex; flex-wrap: wrap; gap: var(--s-3); }
.song-chords a { color: inherit; text-decoration: none; border-radius: var(--radius); }
.song-notes { display: flex; flex-wrap: wrap; gap: var(--s-2); }
.song-best .star { color: var(--text-faint); }
.song-best .star.is-on { color: var(--primary); }
.song-sheet { display: flex; flex-direction: column; gap: var(--s-3); }
.song-sheet-section { display: flex; flex-direction: column; gap: var(--s-2); }
.song-sheet-bars { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--s-2) var(--s-2); }
.song-sheet-bar { display: flex; flex-direction: column; gap: 2px; padding: var(--s-2); border-left: 2px solid var(--border-strong); min-width: 0; }
.song-sheet-chords { font-weight: 800; color: var(--primary); font-size: var(--fs-md, 1rem); }
.song-sheet-words { color: var(--text); font-size: var(--fs-sm); line-height: 1.35; overflow-wrap: anywhere; }
.song-details > summary { cursor: pointer; font-weight: 700; min-height: var(--tap); display: flex; align-items: center; }
`;

function notFound(container, id) {
  container.append(
    el('a', { class: 'back-link', href: '#/songs' }, '‹ Back to Songs'),
    el(
      'section',
      { class: 'card empty-state' },
      el('h1', { class: 'empty-state-title' }, 'Song not found'),
      el('p', { class: 'text-dim' }, id ? `There is no song called "${id}" in the library. It may have been a song of your own that was deleted.` : 'Choose a song from the library to play along.'),
      el('a', { class: 'btn btn--primary', href: '#/songs' }, 'Browse songs'),
    ),
  );
}

function difficultyPips(level) {
  const n = Math.max(1, Math.min(5, Math.round(Number(level) || 1)));
  return el(
    'span',
    { class: 'difficulty', role: 'img', 'aria-label': `Difficulty ${n} of 5` },
    [1, 2, 3, 4, 5].map((k) => el('span', { class: `difficulty-pip${k <= n ? ' is-on' : ''}` })),
  );
}

export default {
  id: 'song',
  title: 'Song',
  mount(container, params = []) {
    injectStyles('kg-song', CSS);
    const id = params[0] ? decodeURIComponent(params[0]) : '';
    const song = id ? getSong(id) : null;
    if (!song) {
      notFound(container, id);
      return undefined;
    }

    const problems = validateChart(song);
    if (problems.length) {
      container.append(
        el('a', { class: 'back-link', href: song.custom ? '#/mysongs' : '#/songs' }, song.custom ? '‹ Back to My Songs' : '‹ Back to Songs'),
        el(
          'section',
          { class: 'card empty-state' },
          el('h1', { class: 'empty-state-title' }, `"${song.title || id}" can't be played yet`),
          el('p', { class: 'text-dim' }, 'This chart has a problem:'),
          el('ul', { class: 'mistake-list' }, problems.slice(0, 5).map((p) => el('li', {}, p))),
          song.custom ? el('a', { class: 'btn btn--primary', href: '#/mysongs' }, 'Fix it in My Songs') : el('a', { class: 'btn btn--primary', href: '#/songs' }, 'Browse songs'),
        ),
      );
      return undefined;
    }

    const chart = expandChart(song);
    const settings = store.get().settings || {};
    const best = store.get().songs?.[chart.id] || null;
    const isMelody = chart.events.every((e) => e.type === 'note');
    const bars = Math.round(chart.totalBeats / chart.beatsPerBar);
    const seconds = Math.round((chart.totalBeats * 60) / chart.bpm);
    const length = seconds >= 60 ? `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, '0')} s` : `${seconds} s`;

    const fact = (value, label) => el('div', { class: 'hud-stat' }, el('span', { class: 'hud-value', style: { fontSize: 'var(--fs-lg)' } }, value), el('span', { class: 'hud-label' }, label));

    const playerSection = el('section', { class: 'section', 'aria-label': 'Play along' }, el('h2', { class: 'section-title' }, 'Play along'));

    const header = el(
      'header',
      { class: 'page-header' },
      el(
        'div',
        { class: 'stack stack--sm' },
        el('a', { class: 'back-link', href: song.custom ? '#/mysongs' : '#/songs' }, song.custom ? '‹ Back to My Songs' : '‹ Back to Songs'),
        el('h1', { class: 'page-title' }, chart.title),
        el(
          'div',
          { class: 'song-meta' },
          song.custom ? el('span', { class: 'badge badge--primary' }, 'My song') : el('span', { class: 'badge' }, song.artist === 'Original' ? 'Original practice piece' : song.artist || 'Traditional'),
          song.style && !song.custom && STYLE_LABELS[song.style] ? el('span', { class: 'badge badge--info' }, STYLE_LABELS[song.style]) : null,
          song.lyricsBy ? el('span', { class: 'badge badge--ok' }, 'Words to sing') : null,
          song.arrangement ? el('span', { class: 'badge' }, ARRANGEMENT_LABELS[song.arrangement] || song.arrangement) : null,
          song.difficulty ? difficultyPips(song.difficulty) : null,
          Number.isFinite(song.level) && !song.custom ? el('a', { class: 'badge', href: '#/learn' }, `Fits course level ${song.level}+`) : null,
        ),
      ),
      el(
        'div',
        { class: 'page-actions' },
        el('button', { type: 'button', class: 'btn btn--primary', onClick: () => playerSection.scrollIntoView({ block: 'start', behavior: 'smooth' }) }, 'Play along'),
      ),
      best
        ? el(
            'div',
            { class: 'song-best stack stack--sm', style: { alignItems: 'flex-end', gap: '2px' } },
            el(
              'span',
              { class: 'stars', role: 'img', 'aria-label': `${best.stars || 0} of 3 stars` },
              [0, 1, 2].map((k) => el('span', { class: `star${k < (best.stars || 0) ? ' is-on' : ''}`, 'aria-hidden': 'true' }, '★')),
            ),
            el('span', { class: 'text-dim text-sm' }, `Best ${Math.round((best.bestAccuracy || 0) * 100)}% · played ${best.plays || 0}×`),
          )
        : null,
    );

    // What you need for it
    const prep = el('section', { class: 'card' });
    if (song.about) prep.append(el('p', { class: 'text-lg' }, song.about));
    prep.append(
      el(
        'div',
        { class: 'song-facts' },
        fact(`${chart.bpm} bpm`, 'Tempo'),
        fact(`${chart.beatsPerBar} beats`, 'Per bar'),
        fact(chart.capo ? `Fret ${chart.capo}` : 'None', 'Capo'),
        fact(`${bars} bars`, length),
      ),
    );
    if (chart.capo) {
      prep.append(
        el('p', { class: 'callout callout--tip' }, el('strong', {}, `Capo on fret ${chart.capo}. `), 'Clamp it just behind the fret wire, then check your tuning. Chord names and fret numbers are counted from the capo.'),
      );
    }

    if (chart.chordsUsed.length) {
      prep.append(
        el('h2', { class: 'section-title' }, chart.chordsUsed.length === 1 ? 'The chord' : `The ${chart.chordsUsed.length} chords`),
        el(
          'div',
          { class: 'song-chords' },
          chart.chordsUsed.map((name) =>
            el(
              'a',
              { href: '#/chords', class: 'diagram', title: `${chordLabel(name)} — open the chord library`, 'aria-label': `${chordLabel(name)} chord diagram. Opens the chord library.` },
              chordDiagram(name, { size: 'md', leftHanded: settings.leftHanded === true, capo: chart.capo }),
            ),
          ),
        ),
      );
    }
    if (typeof song.pattern === 'string' && song.pattern) {
      prep.append(
        el('h2', { class: 'section-title' }, 'The strumming pattern'),
        strumPatternView(song.pattern, { beatsPerBar: chart.beatsPerBar }),
        el('p', { class: 'text-dim text-sm' }, 'Down arrows move towards the floor, up arrows towards the ceiling. Faint arrows are the swings where the hand keeps moving but misses the strings.'),
      );
    }
    if (isMelody) {
      const used = new Map();
      for (const e of chart.events) {
        const key = `${e.string}:${e.fret}`;
        if (!used.has(key)) used.set(key, e);
      }
      const list = [...used.values()].sort((a, b) => a.midi - b.midi);
      prep.append(
        el('h2', { class: 'section-title' }, `The ${list.length} notes`),
        el(
          'div',
          { class: 'song-notes' },
          list.map((e) =>
            el(
              'span',
              { class: 'chip' },
              el('span', { class: `string-swatch string-${e.string}`, 'aria-hidden': 'true' }, String(e.string)),
              `${noteLabel(e.midi)} — ${e.fret === 0 ? 'open' : `fret ${e.fret}`}, string ${e.string}`,
            ),
          ),
        ),
      );
    }
    if (Array.isArray(song.tips) && song.tips.length) {
      prep.append(
        el(
          'details',
          { class: 'song-details', open: true },
          el('summary', {}, 'Tips for this song'),
          el('ul', { class: 'tip-list' }, song.tips.map((tip) => el('li', {}, tip))),
        ),
      );
    }
    // The song sheet: chords over words, section by section, the way a songbook prints it.
    if (song.kind === 'chords' && Array.isArray(chart.barInfo) && chart.barInfo.some((b) => b.lyric || b.section)) {
      const flat = flattenBars(song);
      const groups = [];
      flat.forEach((item, k) => {
        if (k === 0 || item.sectionStart) groups.push({ name: item.section, bars: [] });
        const entry = item.entry;
        const chords = typeof entry === 'string' ? [entry] : Array.isArray(entry) ? entry : entry && typeof entry === 'object' ? (Array.isArray(entry.chords) ? entry.chords : entry.chord ? [entry.chord] : []) : [];
        groups[groups.length - 1].bars.push({ chords: chords.filter((c) => c && c !== '-'), lyric: item.lyric });
      });
      // identical repeats of a section are printed once with "×2"
      const printed = [];
      for (const g of groups) {
        const last = printed[printed.length - 1];
        const same = last && last.name === g.name && JSON.stringify(last.bars) === JSON.stringify(g.bars);
        if (same) last.times += 1;
        else printed.push({ ...g, times: 1 });
      }
      const sheet = el('div', { class: 'song-sheet', dataset: { role: 'song-sheet' } }, printed.map((g) =>
        el('div', { class: 'song-sheet-section' },
          g.name ? el('div', { class: 'cluster' }, el('span', { class: 'tag' }, g.name), g.times > 1 ? el('span', { class: 'text-dim text-sm' }, `play ${g.times} times`) : null) : null,
          el('div', { class: 'song-sheet-bars' }, g.bars.map((b) =>
            el('div', { class: 'song-sheet-bar' },
              el('span', { class: 'song-sheet-chords' }, b.chords.length ? b.chords.map(chordLabel).join('  ') : '–'),
              el('span', { class: 'song-sheet-words' }, b.lyric || ' ')))))));
      prep.append(
        el(
          'details',
          { class: 'song-details', open: true },
          el('summary', {}, chart.barInfo.some((b) => b.lyric) ? 'Song sheet: chords and words' : 'Song sheet: the sections'),
          el('p', { class: 'text-dim text-sm' }, `One box is one bar. ${chart.barInfo.some((b) => b.lyric) ? 'The words under a chord are sung during that bar; a word split with a hyphen carries over. ' : ''}${Number(song.repeat) > 1 ? `The whole sheet is played ${song.repeat} times.` : ''}`),
          sheet,
          song.lyricsBy ? el('p', { class: 'text-faint text-sm' }, song.lyricsBy) : null,
        ),
      );
      if (Array.isArray(chart.lead) && chart.lead.length) {
        prep.append(el('p', { class: 'callout callout--tip' }, el('strong', {}, 'Learn the tune first. '), 'Choose Listen below: the app strums the chords and a soft voice plays the melody, with the words moving along under the highway. Then strum it yourself and sing.'));
      }
    }
    prep.append(
      el(
        'p',
        { class: 'text-dim text-sm' },
        'Not in tune yet? ',
        el('a', { class: 'link tap-link', href: '#/tuner' }, 'Open the tuner'),
        ' first — an out-of-tune guitar sounds wrong to you and to the app.',
      ),
    );

    container.append(header, prep, playerSection);

    const startMode = ['listen', 'wait', 'tempo'].includes(params[1]) ? params[1] : undefined;
    const cleanupPlayer = mountPlayer(playerSection, { chart: song, startMode, title: chart.title });

    return () => {
      cleanupPlayer();
    };
  },
};
