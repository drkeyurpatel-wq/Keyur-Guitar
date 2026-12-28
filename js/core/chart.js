// core/chart.js — pure chart expansion + validation. No DOM, no audio.
//
// A chart is anything playable in the game (an exercise or a song). Authors write the compact form;
// everything that plays or draws a chart works on the normalized form returned by expandChart().
//
// Compact forms
//   { id, title, bpm:80, beatsPerBar:4, capo:0, repeat:1,
//     kind:'chords', bars:[ 'G', 'G', ['C','D'], 'G' ], pattern:'D-DU-UDU' }
//       * one bars entry per bar; an array splits the bar evenly between its chords
//       * null, '' or '-' is a silent bar (no strums)
//       * { chords:['C','D'], pattern:'D---' } (or { chord:'G', pattern }) overrides the pattern for one bar
//       * pattern: one character per slot, slots are spread evenly over the bar
//           D = down strum, U = up strum, x = muted (percussive) strum, - = nothing
//         8 characters in 4/4 are eighth notes, 4 are quarters, 16 are sixteenths, 6 in 3/4 are eighths.
//         When pattern is omitted the bar gets one down-strum per beat.
//       * a bar object may carry the words sung over it: { chord:'G', lyric:'A-ma-zing grace' }
//       * instead of `bars`, a song may be written in named sections:
//           sections:[ { name:'Verse 1', bars:[…], pattern?:'D-DU-UDU', lyrics?:['words for bar 1', …],
//                        melody?:[…], repeat?:2 }, … ]
//         (a section's pattern, lyrics and melody apply to its own bars; `lyrics` may also be given at chart
//         level, one entry per bar)
//       * melody: the tune that is sung over the chords, as compact notes ([string, fret, beats] | ['r', beats])
//         starting at beat 0. It is played by the app (Listen mode, or on headphones) and never judged.
//   { …, kind:'notes', notes:[ [string, fret, beats], ['r', beats], … ] }       sequential melody / tab
//   { …, kind:'events', events:[ {t, dur, type:'note', string, fret} | {t, dur, type:'strum', chord, dir, muted} ] }
//       full control (fingerstyle, mixed); optional totalBeats, otherwise rounded up to a whole bar.
//
// Normalized form
//   { …meta, kind, bpm, beatsPerBar, capo, totalBeats, bars:number? , events:Event[] sorted by t,
//     chordsUsed:string[], normalized:true,
//     barInfo?: [{ section, sectionStart, lyric }] one per bar (only when the chart has sections or lyrics),
//     lead?: [{ t, dur, midi }] the sung melody (only when the chart has one) }
//   Note events may carry `finger` ('p'|'i'|'m'|'a') and `hold` (the chord shape held under them).
//   Event = { i, t, dur, bar, type:'note', string, fret, midi }
//         | { i, t, dur, bar, type:'strum', chord, dir:'D'|'U', muted:boolean }

import { fretToMidi, getChord } from './music.js';

const KINDS = ['chords', 'notes', 'events'];
const PATTERN_RE = /^[DUx-]+$/;

const round = (x) => Math.round(x * 1e6) / 1e6;

export function beatsToSeconds(beats, bpm) {
  return (beats * 60) / bpm;
}

export function secondsToBeats(sec, bpm) {
  return (sec * bpm) / 60;
}

function isSilentBar(bar) {
  return bar === null || bar === undefined || bar === '' || bar === '-';
}

/** → { chords: string[], pattern: string|null, lyric: string } for one authored bar entry. */
function readBar(bar) {
  if (isSilentBar(bar)) return { chords: [], pattern: null, lyric: '' };
  if (typeof bar === 'string') return { chords: [bar], pattern: null, lyric: '' };
  if (Array.isArray(bar)) return { chords: bar, pattern: null, lyric: '' };
  if (typeof bar === 'object') {
    const chords = Array.isArray(bar.chords) ? bar.chords : bar.chord !== undefined && bar.chord !== null && bar.chord !== '' ? [bar.chord] : [];
    return { chords, pattern: typeof bar.pattern === 'string' ? bar.pattern : null, lyric: typeof bar.lyric === 'string' ? bar.lyric : '' };
  }
  return { chords: [], pattern: null, lyric: '' };
}

/** Does this chords chart use named sections? */
export function hasSections(chart) {
  return Boolean(chart && Array.isArray(chart.sections) && chart.sections.length);
}

/**
 * The bars of a chords chart in playing order, with sections unfolded (one pass, before chart.repeat).
 * → [{ entry, pattern (the section's pattern or null), section, sectionStart, lyric }]
 */
