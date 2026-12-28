// views/mysongs.js — My Songs: write, edit, transpose, import and export your own chord charts.
//   #/mysongs              the list
//   #/mysongs/new          a new chart
//   #/mysongs/edit/<id>    edit a saved chart
// Charts are played by the song page (#/song/<id>), which finds custom songs through data/songs.js.
import { el, navigate, openModal, toast } from '../core/dom.js';
import store from '../core/store.js';
import { expandChart, validateChart } from '../core/chart.js';
import { chordsInKey, getChord, normalizeChordName } from '../core/music.js';
import { synth } from '../audio/synth.js';
import { strumPatternView } from '../ui/diagrams.js';
import {
  KEY_NAMES, SECTION_NAMES, STRUM_PRESETS, TIME_SIGNATURES, allBars, barChords, barFromChords, chartToSections, filterChords, finalizeSong,
  newSongDraft, parseChordSheet, patternProblems, readImportedSongs, sectionsToChart, transposeBars,
} from '../tools/theory.js';
import {
  callout, chordLabelLong, createBag, pageHeader, createTransport, ensureToolStyles, segmented, selectField, stepper, strumAny, wakeAudio, fill,
} from '../tools/shared.js';

const drafts = new Map(); // unsaved edits survive a detour to another page

function newId() {
  return `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function timeLabel(chart) {
  const sig = TIME_SIGNATURES.find((t) => t.beatsPerBar === chart.beatsPerBar);
  return sig ? sig.label : `${chart.beatsPerBar} beats`;
}

function songMeta(chart) {
  const parts = [`${chart.bpm} bpm`, timeLabel(chart)];
  if (chart.capo) parts.push(`capo ${chart.capo}`);
  if (chart.kind === 'chords') {
    const bars = Array.isArray(chart.sections) && chart.sections.length
      ? chart.sections.reduce((n, x) => n + (x.bars || []).length * (x.repeat > 1 ? x.repeat : 1), 0)
      : (chart.bars || []).length;
    parts.push(`${bars} bar${bars === 1 ? '' : 's'}${chart.repeat > 1 ? ` × ${chart.repeat}` : ''}`);
    if (Array.isArray(chart.sections) && chart.sections.some((x) => (x.lyrics || []).some(Boolean))) parts.push('with words');
  } else {
    parts.push(chart.kind === 'notes' ? 'melody / tab' : 'mixed chart');
  }
  return parts.join(' · ');
}

function uniqueChords(chart) {
  const seen = [];
  for (const bar of allBars(chart)) for (const c of barChords(bar)) if (!seen.includes(c)) seen.push(c);
  return seen;
}

async function copyText(text, textarea) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied to the clipboard.', 'success');
  } catch {
    textarea.focus();
    textarea.select();
    toast('Select all and copy the text by hand.', 'info');
  }
}

function exportModal(songs, title) {
  const text = JSON.stringify({ app: 'guitar-teacher', kind: 'songs', songs }, null, 2);
  const area = el('textarea', { class: 'textarea', rows: 12, readonly: true, 'aria-label': 'Exported songs as JSON text' }, text);
  openModal({
    title,
    content: el('div', { class: 'stack' },
      el('p', { class: 'text-dim' }, 'Copy this text and keep it somewhere safe, or send it to a friend. "Import" on the My Songs page reads it back in.'),
      area),
    actions: [
      { label: 'Copy', kind: 'primary', onClick: () => { copyText(text, area); return false; } },
      { label: 'Done' },
    ],
  });
}

function importModal(onImported) {
  const area = el('textarea', { class: 'textarea', rows: 10, placeholder: 'Paste exported song text here', 'aria-label': 'Song JSON to import' });
  const messages = el('div', { class: 'stack stack--sm' });
  openModal({
    title: 'Import songs',
    content: el('div', { class: 'stack' },
      el('p', { class: 'text-dim' }, 'Paste the text from "Export". Imported songs are added next to your own; nothing is overwritten.'),
      area, messages),
    actions: [
      { label: 'Cancel' },
      {
        label: 'Import', kind: 'primary',
        onClick: () => {
          const { songs, errors } = readImportedSongs(area.value, () => newId());
          songs.forEach((s) => store.saveCustomSong(s));
          if (songs.length) {
            toast(`Imported ${songs.length} song${songs.length === 1 ? '' : 's'}.`, 'success');
            onImported();
          }
          if (errors.length) {
            fill(messages, ...errors.slice(0, 5).map((e) => callout(songs.length ? 'warn' : 'error', '', e)));
            return false;
          }
          return true;
        },
      },
    ],
  });
}

// ---------------------------------------------------------------------------------------------
// List
// ---------------------------------------------------------------------------------------------

function mountList(container) {
  const listHost = el('div', { class: 'grid grid--auto' });
  const exportAllBtn = el('button', { type: 'button', class: 'btn btn--ghost', onClick: () => exportModal(store.get().customSongs, 'Export all my songs') }, 'Export all');

  function draw() {
    const songs = store.get().customSongs;
    exportAllBtn.classList.toggle('hidden', songs.length === 0);
    if (!songs.length) {
      listHost.className = '';
      fill(listHost, el('div', { class: 'card empty-state' },
        el('h2', { class: 'empty-state-title' }, 'No songs of your own yet'),
        el('p', { class: 'text-dim' }, 'This is where the songs you love go. Type or paste the chords and the words of any song you know, or pick the chords bar by bar, choose a strum, and play it in the same game as the lessons, with the microphone listening and the words on screen.'),
        el('a', { class: 'btn btn--primary btn--lg', href: '#/mysongs/new' }, 'Write my first song')));
      return;
    }
    listHost.className = 'grid grid--auto';
    fill(listHost, ...songs.map((song) => {
      const stats = store.get().songs[song.id];
      const chords = song.kind === 'chords' ? uniqueChords(song) : [];
      return el('article', { class: 'card' },
        el('div', { class: 'stack stack--sm' },
          el('h2', { class: 'card-title tl-wrap-anywhere' }, song.title || 'Untitled'),
          el('p', { class: 'text-dim text-sm' }, songMeta(song)),
          chords.length ? el('p', { class: 'bold tl-wrap-anywhere' }, chords.map((c) => c.split('_')[0]).join('  ')) : null,
          stats ? el('p', { class: 'text-dim text-sm' }, `Played ${stats.plays} time${stats.plays === 1 ? '' : 's'}, best ${Math.round(stats.bestAccuracy * 100)}%`) : null),
        el('div', { class: 'card-footer cluster' },
          el('a', { class: 'btn btn--primary', href: `#/song/${encodeURIComponent(song.id)}` }, 'Play'),
          el('a', { class: 'btn btn--secondary', href: `#/mysongs/edit/${encodeURIComponent(song.id)}` }, 'Edit'),
          el('button', {
            type: 'button', class: 'btn btn--ghost btn--sm',
            onClick: () => {
              const { id: _id, ...rest } = song;
              store.saveCustomSong({ ...rest, id: newId(), title: `${song.title} (copy)` });
              toast('Copied. Edit the copy to try a different key or strum.', 'success');
              draw();
            },
          }, 'Duplicate'),
          el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onClick: () => exportModal([song], `Export "${song.title}"`) }, 'Export'),
          el('button', {
            type: 'button', class: 'btn btn--ghost btn--sm',
            onClick: () => openModal({
              title: `Delete "${song.title}"?`,
              content: 'The chart and its scores are removed from this device. This cannot be undone.',
              actions: [{ label: 'Keep it' }, {
                label: 'Delete', kind: 'danger',
                onClick: () => {
                  store.deleteCustomSong(song.id);
                  drafts.delete(song.id);
                  toast('Song deleted.', 'info');
                  draw();
                },
              }],
            }),
          }, 'Delete')));
    }));
  }

  fill(container, 
    ...pageHeader({
      back: { href: '#/songs', label: 'Songs' }, title: 'My Songs',
      subtitle: 'Your own chord charts, playable with the same falling-arrow game and listening microphone.',
      actions: [
        el('a', { class: 'btn btn--primary', href: '#/mysongs/new' }, 'New song'),
        el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => importModal(draw) }, 'Import'),
        exportAllBtn,
      ],
    }),
    listHost,
    el('div', { class: 'callout callout--tip' },
      el('strong', {}, 'Working out a song. '),
      'Know the chords already, from a songbook or from memory? "New song" → "Paste a chord sheet" turns chords-over-words text into a playable chart with the words shown as you play. To work a song out yourself: most songs repeat four or eight bars of chords. Level 8 teaches how to find the key and the chords by ear, and the Capo tool turns awkward chords into easy shapes.'));
  draw();
}

