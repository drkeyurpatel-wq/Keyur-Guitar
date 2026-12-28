// game/scoring.js — pure judging, scoring and feedback. No DOM, no audio: everything here runs in node.
//
//   judgeTiming(deltaSec)                  how close to the beat an attack was
//   createTally()                          running score / streak / accuracy while a session plays
//   summarize(chart, results, options)     the end-of-song report: stars, tendency, weak spots, tips
//   describeHeard(event, heard, options)   one gentle sentence for "that was not the note / chord I expected"
//   hardSection(chart, results)            the bars where most slips happened
//   sectionChart(chart, fromBar, toBar)    a playable chart of just those bars
//
// Honesty rules (docs/ARCHITECTURE.md): single notes are judged with confidence, chords are an approximation
// and per-string remarks are hints. The wording produced here always says "sounds", "check", "might".

import { expandChart } from '../core/chart.js';
import { STRING_NAMES, fretToMidi, getChord, midiToName } from '../core/music.js';

/** Timing windows in seconds either side of the beat. */
export const WINDOWS = { perfect: 0.08, good: 0.16, max: 0.25 };

/** Results that count as "you played it". */
export const HIT_RESULTS = ['perfect', 'good', 'early', 'late'];

/** Points per result before the streak multiplier. */
export const POINTS = { perfect: 100, good: 70, early: 40, late: 40, wrong: 0, miss: 0 };

/** Accuracy at which each star is earned. */
export const STAR_THRESHOLDS = [0.6, 0.8, 0.93];

const ACCURACY_WEIGHT = { perfect: 1, good: 0.85, early: 0.6, late: 0.6, wrong: 0, miss: 0 };
// A strum that landed in time but did not sound like the chord earns nothing towards accuracy, stars or a
// pass: otherwise strumming anything in time is worth a quarter of the marks, and never changing chord in
// a two-chord song passes. Its timing was real, though, and still counts in the timing report.

/** A steady offset this large, this evenly held, looks like sound delay in the device rather than playing. */
export const DEVICE_DELAY = { minMs: 50, maxSpreadMs: 30, minNotes: 8 };

const ORDINALS = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];

export function isHit(result) {
  return HIT_RESULTS.includes(result);
}

/** 'perfect' | 'good' | 'early' | 'late' | 'miss' for an attack deltaSec away from its beat (+ = late). */
export function judgeTiming(deltaSec) {
  if (!Number.isFinite(deltaSec)) return 'miss';
  const a = Math.abs(deltaSec);
  if (a <= WINDOWS.perfect + 1e-9) return 'perfect';
  if (a <= WINDOWS.good + 1e-9) return 'good';
  if (a <= WINDOWS.max + 1e-9) return deltaSec < 0 ? 'early' : 'late';
  return 'miss';
}

/**
 * Did the microphone hear the app's own clicks? clicks = when each click was heard (seconds), onsets = the
 * attacks the microphone reported, on the same clock.
 *
 * The speaker answers every click after the same delay (its own latency plus the room; up to a few hundred
 * milliseconds on Bluetooth). A learner tapping or strumming along with the count-in lands a little
 * differently every time. So: the first attack after (nearly) every click, all within `spread` seconds of
 * their average delay.   → { bleed, delay (seconds, when bleed) }
 */
export function clickBleed(clicks, onsets, { reach = 0.45, spread = 0.012, share = 0.75 } = {}) {
  if (!Array.isArray(clicks) || clicks.length < 2 || !Array.isArray(onsets)) return { bleed: false, delay: 0 };
  const delays = [];
  for (const c of clicks) {
    const first = onsets.find((o) => o - c >= -0.05 && o - c <= reach);
    if (first !== undefined) delays.push(first - c);
  }
  if (delays.length < Math.max(2, Math.ceil(clicks.length * share))) return { bleed: false, delay: 0 };
  const mean = delays.reduce((x, y) => x + y, 0) / delays.length;
  const deviation = Math.sqrt(delays.reduce((x, y) => x + (y - mean) * (y - mean), 0) / delays.length);
  return deviation <= spread ? { bleed: true, delay: mean } : { bleed: false, delay: 0 };
}

/** ×1 … ×4: one step up for every 10 hits in a row. */
export function streakMultiplier(streak) {
  return 1 + Math.min(3, Math.floor(Math.max(0, streak) / 10));
}