export function flattenBars(chart) {
  const out = [];
  if (hasSections(chart)) {
    for (const sec of chart.sections) {
      if (!sec || !Array.isArray(sec.bars)) continue;
      const times = Number.isInteger(sec.repeat) && sec.repeat > 1 ? sec.repeat : 1;
      for (let r = 0; r < times; r++) {
        sec.bars.forEach((entry, k) => {
          const own = readBar(entry).lyric;
          const fromList = Array.isArray(sec.lyrics) && typeof sec.lyrics[k] === 'string' ? sec.lyrics[k] : '';
          out.push({
            entry,
            pattern: typeof sec.pattern === 'string' && sec.pattern.length ? sec.pattern : null,
            section: typeof sec.name === 'string' ? sec.name : '',
            sectionStart: k === 0,
            lyric: own || fromList,
          });
        });
      }
    }
    return out;
  }
  const bars = Array.isArray(chart && chart.bars) ? chart.bars : [];
  bars.forEach((entry, k) => {
    const own = readBar(entry).lyric;
    const fromList = Array.isArray(chart.lyrics) && typeof chart.lyrics[k] === 'string' ? chart.lyrics[k] : '';
    out.push({ entry, pattern: null, section: '', sectionStart: false, lyric: own || fromList });
  });
  return out;
}

/** Compact melody notes → [{ t, dur, midi }] in beats. */
function leadNotes(notes, capo, offset = 0) {
  const out = [];
  let t = offset;
  for (const n of Array.isArray(notes) ? notes : []) {
    if (!Array.isArray(n)) continue;
    if (n[0] === 'r') {
      t = round(t + (Number(n[1]) || 0));
      continue;
    }
    const dur = Number(n[2]) || 0;
    if (Number.isInteger(n[0]) && n[0] >= 1 && n[0] <= 6 && Number.isInteger(n[1]) && dur > 0) {
      out.push({ t, dur: round(dur), midi: fretToMidi(n[0], n[1], capo) });
    }
    t = round(t + dur);
  }
  return out;
}

function expandChords(chart, beatsPerBar, capo = 0) {
  const defaultPattern = typeof chart.pattern === 'string' && chart.pattern.length ? chart.pattern : 'D'.repeat(beatsPerBar);
  const events = [];
  const flat = flattenBars(chart);
  const barInfo = flat.map((b) => ({ section: b.section, sectionStart: b.sectionStart, lyric: b.lyric }));
  const lead = [];
  if (hasSections(chart)) {
    let bar = 0;
    for (const sec of chart.sections) {
      if (!sec || !Array.isArray(sec.bars)) continue;
      const times = Number.isInteger(sec.repeat) && sec.repeat > 1 ? sec.repeat : 1;
      for (let r = 0; r < times; r++) {
        if (Array.isArray(sec.melody)) lead.push(...leadNotes(sec.melody, capo, bar * beatsPerBar));
        bar += sec.bars.length;
      }
    }
  } else if (Array.isArray(chart.melody)) {
    lead.push(...leadNotes(chart.melody, capo, 0));
  }
  flat.forEach((item, barIndex) => {
    const { chords, pattern: own } = readBar(item.entry);
    if (!chords.length) return;
    const pattern = own || item.pattern || defaultPattern;
    const slots = pattern.length;
    const slotDur = beatsPerBar / slots;
    for (let s = 0; s < slots; s++) {
      const ch = pattern[s];
      if (ch === '-') continue;
      let ring = 1;
      while (s + ring < slots && pattern[s + ring] === '-') ring++;
      events.push({
        t: round(barIndex * beatsPerBar + s * slotDur),
        dur: round(ring * slotDur),
        bar: barIndex,
        type: 'strum',
        chord: chords[Math.min(chords.length - 1, Math.floor((s * chords.length) / slots))],
        dir: ch === 'U' ? 'U' : 'D',
        muted: ch === 'x',
      });
    }
  });
  const length = flat.length * beatsPerBar;
  const extras = {};
  if (hasSections(chart) || barInfo.some((b) => b.lyric)) extras.barInfo = barInfo;
  if (lead.length) extras.lead = lead.filter((n) => n.t < length - 1e-9);
  return { events, length, extras };
}