// ---------------------------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------------------------

// Unsaved editor work is also kept in localStorage, so a reload or a discarded tab does not lose a chart.
const DRAFTS_KEY = 'kg.drafts.v1';
function loadStoredDraft(key) {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(DRAFTS_KEY) || '{}');
    const d = all && typeof all === 'object' ? all[key] : null;
    return d && typeof d === 'object' && d._editor ? d : null;
  } catch {
    return null;
  }
}
function storeDraft(key, draft) {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(DRAFTS_KEY) || '{}') || {};
    if (draft) all[key] = draft;
    else delete all[key];
    globalThis.localStorage?.setItem(DRAFTS_KEY, JSON.stringify(all));
  } catch {
    // storage full or blocked: the draft still survives inside this visit
  }
}

function pasteSheetModal(onUse) {
  const area = el('textarea', {
    class: 'textarea mono', rows: 12, 'aria-label': 'Chord sheet text', spellcheck: 'false', autocapitalize: 'off',
    placeholder: '[Verse]\nG            D\nFirst line of the words\nEm           C\nSecond line of the words\n\n[Chorus]\n| G | D | Em C | D |',
  });
  const report = el('div', { class: 'stack stack--sm', role: 'status' });
  let parsed = null;
  const read = () => {
    parsed = parseChordSheet(area.value);
    if (!parsed.chords) {
      fill(report, area.value.trim() ? callout('warn', 'No chords found yet.', 'Chord names go on their own line above the words, or in square brackets inside them.') : null);
      return;
    }
    fill(report,
      callout('ok', `${parsed.chords} bar${parsed.chords === 1 ? '' : 's'} in ${parsed.sections.length} section${parsed.sections.length === 1 ? '' : 's'}${parsed.sections.some((x) => x.name) ? `: ${parsed.sections.map((x) => x.name || 'Song').join(', ')}` : ''}.`,
        parsed.sections.some((x) => x.lyrics.some(Boolean)) ? 'The words are kept and shown while you play.' : 'No words were found under the chords.'),
      parsed.simplified.length ? callout('info', 'Some chords are shown in a simpler form:', parsed.simplified.map((x) => `${x.from} → ${x.to}`).join(', '), '. They sound close and are far easier to hold.') : null,
      parsed.skipped ? el('p', { class: 'hint' }, `${parsed.skipped} line${parsed.skipped === 1 ? '' : 's'} had no chords and ${parsed.skipped === 1 ? 'was' : 'were'} left out.`) : null);
  };
  area.addEventListener('input', read);
  openModal({
    title: 'Paste a chord sheet',
    content: el('div', { class: 'stack' },
      el('p', { class: 'text-dim' }, 'Type or paste the chords and words of a song you know: chords on a line above the words, chords in [square brackets] inside the words, or bars between | upright lines |. Headings such as [Verse] and Chorus: become sections.'),
      el('p', { class: 'hint' }, 'Every chord gets one bar unless you use | bar lines |. You can join, move and fix bars afterwards. Only put in songs for your own practice; the chart stays on this device.'),
      area, report),
    actions: [
      { label: 'Cancel' },
      {
        label: 'Use this', kind: 'primary',
        onClick: () => {
          read();
          if (!parsed || !parsed.chords) return false;
          onUse(parsed);
          return true;
        },
      },
    ],
  });
}