function weightOf(result) {
  return ACCURACY_WEIGHT[result] ?? 0;
}

/**
 * Running totals for the live HUD. add(result, event) → snapshot.
 * snapshot = { score, streak, maxStreak, multiplier, judged, hits, accuracy /* of what was judged so far *\/ }
 */
export function createTally() {
  let score = 0;
  let streak = 0;
  let maxStreak = 0;
  let judged = 0;
  let hits = 0;
  let weight = 0;
  const snapshot = () => ({
    score,
    streak,
    maxStreak,
    multiplier: streakMultiplier(streak),
    judged,
    hits,
    accuracy: judged ? weight / judged : 0,
  });
  return {
    add(result, event) {
      judged++;
      weight += weightOf(result, event);
      if (isHit(result)) {
        hits++;
        score += (POINTS[result] || 0) * streakMultiplier(streak);
        streak++;
        if (streak > maxStreak) maxStreak = streak;
      } else {
        streak = 0;
      }
      return snapshot();
    },
    snapshot,
  };
}

// ------------------------------------------------------------------------------------------ wording

/** 'A' for 57, 'C#' for 61 — note name without the octave. */
export function noteLabel(midi) {
  return midiToName(Math.round(midi)).replace(/-?\d+$/, '');
}

/** "the 6th string (low E)" */
export function stringLabel(string) {
  const name = STRING_NAMES[6 - string];
  const pretty = string === 6 ? 'low E' : string === 1 ? 'high E' : name;
  return `the ${ORDINALS[string]} string (${pretty})`;
}

/** "the B string" */
export function shortStringLabel(string) {
  const pretty = string === 6 ? 'low E' : string === 1 ? 'high E' : STRING_NAMES[6 - string];
  return `the ${pretty} string`;
}

/** "the open 3rd string (G)" / "fret 2 on the 3rd string (G)" */
export function positionLabel(string, fret) {
  return fret === 0 ? `the open ${stringLabel(string).replace(/^the /, '')}` : `fret ${fret} on ${stringLabel(string)}`;
}