function expandNotes(chart, beatsPerBar, capo) {
  const events = [];
  let t = 0;
  for (const n of Array.isArray(chart.notes) ? chart.notes : []) {
    if (!Array.isArray(n)) continue;
    if (n[0] === 'r') {
      t = round(t + (Number(n[1]) || 0));
      continue;
    }
    const [string, fret, beats] = n;
    const dur = Number(beats) || 0;
    events.push({
      t,
      dur: round(dur),
      bar: Math.floor(t / beatsPerBar + 1e-9),
      type: 'note',
      string,
      fret,
      midi: fretToMidi(string, fret, capo),
    });
    t = round(t + dur);
  }
  return { events, length: Math.max(beatsPerBar, Math.ceil(t / beatsPerBar - 1e-9) * beatsPerBar) };
}

function expandEvents(chart, beatsPerBar, capo) {
  let end = 0;
  const events = (Array.isArray(chart.events) ? chart.events : []).map((src) => {
    const { i: _ignored, ...e } = src;
    const t = round(Number(e.t) || 0);
    const dur = round(Number(e.dur) || 0);
    end = Math.max(end, t + dur);
    const out = { ...e, t, dur, bar: Math.floor(t / beatsPerBar + 1e-9) };
    if (e.type === 'note') out.midi = fretToMidi(e.string, e.fret, capo);
    if (e.type === 'strum') {
      out.dir = e.dir === 'U' ? 'U' : 'D';
      out.muted = Boolean(e.muted);
    }
    return out;
  });
  const natural = Math.max(beatsPerBar, Math.ceil(end / beatsPerBar - 1e-9) * beatsPerBar);
  const length = Number.isFinite(chart.totalBeats) && chart.totalBeats >= end ? chart.totalBeats : natural;
  return { events, length };
}

/**
 * Expand a compact chart into the normalized form. Idempotent: a chart that is already normalized is
 * returned as-is. Never throws on a chart that passes validateChart().
 */
export function expandChart(chart) {
  if (chart && chart.normalized === true && Array.isArray(chart.events)) return chart;
  const src = chart || {};
  const kind = KINDS.includes(src.kind) ? src.kind : Array.isArray(src.notes) ? 'notes' : Array.isArray(src.events) ? 'events' : 'chords';
  const bpm = Number.isFinite(src.bpm) && src.bpm > 0 ? src.bpm : 80;
  const beatsPerBar = Number.isInteger(src.beatsPerBar) && src.beatsPerBar > 0 ? src.beatsPerBar : 4;
  const capo = Number.isInteger(src.capo) && src.capo > 0 ? src.capo : 0;
  const repeat = Number.isInteger(src.repeat) && src.repeat > 1 ? src.repeat : 1;

  const once =
    kind === 'notes' ? expandNotes(src, beatsPerBar, capo)
      : kind === 'events' ? expandEvents(src, beatsPerBar, capo)
        : expandChords(src, beatsPerBar, capo);

  const barsPerPass = Math.round(once.length / beatsPerBar);
  const all = [];
  for (let r = 0; r < repeat; r++) {
    for (const e of once.events) {
      all.push(r === 0 ? e : { ...e, t: round(e.t + r * once.length), bar: e.bar + r * barsPerPass });
    }
  }
  all.sort((a, b) => a.t - b.t || (b.string || 0) - (a.string || 0));
  const events = all.map((e, i) => ({ i, ...e }));

  const chordsUsed = [];
  for (const e of events) {
    if (e.type === 'strum' && e.chord && !chordsUsed.includes(e.chord)) chordsUsed.push(e.chord);
  }

  const extras = {};
  if (once.extras && once.extras.barInfo) {
    extras.barInfo = [];
    for (let r = 0; r < repeat; r++) extras.barInfo.push(...once.extras.barInfo);
  }
  if (once.extras && once.extras.lead) {
    extras.lead = [];
    for (let r = 0; r < repeat; r++) for (const n of once.extras.lead) extras.lead.push(r === 0 ? n : { ...n, t: round(n.t + r * once.length) });
  }

  return {
    ...src,
    kind,
    bpm,
    beatsPerBar,
    capo,
    repeat,
    totalBeats: round(once.length * repeat),
    events,
    chordsUsed,
    ...extras,
    normalized: true,
  };
}