function mountEditor(container, songId) {
  const bag = createBag();
  bag.add(() => synth.stopAll());
  const existing = songId ? store.get().customSongs.find((s) => s.id === songId) : null;
  if (songId && !existing) {
    fill(container, 
      ...pageHeader({ back: { href: '#/mysongs', label: 'My Songs' }, title: 'Song not found' }),
      el('div', { class: 'card empty-state' },
        el('p', { class: 'text-dim' }, 'That song is not saved on this device any more.'),
        el('a', { class: 'btn btn--primary', href: '#/mysongs' }, 'Back to My Songs')));
    return () => bag.run();
  }
  const cacheKey = songId || 'new';
  const stored = drafts.get(cacheKey) || loadStoredDraft(cacheKey);
  const restored = Boolean(stored && !drafts.get(cacheKey));
  const draft = stored || JSON.parse(JSON.stringify(existing || newSongDraft()));
  drafts.set(cacheKey, draft);
  const chordsKind = draft.kind === 'chords';
  if (chordsKind && typeof draft.pattern !== 'string') draft.pattern = 'D'.repeat(draft.beatsPerBar);
  // The editor works on sections ({ name, repeat, pattern, bars, lyrics }); `draft.bars` is always the
  // bar list of the section being edited.
  if (chordsKind && !draft._editor) {
    draft.sections = chartToSections(draft);
    delete draft.lyrics;
    draft._editor = true;
  }
  let secIndex = 0;
  const sec = () => draft.sections[secIndex];
  if (chordsKind) draft.bars = sec().bars;

  let cursor = chordsKind ? draft.bars.length : 0; // index of the selected bar; bars.length = "add at the end"
  let split = false;
  let paletteKey = 'G';
  let paletteQuery = '';

  // ---- keeping the draft --------------------------------------------------------------------
  let lastStored = '';
  let finished = false;
  const snapshot = () => {
    if (finished) return;
    const text = JSON.stringify(draft);
    if (text === lastStored) return;
    lastStored = text;
    const empty = !String(draft.title || '').trim() && (!chordsKind || draft.sections.every((x) => x.bars.length === 0));
    storeDraft(cacheKey, empty ? null : draft);
  };
  lastStored = JSON.stringify(draft);
  bag.interval(snapshot, 700);
  bag.add(snapshot);
  const onHide = () => snapshot();
  window.addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onHide);
  bag.add(() => {
    window.removeEventListener('pagehide', onHide);
    document.removeEventListener('visibilitychange', onHide);
  });

  const sectionsHost = el('div', { class: 'cluster', role: 'group', 'aria-label': 'Sections of the song' });
  const sectionPanel = el('div', { class: 'stack stack--sm' });
  const barsHost = el('div', { class: 'tl-bars', role: 'group', 'aria-label': 'Bars of this section' });
  const barActions = el('div', { class: 'cluster' });
  const lyricHost = el('div', { class: 'field' });
  const patternHost = el('div', { class: 'center' });
  const patternProblem = el('p', { class: 'hint text-warn hidden' }, '');
  const paletteHost = el('div', { class: 'stack stack--sm' });
  const problemsHost = el('div', { class: 'stack stack--sm', role: 'alert' });
  const summaryEl = el('p', { class: 'text-dim text-sm' }, '');
  const slotsOf = () => (sec().pattern || draft.pattern).length;
  const maxPerBar = () => Math.max(1, Math.min(4, slotsOf()));
  const sectionLabel = (x, i) => x.name || (draft.sections.length > 1 ? `Part ${i + 1}` : 'Whole song');

  // ---- sections ------------------------------------------------------------------------------
  function selectSection(i) {
    secIndex = Math.max(0, Math.min(draft.sections.length - 1, i));
    draft.bars = sec().bars;
    cursor = draft.bars.length;
    drawSections();
    drawBars();
  }

  function drawSections() {
    fill(sectionsHost,
      ...draft.sections.map((x, i) => el('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(i === secIndex), dataset: { section: String(i) },
        onClick: () => selectSection(i),
      }, sectionLabel(x, i), x.repeat > 1 ? el('span', { class: 'text-faint text-xs' }, `×${x.repeat}`) : null, el('span', { class: 'text-faint text-xs' }, `${x.bars.length} bar${x.bars.length === 1 ? '' : 's'}`))),
      el('button', {
        type: 'button', class: 'btn btn--secondary btn--sm', dataset: { action: 'add-section' },
        onClick: () => {
          const used = draft.sections.map((x) => x.name);
          const name = !used.includes('Verse') ? 'Verse' : !used.includes('Chorus') ? 'Chorus' : !used.includes('Bridge') ? 'Bridge' : `Verse ${used.filter((n) => /^Verse/.test(n)).length + 1}`;
          if (draft.sections.length === 1 && !draft.sections[0].name) draft.sections[0].name = draft.sections[0].bars.length ? 'Verse' : name;
          if (draft.sections.length > 1 || draft.sections[0].bars.length) draft.sections.push({ name: draft.sections.some((x) => x.name === name) ? `${name} 2` : name, repeat: 1, pattern: '', bars: [], lyrics: [] });
          selectSection(draft.sections.length - 1);
        },
      }, '+ Section'));

    const x = sec();
    const nameInput = el('input', {
      class: 'input', type: 'text', maxlength: 24, value: x.name, placeholder: 'e.g. Verse, Chorus', 'aria-label': 'Section name', list: 'kg-section-names',
      onInput: () => { x.name = nameInput.value; },
      onChange: () => drawSections(),
    });
    const repeatCtl = stepper({ label: 'Play this section', value: x.repeat, min: 1, max: 8, format: (v) => (v === 1 ? 'once' : `${v} times`), onChange: (v) => { x.repeat = v; drawSections(); drawBars(); } });
    const presets = STRUM_PRESETS.filter((p) => p.beatsPerBar === draft.beatsPerBar).map((p) => ({ value: p.pattern, label: p.name }));
    const options = [{ value: '', label: 'The same strum as the rest of the song' }, ...presets];
    if (x.pattern && !options.some((o) => o.value === x.pattern)) options.push({ value: x.pattern, label: `My own: ${x.pattern}` });
    const strumSel = selectField('Strum for this section', options, x.pattern, (v) => { x.pattern = v; drawBars(); }, { hint: 'A quieter verse and a busier chorus is the classic move.' });
    const many = draft.sections.length > 1;
    const act = (label, fn, disabled = false) => el('button', { type: 'button', class: 'btn btn--ghost btn--sm', disabled, onClick: fn }, label);
    fill(sectionPanel,
      el('datalist', { id: 'kg-section-names' }, SECTION_NAMES.map((n) => el('option', { value: n }))),
      el('div', { class: 'tl-controls' },
        el('div', { class: 'field' }, el('span', { class: 'label' }, 'Section name'), nameInput),
        repeatCtl.node),
      strumSel.node,
      many ? el('div', { class: 'cluster' },
        act('← Move section', () => { const i = secIndex; [draft.sections[i - 1], draft.sections[i]] = [draft.sections[i], draft.sections[i - 1]]; selectSection(i - 1); }, secIndex === 0),
        act('Move section →', () => { const i = secIndex; [draft.sections[i + 1], draft.sections[i]] = [draft.sections[i], draft.sections[i + 1]]; selectSection(i + 1); }, secIndex >= draft.sections.length - 1),
        act('Copy section', () => { const copy = JSON.parse(JSON.stringify(sec())); draft.sections.splice(secIndex + 1, 0, copy); selectSection(secIndex + 1); }),
        act('Delete section', () => { draft.sections.splice(secIndex, 1); selectSection(Math.min(secIndex, draft.sections.length - 1)); })) : null);
  }

  // ---- bars ----------------------------------------------------------------------------------
  function drawBars(activeBar = -1) {
    const words = sec().lyrics;
    const cells = draft.bars.map((bar, i) => {
      const chords = barChords(bar);
      const cls = ['tl-bar'];
      if (i === cursor) cls.push('is-selected');
      if (i === activeBar) cls.push('is-active');
      if (!chords.length) cls.push('is-rest');
      return el('button', {
        type: 'button', class: cls, 'aria-pressed': String(i === cursor),
        'aria-label': `Bar ${i + 1}: ${chords.length ? chords.join(' then ') : 'rest'}${words[i] ? `, words: ${words[i]}` : ''}`,
        onClick: () => { cursor = i; drawBars(); },
      }, el('span', { class: 'tl-bar-num' }, String(i + 1)), chords.length ? chords.map((c) => c.split('_')[0]).join(' ') : 'rest',
      words[i] ? el('span', { class: 'tl-bar-words' }, words[i]) : null);
    });
    cells.push(el('button', {
      type: 'button', class: cursor >= draft.bars.length ? 'tl-bar tl-bar--add is-selected' : 'tl-bar tl-bar--add',
      'aria-pressed': String(cursor >= draft.bars.length), 'aria-label': 'Add new bars at the end',
      onClick: () => { cursor = draft.bars.length; drawBars(); },
    }, '+ new bar'));
    fill(barsHost, ...cells);

    const onBar = cursor < draft.bars.length;
    const act = (label, fn, disabled = false) => el('button', { type: 'button', class: 'btn btn--secondary btn--sm', disabled, onClick: () => { fn(); drawBars(); drawSections(); } }, label);
    const swap = (list, i, j) => { [list[i], list[j]] = [list[j], list[i]]; };
    while (words.length < draft.bars.length) words.push('');
    fill(barActions, ...(onBar ? [
      act('Make it a rest', () => { draft.bars[cursor] = '-'; }),
      act('Duplicate', () => { draft.bars.splice(cursor + 1, 0, JSON.parse(JSON.stringify(draft.bars[cursor]))); words.splice(cursor + 1, 0, ''); cursor++; }),
      act('← Move', () => { swap(draft.bars, cursor - 1, cursor); swap(words, cursor - 1, cursor); cursor--; }, cursor === 0),
      act('Move →', () => { swap(draft.bars, cursor + 1, cursor); swap(words, cursor + 1, cursor); cursor++; }, cursor >= draft.bars.length - 1),
      act('Join with next bar', () => {
        const both = [...barChords(draft.bars[cursor]), ...barChords(draft.bars[cursor + 1])].slice(0, maxPerBar());
        draft.bars.splice(cursor, 2, barFromChords(both));
        words.splice(cursor, 2, [words[cursor], words[cursor + 1]].filter(Boolean).join(' '));
      }, cursor >= draft.bars.length - 1 || barChords(draft.bars[cursor]).length + barChords(draft.bars[cursor + 1]).length > maxPerBar()),
      act('Delete bar', () => { draft.bars.splice(cursor, 1); words.splice(cursor, 1); cursor = Math.min(cursor, draft.bars.length); }),
    ] : [
      act('Repeat the last 4 bars', () => { draft.bars.push(...JSON.parse(JSON.stringify(draft.bars.slice(-4)))); cursor = draft.bars.length; }, draft.bars.length === 0),
      act('Add a rest bar', () => { draft.bars.push('-'); cursor = draft.bars.length; }),
    ]));

    if (onBar) {
      const input = el('input', {
        class: 'input', type: 'text', maxlength: 80, id: 'bar-words', value: words[cursor] || '', autocomplete: 'off',
        placeholder: 'e.g. A-ma-zing grace, how', dataset: { role: 'bar-words' },
        onInput: () => { words[cursor] = input.value; },
        onChange: () => drawBars(),
      });
      fill(lyricHost, el('label', { class: 'label', for: 'bar-words' }, `Words sung in bar ${cursor + 1} (optional)`), input,
        el('p', { class: 'hint' }, 'They appear under the highway while you play, bar by bar.'));
    } else {
      fill(lyricHost);
    }

    const totalBars = draft.sections.reduce((n, x) => n + x.bars.length * x.repeat, 0);
    const beats = totalBars * draft.beatsPerBar * draft.repeat;
    const secs = Math.round((beats * 60) / draft.bpm);
    summaryEl.textContent = totalBars
      ? `${totalBars} bar${totalBars === 1 ? '' : 's'}${draft.sections.length > 1 ? ` in ${draft.sections.length} sections` : ''}, played ${draft.repeat} time${draft.repeat === 1 ? '' : 's'}: about ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} at ${draft.bpm} bpm.`
      : 'No bars yet. Tap a chord below to add the first bar, or paste a chord sheet.';
  }

  function addChord(name) {
    const words = sec().lyrics;
    if (cursor >= draft.bars.length) {
      const last = draft.bars.length - 1;
      const lastChords = last >= 0 ? barChords(draft.bars[last]) : [];
      if (split && last >= 0 && lastChords.length && lastChords.length < maxPerBar()) {
        draft.bars[last] = barFromChords([...lastChords, name]);
      } else {
        draft.bars.push(name);
        words.push('');
      }
      cursor = draft.bars.length;
    } else {
      const chords = barChords(draft.bars[cursor]);
      if (split && chords.length && chords.length < maxPerBar()) {
        draft.bars[cursor] = barFromChords([...chords, name]);
      } else {
        draft.bars[cursor] = name;
        if (!split) cursor = Math.min(cursor + 1, draft.bars.length);
      }
    }
    wakeAudio().then((ok) => ok && strumAny(name, 'D', undefined, { gain: 0.4 }));
    drawBars();
    drawSections();
  }

  // ---- palette -------------------------------------------------------------------------------
  function drawPalette() {
    const chip = (name, numeral, note) => el('button', {
      type: 'button', class: 'chip', disabled: !getChord(name), title: getChord(name) ? `Add ${name}` : `${name} is not a chord name`,
      dataset: { chord: name },
      onClick: () => addChord(name),
    }, numeral ? el('span', { class: 'text-faint text-xs' }, numeral) : null, chordLabelLong(name), note ? el('span', { class: 'text-faint text-xs' }, note) : null);
    const major = chordsInKey(paletteKey, 'major');
    const sevenths = [`${major[4].name}7`, `${major[0].name}7`, `${major[1].name}7`, `${major[5].name}7`].filter((n) => getChord(n));
    const query = paletteQuery.trim();
    const found = query ? filterChords('all', query) : [];
    // Anything that reads as a chord name gets a shape, whether or not the library lists it.
    const typed = query ? normalizeChordName(query) : null;
    const extra = typed && !found.includes(typed.name) ? typed : null;
    const extraShape = extra ? getChord(extra.name) : null;
    fill(paletteHost, 
      el('div', { class: 'tl-palette' }, major.map((c) => chip(c.name, c.numeral))),
      el('p', { class: 'hint' }, 'The small Roman numerals show each chord\'s place in the key. Ignore them for now; Level 8 explains them.'),
      sevenths.length ? el('div', { class: 'tl-palette' }, sevenths.map((n) => chip(n))) : null,
      query
        ? (found.length || extra
          ? el('div', { class: 'tl-palette' }, extra ? chip(extra.name, null, extraShape && extraShape.simplified ? `shown as ${extraShape.simplified}` : !extra.exact ? `for ${query}` : extraShape && extraShape.barre ? 'barre shape' : null) : null, found.map((n) => chip(n)))
          : el('p', { class: 'text-dim text-sm' }, 'That does not read as a chord name. Try something like F#m, Bb7, Gsus4 or D/F#.'))
        : null);
  }

  // ---- strum pattern -------------------------------------------------------------------------
  function drawPattern() {
    fill(patternHost, strumPatternView(draft.pattern, { beatsPerBar: draft.beatsPerBar }));
  }
  function presetOptions() {
    const list = STRUM_PRESETS.filter((p) => p.beatsPerBar === draft.beatsPerBar);
    const simple = { value: 'D'.repeat(draft.beatsPerBar), label: 'One down-strum per beat' };
    const opts = list.map((p) => ({ value: p.pattern, label: p.name }));
    if (!opts.some((o) => o.value === simple.value)) opts.unshift(simple);
    if (!opts.some((o) => o.value === draft.pattern)) opts.push({ value: draft.pattern, label: `My own: ${draft.pattern}` });
    return opts;
  }
  const patternSelHost = el('div', {});
  const patternInput = el('input', {
    class: 'input mono', type: 'text', maxlength: 32, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Strum pattern',
    onInput: () => setPattern(patternInput.value, true),
  });
  function drawPatternSelect() {
    fill(patternSelHost, selectField('Strumming pattern', presetOptions(), draft.pattern, (v) => setPattern(v, false)).node);
  }
  function setPattern(text, typed) {
    const cleaned = String(text).replace(/\s+/g, '').replace(/d/g, 'D').replace(/u/g, 'U').replace(/X/g, 'x');
    const problems = patternProblems(cleaned, draft.beatsPerBar);
    patternProblem.textContent = problems[0] || '';
    patternProblem.classList.toggle('hidden', problems.length === 0);
    if (problems.length) return;
    draft.pattern = cleaned;
    if (!typed) patternInput.value = cleaned;
    drawPattern();
    drawPatternSelect();
  }

  /** The chart as it would be saved (sections folded back into the chart format). */
  function currentChart(id, title) {
    const { _editor, bars: _bars, sections: _sections, ...rest } = draft;
    const body = chordsKind ? sectionsToChart(draft.sections) : { bars: draft.bars };
    return finalizeSong({ ...rest, ...body, id, title: title ?? draft.title });
  }

  // ---- preview -------------------------------------------------------------------------------
  let previewChart = null;
  let previewMap = []; // bar index of the preview → { sec, bar } in the editor
  const transport = createTransport({
    bpm: draft.bpm,
    stepsPerBeat: 2,
    onStep(step, time) {
      const from = step / 2;
      if (!previewChart || from >= previewChart.totalBeats) {
        transport.visual(time, () => transport.stop());
        return;
      }
      const beatSec = 60 / previewChart.bpm;
      if (Number.isInteger(from)) synth.click(time, from % previewChart.beatsPerBar === 0);
      for (const e of previewChart.events) {
        if (e.t < from || e.t >= from + 0.5) continue;
        const at = time + (e.t - from) * beatSec;
        if (e.type === 'strum') strumAny(e.chord, e.dir, at, { capo: previewChart.capo, muted: e.muted, gain: 0.45 });
        else synth.note(e.string, e.fret, at, e.dur * beatSec + 0.2, { capo: previewChart.capo });
      }
      if (Number.isInteger(from) && from % previewChart.beatsPerBar === 0 && chordsKind) {
        const where = previewMap[from / previewChart.beatsPerBar];
        transport.visual(time, () => {
          if (!where) return;
          if (where.sec !== secIndex) {
            secIndex = where.sec;
            draft.bars = sec().bars;
            cursor = draft.bars.length;
            drawSections();
          }
          drawBars(where.bar);
        });
      }
    },
    onStop() {
      synth.stopAll();
      hearBtn.textContent = 'Hear it';
      if (chordsKind) drawBars();
    },
  });
  bag.add(() => transport.stop());

  function check() {
    const chart = currentChart(draft.id || newId());
    const problems = [];
    if (!chart.title) problems.push('Give the song a title.');
    if (chordsKind && !allBars(chart).some((b) => barChords(b).length)) problems.push('Add at least one bar with a chord.');
    if (!problems.length) problems.push(...validateChart(chart).map((p) => `Chart problem: ${p}.`));
    fill(problemsHost, ...problems.map((p) => callout('error', '', p)));
    return problems.length ? null : chart;
  }

  async function hear() {
    if (transport.running) {
      transport.stop();
      return;
    }
    const chart = currentChart(draft.id || 'custom-preview', draft.title || 'Preview');
    const problems = validateChart(chart);
    if (problems.length) {
      fill(problemsHost, callout('error', '', chordsKind && !allBars(chart).length ? 'Add a bar first, then you can hear it.' : `Chart problem: ${problems[0]}.`));
      return;
    }
    fill(problemsHost, );
    previewChart = expandChart({ ...chart, repeat: 1 });
    previewMap = [];
    if (chordsKind) {
      draft.sections.forEach((x, si) => {
        if (!x.bars.length) return;
        for (let r = 0; r < x.repeat; r++) x.bars.forEach((_, bi) => previewMap.push({ sec: si, bar: bi }));
      });
    }
    transport.setBpm(previewChart.bpm);
    synth.preload(previewChart.chordsUsed, previewChart.capo);
    if (await transport.start(0.15)) hearBtn.textContent = 'Stop';
  }

  function forget() {
    finished = true;
    drafts.delete(cacheKey);
    storeDraft(cacheKey, null);
  }

  function save(thenPlay) {
    const chart = check();
    if (!chart) {
      problemsHost.scrollIntoView({ block: 'center', behavior: 'auto' });
      return;
    }
    transport.stop();
    const id = store.saveCustomSong(chart);
    forget();
    toast('Song saved.', 'success');
    navigate(thenPlay ? `#/song/${encodeURIComponent(id)}` : '#/mysongs');
  }

  function transpose(semitones) {
    // every section moves together, and the whole song is spelled one way (all flats or all sharps)
    const lengths = draft.sections.map((x) => x.bars.length);
    const { bars, missing } = transposeBars(draft.sections.flatMap((x) => x.bars), semitones);
    if (missing.length) {
      toast(`Cannot move that way: ${missing.join(', ')} cannot be shown as a chord shape.`, 'warn');
      return;
    }
    let at = 0;
    draft.sections.forEach((x, i) => {
      x.bars = bars.slice(at, at + lengths[i]);
      at += lengths[i];
    });
    draft.bars = sec().bars;
    drawBars();
  }

  // ---- controls ------------------------------------------------------------------------------
  const titleInput = el('input', {
    class: 'input', type: 'text', id: 'song-title', value: draft.title, maxlength: 80, placeholder: 'e.g. Evening raga in G',
    onInput: () => { draft.title = titleInput.value; },
  });
  const tempoCtl = stepper({ label: 'Tempo', value: draft.bpm, min: 40, max: 200, step: 1, bigStep: 5, unit: 'bpm', onChange: (v) => { draft.bpm = v; if (chordsKind) drawBars(); } });
  const capoCtl = stepper({ label: 'Capo', value: draft.capo, min: 0, max: 9, format: (v) => (v === 0 ? 'none' : `fret ${v}`), onChange: (v) => { draft.capo = v; } });
  const repeatCtl = stepper({ label: 'Play the whole song', value: draft.repeat, min: 1, max: 12, format: (v) => (v === 1 ? 'once' : `${v} times`), onChange: (v) => { draft.repeat = v; if (chordsKind) drawBars(); } });
  const sigHint = el('p', { class: 'hint' }, '');
  const drawSigHint = () => { sigHint.textContent = TIME_SIGNATURES.find((t) => t.beatsPerBar === draft.beatsPerBar)?.hint || ''; };
  const knownSig = TIME_SIGNATURES.some((t) => t.beatsPerBar === draft.beatsPerBar);
  const sigCtl = segmented(TIME_SIGNATURES.map((t) => ({ value: t.beatsPerBar, label: t.label })), knownSig ? draft.beatsPerBar : 4, (v) => {
    draft.beatsPerBar = v;
    drawSigHint();
    if (chordsKind) {
      const first = STRUM_PRESETS.find((p) => p.beatsPerBar === v);
      draft.pattern = first ? first.pattern : 'D'.repeat(v);
      draft.sections.forEach((x) => { x.pattern = ''; });
      patternInput.value = draft.pattern;
      patternProblem.classList.add('hidden');
      drawPattern();
      drawPatternSelect();
      drawSections();
      drawBars();
    }
  }, 'Time signature');
  const hearBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: hear }, 'Hear it');
  const splitSwitch = el('label', { class: 'switch' },
    el('input', { type: 'checkbox', onChange: (e) => { split = e.target.checked; } }),
    el('span', { class: 'switch-track' }), el('span', {}, 'Two chords in one bar: add the next chord to the same bar'));
  const keySel = selectField('Chords in the key of', KEY_NAMES.map((k) => ({ value: k, label: `${k} major (and its relative minor)` })), paletteKey, (v) => { paletteKey = v; drawPalette(); });
  const searchInput = el('input', {
    class: 'input', type: 'search', placeholder: 'Any other chord: F#m, Bb7, Gsus4, D/F#…', 'aria-label': 'Search all chords', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    onInput: () => { paletteQuery = searchInput.value; drawPalette(); },
  });
  const pasteBtn = el('button', {
    type: 'button', class: 'btn btn--secondary', dataset: { action: 'paste-sheet' },
    onClick: () => pasteSheetModal((parsed) => {
      draft.sections = parsed.sections;
      draft.repeat = 1;
      repeatCtl.set?.(1);
      if (parsed.title && !String(draft.title || '').trim()) {
        draft.title = parsed.title;
        titleInput.value = parsed.title;
      }
      selectSection(0);
      toast(`${parsed.chords} bars added. Check the tempo and the strum, then listen.`, 'success');
    }),
  }, 'Paste a chord sheet');

  fill(container, 
    ...pageHeader({ back: { href: '#/mysongs', label: 'My Songs' }, title: existing ? 'Edit song' : 'New song' }),
    restored ? el('div', { class: 'callout callout--tip', dataset: { role: 'draft-restored' } }, el('strong', {}, 'Picked up where you left off. '), 'This is the unsaved chart you were working on. "Discard changes" at the bottom starts afresh.') : null,
    el('section', { class: 'card' },
      el('h2', { class: 'card-title' }, '1. The basics'),
      el('div', { class: 'field' }, el('label', { class: 'label', for: 'song-title' }, 'Title'), titleInput),
      el('div', { class: 'field' }, el('span', { class: 'label' }, 'Time signature'), sigCtl, sigHint),
      el('div', { class: 'tl-controls' }, tempoCtl.node, capoCtl.node)),
    chordsKind ? el('section', { class: 'card' },
      el('h2', { class: 'card-title' }, '2. The chords, bar by bar'),
      el('div', { class: 'cluster' }, pasteBtn, el('span', { class: 'text-dim text-sm' }, 'or build it by hand below')),
      summaryEl,
      el('span', { class: 'label' }, 'Sections (verse, chorus…)'),
      sectionsHost,
      sectionPanel,
      barsHost,
      barActions,
      lyricHost,
      el('p', { class: 'hint' }, 'Tap a chord to put it in the highlighted bar. "+ new bar" adds to the end.'),
      keySel.node,
      paletteHost,
      el('div', { class: 'search' }, searchInput),
      splitSwitch,
      el('div', { class: 'cluster' },
        el('span', { class: 'text-dim text-sm' }, 'Change key:'),
        el('button', { type: 'button', class: 'btn btn--secondary btn--sm', dataset: { action: 'transpose-down' }, onClick: () => transpose(-1) }, 'Down a semitone'),
        el('button', { type: 'button', class: 'btn btn--secondary btn--sm', dataset: { action: 'transpose-up' }, onClick: () => transpose(1) }, 'Up a semitone'))) : el('section', { class: 'card' },
      callout('info', 'This chart is a melody or mixed chart.', 'It was imported, so its notes cannot be edited here. You can still change the title, tempo and capo, and play it.')),
    chordsKind ? el('section', { class: 'card' },
      el('h2', { class: 'card-title' }, '3. The strum'),
      el('p', { class: 'text-dim text-sm' }, 'This is the strum for the whole song. A section can have its own (choose it in the section panel above).'),
      patternHost,
      patternSelHost,
      el('div', { class: 'field' }, el('label', { class: 'label' }, 'Or type it: D down, U up, x muted, - miss'), patternInput, patternProblem),
      repeatCtl.node) : null,
    el('section', { class: 'card' },
      el('h2', { class: 'card-title' }, chordsKind ? '4. Listen and save' : 'Listen and save'),
      problemsHost,
      el('div', { class: 'cluster' },
        hearBtn,
        el('button', { type: 'button', class: 'btn btn--primary', dataset: { action: 'save-play' }, onClick: () => save(true) }, 'Save and play'),
        el('button', { type: 'button', class: 'btn btn--secondary', dataset: { action: 'save' }, onClick: () => save(false) }, 'Save'),
        el('button', {
          type: 'button', class: 'btn btn--ghost',
          onClick: () => {
            forget();
            navigate('#/mysongs');
          },
        }, 'Discard changes'))));

  drawSigHint();
  if (chordsKind) {
    patternInput.value = draft.pattern;
    drawPattern();
    drawPatternSelect();
    drawPalette();
    drawSections();
    drawBars();
  }
  return () => bag.run();
}

export default {
  id: 'mysongs',
  title: 'My Songs',
  mount(container, params = []) {
    ensureToolStyles();
    if (params[0] === 'new') return mountEditor(container, null);
    if (params[0] === 'edit' && params[1]) return mountEditor(container, params.slice(1).join('/'));
    mountList(container);
    return undefined;
  },
};