function chordDisplay(name) {
  return String(name || '').replace(/_.*$/, '');
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function listWords(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** One hint for a string of a chord shape that sounded quiet. */
export function quietStringHint(chordName, string) {
  const shape = getChord(chordName);
  const label = shortStringLabel(string);
  if (!shape) return `${label} sounds quiet — check nothing is resting on it.`;
  const idx = 6 - string;
  const fret = shape.frets[idx];
  const finger = shape.fingers ? shape.fingers[idx] : 0;
  if (fret === 0) {
    return `${label} should ring open but sounds quiet — check a neighbouring finger isn't leaning on it; arch your fingers a little more.`;
  }
  if (finger > 0) {
    return `${label} sounds quiet — press finger ${finger} down right behind fret ${fret}, on its tip, and check no other finger touches that string.`;
  }
  return `${label} sounds quiet — check it is pressed firmly just behind fret ${fret}.`;
}

/**
 * A gentle sentence for "I heard something else".
 *   note events:  heard = { midi }
 *   strum events: heard = { name /* best-fitting chord *\/, quietStrings?: number[] }
 * options: { capo = 0 }.  → { text, short }
 */
export function describeHeard(event, heard = {}, { capo = 0 } = {}) {
  if (!event) return { text: '', short: '' };
  if (event.type === 'strum') {
    const want = chordDisplay(event.chord);
    const got = heard.name ? chordDisplay(heard.name) : null;
    const quiet = Array.isArray(heard.quietStrings) ? heard.quietStrings : [];
    let text;
    if (got && got !== want) {
      text = `That sounded closer to ${got} than ${want}. Check each finger against the ${want} diagram, then strum again.`;
    } else {
      text = `That didn't quite sound like ${want} yet. Press each fingertip close to its fret and strum all the strings of the chord.`;
    }
    if (quiet.length) text += ` Hint: ${quietStringHint(event.chord, quiet[0])}`;
    return { text, short: got && got !== want ? `Heard ${got}, want ${want}` : `Not quite ${want}` };
  }

  const wantMidi = event.midi;
  const gotMidi = Math.round(heard.midi);
  if (!Number.isFinite(gotMidi) || !Number.isFinite(wantMidi)) return { text: '', short: '' };
  const want = noteLabel(wantMidi);
  const got = noteLabel(gotMidi);
  const target = positionLabel(event.string, event.fret);
  const d = gotMidi - wantMidi;
  const short = `Heard ${got}, want ${want}`;
  if (d === 0) return { text: '', short: '' };

  if (Math.abs(d) === 12 || Math.abs(d) === 24) {
    return {
      text: `I heard ${got} too, but an octave ${d > 0 ? 'higher' : 'lower'} — you want ${target}.`,
      short,
    };
  }
  // The same fret on a neighbouring string is the most common slip.
  for (const [other, word] of [[event.string + 1, 'thicker'], [event.string - 1, 'thinner']]) {
    if (other < 1 || other > 6) continue;
    if (fretToMidi(other, event.fret, capo) === gotMidi) {
      return {
        text: `I heard ${got}, you want ${want} — that sounded like the next string over (the ${word} one). You want ${target}.`,
        short,
      };
    }
  }
  // Right string, wrong fret.
  const playedFret = event.fret + d;
  if (playedFret >= 0 && Math.abs(d) <= 5) {
    const dir = d > 0 ? 'lower' : 'higher';
    const where = d > 0 ? 'towards the headstock' : 'towards the body';
    return {
      text: `I heard ${got}, you want ${want} — ${plural(Math.abs(d), 'fret')} ${dir} (${where}). You want ${target}.`,
      short,
    };
  }
  // An open string that is not the one wanted.
  for (let s = 1; s <= 6; s++) {
    if (s !== event.string && fretToMidi(s, 0, capo) === gotMidi) {
      return { text: `I heard ${shortStringLabel(s)} ringing open (${got}), you want ${want} — that's ${target}.`, short };
    }
  }
  return {
    text: `I heard ${got}, you want ${want} — that was ${d > 0 ? 'higher' : 'lower'} than the note. You want ${target}.`,
    short,
  };
}

// ------------------------------------------------------------------------------------------ sections

/**
 * A playable chart made of bars fromBar..toBar (0-based, inclusive) of another chart.
 * The result is normalized and carries `section: { of, fromBar, toBar }`.
 */
export function sectionChart(chart, fromBar, toBar) {
  const full = expandChart(chart);
  const bpb = full.beatsPerBar;
  const lastBar = Math.max(0, Math.ceil(full.totalBeats / bpb - 1e-9) - 1);
  const a = Math.max(0, Math.min(lastBar, Math.floor(Number(fromBar) || 0)));
  const b = Math.max(a, Math.min(lastBar, Math.floor(Number.isFinite(toBar) ? toBar : a)));
  const startBeat = a * bpb;
  const endBeat = (b + 1) * bpb;
  const events = full.events
    .filter((e) => e.t >= startBeat - 1e-9 && e.t < endBeat - 1e-9)
    .map(({ i: _i, bar: _bar, ...e }) => ({ ...e, t: Math.round((e.t - startBeat) * 1e6) / 1e6 }));
  if (!events.length) return null;
  const {
    events: _events, normalized: _n, bars: _bars, notes: _notes, pattern: _pattern, repeat: _repeat, chordsUsed: _c,
    sections: _sections, lyrics: _lyrics, melody: _melody, barInfo, lead, ...meta
  } = full;
  const extras = {};
  if (Array.isArray(barInfo)) extras.barInfo = barInfo.slice(a, b + 1);
  if (Array.isArray(lead)) {
    extras.lead = lead.filter((n) => n.t >= startBeat - 1e-9 && n.t < endBeat - 1e-9).map((n) => ({ ...n, t: Math.round((n.t - startBeat) * 1e6) / 1e6 }));
  }
  return expandChart({
    ...meta,
    ...extras,
    id: `${full.id}~bars-${a + 1}-${b + 1}`,
    title: a === b ? `${full.title} — bar ${a + 1}` : `${full.title} — bars ${a + 1}–${b + 1}`,
    kind: 'events',
    events,
    totalBeats: endBeat - startBeat,
    section: { of: full.id, fromBar: a, toBar: b },
  });
}

/**
 * The stretch of bars where most went wrong. → { fromBar, toBar, slips, whole } or null when the chart was
 * played cleanly. `bars` is the length of the stretch (default 4, or 2 for long bars).
 */
export function hardSection(chart, results, { bars } = {}) {
  const full = expandChart(chart);
  const bpb = full.beatsPerBar;
  const barCount = Math.max(1, Math.ceil(full.totalBeats / bpb - 1e-9));
  const span = Math.max(1, Math.min(barCount, bars || (bpb >= 6 ? 2 : 4)));
  const byIndex = new Map((results || []).map((r) => [r.i, r]));
  const slips = new Array(barCount).fill(0);
  for (const e of full.events) {
    const r = byIndex.get(e.i);
    const lost = 1 - weightOf(r ? r.result : 'miss', e);
    if (e.bar >= 0 && e.bar < barCount) slips[e.bar] += lost;
  }
  let best = 0;
  let bestSum = -1;
  let sum = 0;
  for (let i = 0; i < barCount; i++) {
    sum += slips[i];
    if (i >= span) sum -= slips[i - span];
    if (i >= span - 1 && sum > bestSum + 1e-9) {
      bestSum = sum;
      best = i - span + 1;
    }
  }
  if (bestSum < 0.99) return null;
  return { fromBar: best, toBar: best + span - 1, slips: Math.round(bestSum * 100) / 100, whole: span >= barCount };
}

// ------------------------------------------------------------------------------------------ summary

function median(values) {
  if (!values.length) return 0;
  const s = [...values].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * The end-of-song report.
 *
 *   results   [{ i, result, delta?, detail? }] — one per judged event; events with no entry count as a miss.
 *             detail may carry { heard, heardMidi, quietStrings:number[], attempts }.
 *   options   { mode = 'tempo', speed = 1, passAccuracy,
 *               strays: seconds between each attack that fell outside every timing window and its nearest step }
 *
 * → { accuracy 0..1, score, stars 0..3, maxStreak, counts, total, hits, timingBias (avg sec, + = late),
 *     tendency 'rushing'|'dragging'|'steady'|null,
 *     deviceDelay { ms, spreadMs, outside? } | null   a large, very even offset: the device, not the player
 *                 (outside: so large that the attacks missed their timing windows altogether),
 *     firstTime   steps played right with no wrong attempt first,
 *     checks { chord, timingOnly }   accepted strums that were chord-checked / judged on timing alone,
 *     weakChords, weakChanges, weakStrings, tips,
 *     section (see hardSection), starCap, mode, speed, passed? }
 */
export function summarize(chart, results = [], { mode = 'tempo', speed = 1, passAccuracy, strays = null } = {}) {
  const full = expandChart(chart);
  const events = full.events;
  const byIndex = new Map();
  for (const r of results || []) if (r && Number.isInteger(r.i)) byIndex.set(r.i, r);

  const counts = { perfect: 0, good: 0, early: 0, late: 0, wrong: 0, miss: 0 };
  const tally = createTally();
  const deltas = [];
  let weight = 0;

  const chordStats = new Map(); // chord → { total, lost, quiet: Map<string, n> }
  const changeStats = new Map(); // 'from>to' → { from, to, total, bad }
  const stringStats = new Map(); // string → { total, bad }
  const confusions = new Map(); // 'want>heard' → n
  let prevChord = null;
  let noteEvents = 0;
  let strumEvents = 0;
  let wrongNotes = 0;
  let firstTime = 0; // played right with no wrong attempt before it
  const checks = { chord: 0, timingOnly: 0 }; // strums accepted after a chord check / on their timing alone

  for (const e of events) {
    const r = byIndex.get(e.i);
    const result = r && counts[r.result] !== undefined ? r.result : 'miss';
    const detail = (r && r.detail) || {};
    counts[result]++;
    tally.add(result, e);
    const w = weightOf(result, e);
    weight += w;
    // Timing is timing, whatever the chord sounded like.
    if (r && Number.isFinite(r.delta) && (isHit(result) || (result === 'wrong' && e.type === 'strum'))) deltas.push(r.delta);
    if (isHit(result) && !((detail.attempts || 0) > 0)) firstTime++;
    if (e.type === 'strum' && isHit(result)) {
      if (e.muted || detail.timingOnly) checks.timingOnly++;
      else checks.chord++;
    }

    if (e.type === 'strum') {
      strumEvents++;
      if (!e.muted) {
        let cs = chordStats.get(e.chord);
        if (!cs) chordStats.set(e.chord, (cs = { total: 0, lost: 0, wrong: 0, quiet: new Map() }));
        cs.total++;
        cs.lost += 1 - w;
        if (result === 'wrong') cs.wrong++;
        for (const s of detail.quietStrings || []) cs.quiet.set(s, (cs.quiet.get(s) || 0) + 1);
        if (result === 'wrong' && detail.heard && chordDisplay(detail.heard) !== chordDisplay(e.chord)) {
          const key = `${e.chord}>${detail.heard}`;
          confusions.set(key, (confusions.get(key) || 0) + 1);
        }
      }
      if (prevChord !== null && e.chord !== prevChord) {
        const key = `${prevChord}>${e.chord}`;
        let ch = changeStats.get(key);
        if (!ch) changeStats.set(key, (ch = { from: prevChord, to: e.chord, total: 0, bad: 0 }));
        ch.total++;
        if (result === 'miss' || result === 'wrong' || result === 'late' || (detail.attempts || 0) > 0) ch.bad++;
      }
      prevChord = e.chord;
    } else {
      noteEvents++;
      let ss = stringStats.get(e.string);
      if (!ss) stringStats.set(e.string, (ss = { total: 0, bad: 0 }));
      ss.total++;
      if (!isHit(result) || (detail.attempts || 0) > 0) ss.bad++;
      if (result === 'wrong') wrongNotes++;
    }
  }

  const total = events.length;
  const accuracy = total ? weight / total : 0;
  const snap = tally.snapshot();
  const hits = snap.hits;

  // Stars: the third one is for the real thing — in time, at (nearly) full speed.
  const starCap = mode === 'tempo' && speed >= 0.9 ? 3 : 2;
  let stars = 0;
  for (const t of STAR_THRESHOLDS) if (accuracy >= t - 1e-9) stars++;
  stars = Math.min(stars, starCap);

  // Timing tendency (only meaningful when the clock was running).
  let timingBias = 0;
  let tendency = null;
  let deviceDelay = null;
  if (mode === 'tempo' && deltas.length >= 4) {
    timingBias = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    const mid = median(deltas);
    if (timingBias < -0.035 && mid < -0.02) tendency = 'rushing';
    else if (timingBias > 0.035 && mid > 0.02) tendency = 'dragging';
    else tendency = 'steady';
    // Nobody is late by the same 150 ms on every single note. An offset that large and that even is the
    // device: sound that reaches the ears late (Bluetooth), or a timing-delay setting that is off.
    const spread = 1.4826 * median(deltas.map((d) => Math.abs(d - mid)));
    if (deltas.length >= DEVICE_DELAY.minNotes && Math.abs(mid) * 1000 >= DEVICE_DELAY.minMs && spread * 1000 <= DEVICE_DELAY.maxSpreadMs) {
      deviceDelay = { ms: Math.round(mid * 1000), spreadMs: Math.round(spread * 1000) };
    }
  }
  // The same, when the delay is so long that nearly every attack fell outside its timing window: the
  // attacks were heard, all the same distance from the steps they belonged to.
  if (mode === 'tempo' && !deviceDelay && Array.isArray(strays) && strays.length >= Math.max(DEVICE_DELAY.minNotes, events.length * 0.5)) {
    const mid = median(strays);
    const spread = 1.4826 * median(strays.map((d) => Math.abs(d - mid)));
    if (Math.abs(mid) > WINDOWS.max && spread * 1000 <= DEVICE_DELAY.maxSpreadMs) {
      deviceDelay = { ms: Math.round(mid * 1000), spreadMs: Math.round(spread * 1000), outside: true };
    }
  }

  const weakChords = [...chordStats.entries()]
    .filter(([, s]) => s.total >= 2 && s.lost / s.total >= 0.35)
    .sort((a, b) => b[1].lost / b[1].total - a[1].lost / a[1].total || b[1].lost - a[1].lost)
    .slice(0, 3)
    .map(([name]) => name);

  const weakChanges = [...changeStats.values()]
    .filter((c) => c.bad >= 1 && c.bad / c.total >= 0.4)
    .sort((a, b) => b.bad - a.bad || b.bad / b.total - a.bad / a.total)
    .slice(0, 3)
    .map((c) => [c.from, c.to]);

  // Strings: for melodies, the strings whose notes slipped most; for chords, strings that kept sounding quiet.
  const quietTotals = new Map();
  const quietByChord = [];
  for (const [name, s] of chordStats) {
    for (const [string, n] of s.quiet) {
      if (n >= 2 && n / s.total >= 0.3) {
        quietTotals.set(string, (quietTotals.get(string) || 0) + n);
        quietByChord.push({ chord: name, string, n });
      }
    }
  }
  quietByChord.sort((a, b) => b.n - a.n);
  const weakNoteStrings = [...stringStats.entries()]
    .filter(([, s]) => s.total >= 2 && s.bad >= 2 && s.bad / s.total >= 0.4)
    .sort((a, b) => b[1].bad / b[1].total - a[1].bad / a[1].total)
    .map(([string]) => string);
  const weakStrings = [...new Set([...weakNoteStrings, ...[...quietTotals.keys()].sort((a, b) => quietTotals.get(b) - quietTotals.get(a))])].slice(0, 3);

  const section = hardSection(full, results);

  // ---- tips: at most four, the most useful first, always concrete and kind.
  const tips = [];
  const push = (text) => {
    if (text && tips.length < 4 && !tips.includes(text)) tips.push(text);
  };
  const missShare = total ? counts.miss / total : 0;
  const slower = Math.max(50, Math.round((speed * 100 - 20) / 5) * 5);

  if (deviceDelay && deviceDelay.outside) {
    push(
      `I heard you play, but everything arrived about ${Math.abs(deviceDelay.ms)} ms ${deviceDelay.ms > 0 ? 'after' : 'before'} the beat, by almost exactly the same amount each time — too far off to count. That evenness means sound delay in the device (a Bluetooth speaker or headphones), not your playing. Use "Adjust for this delay" below, or measure it in Settings → Timing delay, then play it again.`
    );
  } else if (total && missShare >= 0.6) {
    push(
      "I didn't hear most of this one. Check the microphone is allowed and the guitar is within arm's length of your device, then play a little more firmly — a quiet room helps too."
    );
    push(
      mode === 'tempo'
        ? 'If it was simply too fast, switch to "Wait for me": the song stops at every step until you play it, so there is no rush.'
        : 'Take it one step at a time: look at the next note or chord, place your fingers, then play.'
    );
  } else {
    if (deviceDelay) {
      push(
        deviceDelay.ms > 0
          ? `Everything landed about ${deviceDelay.ms} ms after the beat, and by almost exactly the same amount each time. That evenness usually means the sound reaches you late (Bluetooth headphones and speakers do this), not that you are slow. Use "Adjust for this delay" below, or measure it in Settings → Timing delay, then play it again.`
          : `Everything landed about ${Math.abs(deviceDelay.ms)} ms before the beat, and by almost exactly the same amount each time. That evenness usually means the timing delay in Settings is set too high for this device, not that you are rushing. Use "Adjust for this delay" below, then play it again.`
      );
    } else if (tendency === 'rushing') {
      push(
        `You tend to arrive early — about ${Math.round(Math.abs(timingBias) * 1000)} ms ahead of the beat. Count out loud ("1 & 2 &") and let the beat come to you; switching the metronome on helps.`
      );
    } else if (tendency === 'dragging') {
      const late = `You tend to land a little late — about ${Math.round(timingBias * 1000)} ms behind the beat`;
      push(
        weakChanges.length
          ? `${late}, mostly around chord changes. Start moving your fingers during the last strum before the change, not after it.`
          : strumEvents > noteEvents
            ? `${late}. Keep your strumming hand swinging like a pendulum, even when you are unsure, and tap your foot.`
            : `${late}. Look one note ahead and get the finger over its fret early, so the pick only has to wait for the beat; tapping your foot helps.`
      );
    }
    if (weakChanges.length) {
      const [from, to] = weakChanges[0];
      push(
        `The change from ${chordDisplay(from)} to ${chordDisplay(to)} is where most slips happened. Practise just that pair for one minute (Tools → Chord changes): slow, clean changes first, speed comes by itself.`
      );
    }
    if (confusions.size) {
      const [key] = [...confusions.entries()].sort((a, b) => b[1] - a[1])[0];
      const [want, got] = key.split('>');
      push(
        `${chordDisplay(want)} sometimes sounded closer to ${chordDisplay(got)}. Compare the two diagrams — usually one finger is on the wrong string or fret.`
      );
    }
    if (quietByChord.length) {
      const q = quietByChord[0];
      push(`In ${chordDisplay(q.chord)}, ${quietStringHint(q.chord, q.string)}`);
    }
    if (weakChords.length && !weakChanges.some(([, to]) => to === weakChords[0]) && !quietByChord.some((q) => q.chord === weakChords[0])) {
      push(
        `${chordDisplay(weakChords[0])} was the least clear chord. Hold the shape and pick its strings one at a time; fix any that buzz or stay silent, then strum it again.`
      );
    }
    if (weakNoteStrings.length) {
      push(
        `Most slips were on ${listWords(weakNoteStrings.slice(0, 2).map(shortStringLabel))}. Before you play, say the string number out loud and glance at your picking hand — the eyes can go back to the screen once the pick is on the right string.`
      );
    }
    if (noteEvents && wrongNotes >= 2 && wrongNotes / noteEvents >= 0.15) {
      push('Several notes were the right rhythm but the wrong pitch. Check the fret numbers in the gems, and press just behind the fret so the note rings true.');
    }
    if (mode === 'tempo' && missShare >= 0.25) {
      push(
        speed > 0.55
          ? `Quite a few steps went by without a sound. Drop the speed to ${slower}% — playing it right slowly is the fastest way to play it right at full speed.`
          : 'Quite a few steps went by without a sound. Try "Wait for me" so the song waits while you find each one.'
      );
    }
    if (strumEvents > noteEvents && counts.early + counts.late >= Math.max(3, total * 0.3) && tendency === 'steady') {
      push('Your timing wandered a little both ways. Keep your strumming hand moving down-up in a steady swing the whole time, and only touch the strings when the pattern says so.');
    }
  }

  // Encouragement / next step.
  if (accuracy >= STAR_THRESHOLDS[2] - 1e-9) {
    if (mode === 'wait' && firstTime === total) push('Clean all the way through. You are ready for "Play" mode — same song, now in time with the beat.');
    else if (mode === 'wait') push('Nearly every step was right first time. Try "Play" mode next, at 70% speed.');
    else if (speed < 0.9) push(`That was clean at ${Math.round(speed * 100)}%. Nudge the speed up by 10% and go again; full speed earns the third star.`);
    else push('That was properly clean, in time, at full speed. Play it once more for fun, then move on to something new.');
  } else if (accuracy >= STAR_THRESHOLDS[1] - 1e-9) {
    if (mode === 'wait') push('Nearly every step was right first time. Try "Play" mode next, at 70% speed.');
    else if (section && !section.whole) push(`Solid. Bars ${section.fromBar + 1}–${section.toBar + 1} cost you the most — loop just those bars slowly a few times and the whole song will lift.`);
  } else if (tips.length < 2 && total) {
    if (section && !section.whole) push(`Bars ${section.fromBar + 1}–${section.toBar + 1} were the hardest part. Practise just those bars slowly before another full run.`);
    push(
      mode === 'tempo'
        ? `Slow it down to ${slower}% for the next run. Slow and correct beats fast and messy every time.`
        : 'Go through it once more today, then again tomorrow — fingers learn while you sleep.'
    );
  }
  if (tips.length < 2 && total) {
    push(
      hits === total
        ? 'Every single step was heard. Now listen to your own sound: are all the notes ringing as long as they should?'
        : 'Short, regular practice wins: five focused minutes on this today is worth more than half an hour next week.'
    );
    // Only mention what this chart actually asked for: no fretting advice on open strings, no chord
    // changes in a melody.
    const openOnly = !strumEvents && full.events.every((e) => e.type !== 'note' || e.fret === 0);
    push(
      openOnly
        ? 'Keep your shoulders loose and your picking hand relaxed — a small, light pluck rings longest.'
        : strumEvents
          ? 'Keep your shoulders loose and your fretting thumb relaxed behind the neck — tension is what makes changes slow.'
          : 'Keep your shoulders loose and your fretting thumb relaxed behind the neck — tension is what makes fingers slow.'
    );
  }

  const summary = {
    accuracy,
    score: snap.score,
    stars,
    starCap,
    maxStreak: snap.maxStreak,
    counts,
    total,
    hits,
    timingBias,
    tendency,
    deviceDelay,
    firstTime,
    checks,
    weakChords,
    weakChanges,
    weakStrings,
    tips: tips.slice(0, 4),
    section,
    mode,
    speed,
  };
  if (Number.isFinite(passAccuracy)) summary.passed = accuracy >= passAccuracy - 1e-9;
  return summary;
}