function validateEvents(events, problems, label) {
  if (!Array.isArray(events) || events.length === 0) {
    problems.push(`${label} must be a non-empty array`);
    return;
  }
  events.forEach((e, idx) => {
    const at = `${label}[${idx}]`;
    if (!e || typeof e !== 'object') return problems.push(`${at} must be an object`);
    if (!Number.isFinite(e.t) || e.t < 0) problems.push(`${at}.t must be a number of beats >= 0`);
    if (!Number.isFinite(e.dur) || e.dur <= 0) problems.push(`${at}.dur must be a number of beats > 0`);
    if (e.type === 'note') {
      if (!Number.isInteger(e.string) || e.string < 1 || e.string > 6) problems.push(`${at}.string must be 1..6`);
      if (!Number.isInteger(e.fret) || e.fret < 0 || e.fret > 24) problems.push(`${at}.fret must be 0..24`);
    } else if (e.type === 'strum') {
      if (!getChord(e.chord)) problems.push(`${at}.chord "${e.chord}" is not in the chord database`);
      if (e.dir !== undefined && e.dir !== 'D' && e.dir !== 'U') problems.push(`${at}.dir must be 'D' or 'U'`);
    } else {
      problems.push(`${at}.type must be 'note' or 'strum'`);
    }
  });
}

function validateMelody(melody, label, problems) {
  if (!Array.isArray(melody) || melody.length === 0) return problems.push(`${label} must be a non-empty array of [string, fret, beats] and ['r', beats]`);
  melody.forEach((n, idx) => {
    const at = `${label}[${idx}]`;
    if (!Array.isArray(n)) return problems.push(`${at} must be [string, fret, beats] or ['r', beats]`);
    if (n[0] === 'r') {
      if (!Number.isFinite(n[1]) || n[1] <= 0) problems.push(`${at} rest needs beats > 0`);
      return;
    }
    const [string, fret, beats] = n;
    if (!Number.isInteger(string) || string < 1 || string > 6) problems.push(`${at}: string must be 1..6`);
    if (!Number.isInteger(fret) || fret < 0 || fret > 24) problems.push(`${at}: fret must be 0..24`);
    if (!Number.isFinite(beats) || beats <= 0) problems.push(`${at}: beats must be > 0`);
  });
  return undefined;
}

/** Human-readable problems with a chart (compact or normalized). An empty array means the chart is valid. */
export function validateChart(chart) {
  const problems = [];
  if (!chart || typeof chart !== 'object' || Array.isArray(chart)) return ['chart must be an object'];

  if (typeof chart.id !== 'string' || !chart.id.trim()) problems.push('id must be a non-empty string');
  if (typeof chart.title !== 'string' || !chart.title.trim()) problems.push('title must be a non-empty string');
  if (chart.bpm !== undefined && (!Number.isFinite(chart.bpm) || chart.bpm < 30 || chart.bpm > 300)) {
    problems.push('bpm must be a number between 30 and 300');
  }
  if (chart.beatsPerBar !== undefined && (!Number.isInteger(chart.beatsPerBar) || chart.beatsPerBar < 1 || chart.beatsPerBar > 12)) {
    problems.push('beatsPerBar must be a whole number between 1 and 12');
  }
  if (chart.capo !== undefined && (!Number.isInteger(chart.capo) || chart.capo < 0 || chart.capo > 12)) {
    problems.push('capo must be a whole number between 0 and 12');
  }
  if (chart.repeat !== undefined && (!Number.isInteger(chart.repeat) || chart.repeat < 1 || chart.repeat > 64)) {
    problems.push('repeat must be a whole number between 1 and 64');
  }
  if (!KINDS.includes(chart.kind)) {
    problems.push(`kind must be one of ${KINDS.join(', ')}`);
    return problems;
  }

  if (chart.normalized === true) {
    validateEvents(chart.events, problems, 'events');
    return problems;
  }

  const beatsPerBar = Number.isInteger(chart.beatsPerBar) && chart.beatsPerBar > 0 ? chart.beatsPerBar : 4;

  if (chart.kind === 'chords') {
    const checkPattern = (pattern, label) => {
      if (typeof pattern !== 'string' || !pattern.length) return problems.push(`${label} must be a non-empty string`);
      if (!PATTERN_RE.test(pattern)) problems.push(`${label} "${pattern}" may only contain D, U, x and -`);
      else if (!/[DUx]/.test(pattern)) problems.push(`${label} "${pattern}" has no strums in it`);
      if (pattern.length > 32) problems.push(`${label} is longer than 32 slots`);
    };
    if (chart.pattern !== undefined) checkPattern(chart.pattern, 'pattern');
    const defaultSlots = typeof chart.pattern === 'string' && chart.pattern.length ? chart.pattern.length : beatsPerBar;

    const sectioned = hasSections(chart);
    if (chart.sections !== undefined && !sectioned) problems.push('sections must be a non-empty array');
    if (sectioned) {
      chart.sections.forEach((sec, k) => {
        const at = `sections[${k}]`;
        if (!sec || typeof sec !== 'object') return problems.push(`${at} must be an object`);
        if (typeof sec.name !== 'string' || !sec.name.trim()) problems.push(`${at} needs a name such as "Verse" or "Chorus"`);
        if (!Array.isArray(sec.bars) || sec.bars.length === 0) problems.push(`${at}.bars must be a non-empty array`);
        if (sec.pattern !== undefined) checkPattern(sec.pattern, `${at}.pattern`);
        if (sec.repeat !== undefined && (!Number.isInteger(sec.repeat) || sec.repeat < 1 || sec.repeat > 16)) problems.push(`${at}.repeat must be a whole number between 1 and 16`);
        if (sec.lyrics !== undefined && (!Array.isArray(sec.lyrics) || sec.lyrics.length > (Array.isArray(sec.bars) ? sec.bars.length : 0))) {
          problems.push(`${at}.lyrics must be an array with at most one entry per bar`);
        }
        if (sec.melody !== undefined) {
          validateMelody(sec.melody, `${at}.melody`, problems);
          const beats = Array.isArray(sec.melody) ? sec.melody.reduce((sum, n) => sum + (Array.isArray(n) ? Number(n[0] === 'r' ? n[1] : n[2]) || 0 : 0), 0) : 0;
          const room = (Array.isArray(sec.bars) ? sec.bars.length : 0) * beatsPerBar;
          if (beats > room + 1e-6) problems.push(`${at}.melody is ${beats} beats long but the section only has ${room}`);
        }
      });
    } else if (chart.melody !== undefined) {
      validateMelody(chart.melody, 'melody', problems);
    }
    if (chart.lyrics !== undefined && !Array.isArray(chart.lyrics)) problems.push('lyrics must be an array (one entry per bar)');
    const flat = flattenBars(chart);
    if (!sectioned && (!Array.isArray(chart.bars) || chart.bars.length === 0)) {
      problems.push('bars must be a non-empty array');
    } else {
      let anyChord = false;
      flat.forEach((item, idx) => {
        const bar = item.entry;
        const at = sectioned ? `bar ${idx + 1}${item.section ? ` (${item.section})` : ''}` : `bars[${idx}]`;
        if (isSilentBar(bar)) return;
        const isObject = typeof bar === 'object' && !Array.isArray(bar);
        if (typeof bar !== 'string' && !Array.isArray(bar) && !isObject) {
          return problems.push(`${at} must be a chord name, an array of chord names, or { chords, pattern }`);
        }
        const { chords, pattern } = readBar(bar);
        if (isObject && bar.pattern !== undefined) checkPattern(bar.pattern, `${at}.pattern`);
        if (!chords.length) return problems.push(`${at} has no chords`);
        anyChord = true;
        const slots = pattern ? pattern.length : item.pattern ? item.pattern.length : defaultSlots;
        if (chords.length > slots) problems.push(`${at} has ${chords.length} chords but the pattern only has ${slots} slots`);
        for (const name of chords) {
          if (!getChord(name)) problems.push(`${at}: chord "${name}" is not in the chord database`);
        }
      });
      if (!anyChord) problems.push('bars contains no chords at all');
    }
  } else if (chart.kind === 'notes') {
    if (!Array.isArray(chart.notes) || chart.notes.length === 0) {
      problems.push('notes must be a non-empty array');
    } else {
      let anyNote = false;
      chart.notes.forEach((n, idx) => {
        const at = `notes[${idx}]`;
        if (!Array.isArray(n)) return problems.push(`${at} must be [string, fret, beats] or ['r', beats]`);
        if (n[0] === 'r') {
          if (n.length !== 2 || !Number.isFinite(n[1]) || n[1] <= 0) problems.push(`${at} rest must be ['r', beats] with beats > 0`);
          return;
        }
        if (n.length !== 3) return problems.push(`${at} must be [string, fret, beats]`);
        const [string, fret, beats] = n;
        if (!Number.isInteger(string) || string < 1 || string > 6) problems.push(`${at}: string must be 1..6`);
        if (!Number.isInteger(fret) || fret < 0 || fret > 24) problems.push(`${at}: fret must be 0..24`);
        if (!Number.isFinite(beats) || beats <= 0) problems.push(`${at}: beats must be > 0`);
        anyNote = true;
      });
      if (!anyNote) problems.push('notes contains only rests');
    }
  } else {
    validateEvents(chart.events, problems, 'events');
    if (chart.totalBeats !== undefined && (!Number.isFinite(chart.totalBeats) || chart.totalBeats <= 0)) {
      problems.push('totalBeats must be a number > 0');
    }
  }
  return problems;
}
