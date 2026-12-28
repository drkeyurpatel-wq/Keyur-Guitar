// game/session.js — drives one chart against the listener: the clock, the count-in, the metronome and guide
// sound, and the judging of what the microphone hears. No DOM and no WebAudio in here: the listener, the
// synth and the clock are injected, so the whole thing runs in node with fakes (tests/session.test.js).
//
//   const session = createSession({ chart, listener, synth, mode, speed, guide, metronome, clock });
//   session.on('judge', ({ i, event, result, delta, detail, stats }) => …);
//   session.on('end', (summary) => …);
//   session.start();
//
// Modes
//   'tempo'   the clock runs; every event is judged inside its timing window (WINDOWS in scoring.js).
//   'wait'    the clock runs up to the next event and then waits there until the right note / chord is heard.
//             A wrong one produces a gentle 'heard' hint instead of a penalty.
//   'listen'  the app plays the chart with the synth; nothing is judged and no microphone is needed.
//
// Events
//   'countin' { n, total }        n = 1..total on each count-in beat, n = 0 when the count-in is over
//   'tick'    { beat }            after every update
//   'judge'   { i, event, result, delta, detail, stats }
//   'heard'   { i, event, text, short, heardMidi?, heard? }   "that was not it" (never a penalty by itself)
//   'wait'    { i, event }        wait mode: the clock has stopped at this event
//   'stuck'   { i, event }        wait mode: still waiting after a few seconds (offer "hear it" / "skip")
//   'notice'  { kind:'bleed', delay }  the microphone can hear the app's own clicks: metronome and guide are
//                                 muted (keepSound() undoes it: "that was me tapping along")
//             { kind:'noisy', rms }    the room is loud enough that soft strums may be missed
//   'state'   { state }           'idle' | 'countin' | 'playing' | 'waiting' | 'paused' | 'ended' | 'stopped'
//   'end'     summary             scoring.summarize(...) for judged modes, { mode:'listen', listened:true } otherwise
//
// The app's own sound must never be scored as the player's:
//   * In 'tempo' the guide sound only plays when the player says they are on headphones.
//   * During the first count-in the session checks whether the microphone hears the count-in clicks: an
//     attack the same few milliseconds after (nearly) every click is the speaker, a person tapping along
//     is never that regular. If it does, it mutes the metronome and the guide for the judged part.
//   * In 'wait' with the guide on, the wanted note/chord is demonstrated once the clock has waited two
//     seconds without an attempt; the session is deaf until that sound has finished unless the player is
//     on headphones, and afterwards the demonstrated pitch only counts when it comes with a fresh attack.
//
// Wait mode is never graded on speed ("take all the time you need"): a step that is right at the first
// attempt is 'perfect' however long it took, one wrong attempt first makes it 'good', more make it 'late',
// and skip() is a 'miss'. detail.waited keeps the time for tips; detail.attempts the wrong attempts.
//
// Chords: every strum is analysed, in both judged modes. Once a chord has been accepted, the next strums
// of the same chord are judged leniently (up-strums and quick strums catch fewer strings), but a tap on
// the table, a voice or a different chord is still not a strum of that chord.
//
// Clocks: `clock()` is the AudioContext clock used for scheduling. Listener event times are on the same
// clock, already corrected for input latency. `outputLatency` (seconds between scheduling a sound and
// hearing it) shifts the visual beat and the judging so that "on the click you hear" is delta 0.

import { expandChart } from '../core/chart.js';
import { midiToFreq } from '../core/music.js';
import { WINDOWS, clickBleed, createTally, describeHeard, judgeTiming, summarize } from './scoring.js';

const LOOKAHEAD = 0.2; // seconds of audio scheduled ahead
const START_LEAD = 0.15; // seconds between start() and the first count-in click
const ANALYZE_DELAY = 0.2; // let a chord ring this long (after its last string) before asking what it was
const STRUM_GAP = [0.045, 0.11]; // strings this close together are one strum: fastest charts … slow charts
const STRUM_MAX = [0.25, 0.5]; // …and a strum never lasts longer than this
const NOISY_RMS = 0.02; // room noise above this level hides soft strums
const BLEED_SEARCH = 0.45; // look this long after a count-in click for the click itself (Bluetooth speakers are late)
const BLEED_SPREAD = 0.012; // the speaker is this regular; a person tapping along is not
const NOTE_SETTLE = 0.03; // ignore pitch readings this soon after an attack (pick noise)
const CANDIDATE_LIFE = 0.45; // an attack may be identified by pitch readings for this long
const MIN_CLARITY = 0.8;
const SURE_CLARITY = 0.9; // below this an octave slip of the pitch detector is forgiven
const EXPIRE_GRACE = 0.15; // extra time after the window before an event is called a miss
const WAIT_EARLY = 0.3; // wait mode: playing this much before the clock arrives still counts
const RISE_AFTER = 0.1; // an attack that pitch readings have not identified by now is checked by its partials
const RISE_DB = 3.5; // the wanted note's fundamental must jump at least this much at the attack…
const RISE_LOWER_DB = 3; // …while nothing an octave (or a twelfth, or two octaves) below jumps this much
const RING_OPEN = 4; // seconds an open string is assumed to keep ringing after it was played
const RING_FRETTED = 1.5;
const STUCK_AFTER = 5;
const DEMO_AFTER = 2; // wait mode with guide: seconds of waiting before the step is demonstrated
const TAIL = 0.4; // seconds after the last beat before the session ends
const COMMON_CHORDS = ['E', 'A', 'D', 'G', 'C', 'Em', 'Am', 'Dm'];

function defaultClock(listener) {
  if (listener && typeof listener.now === 'function') return () => listener.now();
  return () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
}

export function createSession({
  chart: sourceChart,
  listener = null,
  synth = null,
  mode = 'tempo',
  speed = 1,
  guide = true,
  melody = true,
  metronome = true,
  countInBars = 1,
  headphones = false,
  passAccuracy,
  clock = null,
  outputLatency = 0,
  autoTick = true,
  tickMs = 20,
} = {}) {
  const chart = expandChart(sourceChart);
  const events = chart.events;
  const bpb = chart.beatsPerBar;
  const capo = chart.capo || 0;
  const judged = mode === 'tempo' || mode === 'wait';
  const rate = Math.max(0.25, Math.min(2, Number(speed) || 1));
  const spb = 60 / (chart.bpm * rate);
  const now = clock || defaultClock(listener);
  const outLat = Math.max(0, Math.min(0.3, Number(outputLatency) || 0));
  const countInBeats = Math.max(0, Math.round(countInBars * bpb));
  const hasNotes = events.some((e) => e.type === 'note');
  // How far apart can the strings of one strum be? As far as the chart allows: a learner drags the pick
  // slowly across the strings, but two strums of a fast pattern must never merge into one.
  let closest = Infinity;
  for (let k = 1, last = null; k <= events.length; k++) {
    const e = events[k - 1];
    if (e.type !== 'strum') continue;
    if (last !== null && e.t > last) closest = Math.min(closest, (e.t - last) * spb);
    last = e.t;
  }
  const strumGap = hasNotes ? STRUM_GAP[0] : Math.max(STRUM_GAP[0], Math.min(STRUM_GAP[1], closest * 0.55));
  const strumMax = hasNotes ? STRUM_MAX[0] : Math.max(STRUM_MAX[0], Math.min(STRUM_MAX[1], closest * 0.9));
  const chordCandidates = [...new Set([...chart.chordsUsed, ...COMMON_CHORDS])];

  const handlers = new Map();
  const lead = Array.isArray(chart.lead) ? chart.lead : [];
  const recs = events.map((e) => ({ e, done: false, claimed: false, wrong: null, attempts: 0 }));
  const results = [];
  const tally = createTally();

  let state = 'idle';
  let timer = null;
  let offs = [];

  // clock: beat = anchorBeat + (clock − audibleAnchor) / spb, unless frozen (wait mode) or paused
  let anchorBeat = -countInBeats;
  let audibleAnchor = 0;
  let frozen = false;
  let frozenBeat = 0;
  let frozenSince = 0;
  let pausedBeat = null;
  let pausedFrozen = false;
  let stuckSent = false;

  // count-in
  let countFrom = -countInBeats;
  let countTo = 0;
  let countSent = -Infinity;
  let firstCountIn = true;

  // audio scheduling
  let nextClickBeat = 0;
  let nextGuideIdx = 0;
  let nextLeadIdx = 0;
  let bleed = false;
  let bleedChecked = false;
  const countClickTimes = [];
  const countOnsets = [];
  let deafUntil = -Infinity;
  const strays = []; // tempo mode: how far attacks outside every timing window were from the nearest step (s)
  let demoGuard = null; // { midi }: a pitch the app itself just played; it needs a real attack to count
  let noiseChecked = false;

  // listening
  let firstPending = 0;
  let candidates = [];
  let analysis = null; // { rec, due, delta, time (first string), last (latest string) }
  let soundingMidi = null;
  let changeRun = null; // { midi, count, time }
  let lastJudgedMidi = null;
  let ringing = []; // notes that were played a moment ago and may still sound: [{ midi, until }]
  let lastChordOk = null; // { chord, i }
  let lastSatisfiedAt = -Infinity;
  let endAt = null;
  let demoDue = null; // wait mode: when to demonstrate the step the clock is waiting at

  function emit(evt, payload) {
    const set = handlers.get(evt);
    if (!set) return;
    for (const fn of [...set]) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`session "${evt}" handler failed`, err);
      }
    }
  }

  function setState(next) {
    if (state === next) return;
    state = next;
    emit('state', { state });
  }

  const active = () => state === 'countin' || state === 'playing' || state === 'waiting';

  function beatAt(time) {
    return anchorBeat + (time - audibleAnchor) / spb;
  }

  function currentBeat() {
    if (state === 'idle') return -countInBeats;
    if (state === 'paused' || state === 'stopped') return pausedBeat ?? 0;
    if (state === 'ended') return chart.totalBeats;
    if (frozen) return frozenBeat;
    return beatAt(now());
  }

  /** AudioContext time at which the sound for `beat` must be scheduled. */
  function scheduleTime(beat) {
    return audibleAnchor - outLat + (beat - anchorBeat) * spb;
  }

  function setAnchor(beat, audibleTime) {
    anchorBeat = beat;
    audibleAnchor = audibleTime;
  }

  const guideInTempo = () => mode === 'listen' || (mode === 'tempo' && guide && headphones && !bleed);
  const clicksAfterCountIn = () => mode !== 'wait' && metronome && !(judged && bleed);
  const isolated = () => headphones && !bleed;

  // ------------------------------------------------------------------------------------ sound

  function playEvent(e, when, { demo = false } = {}) {
    if (!synth) return 0;
    try {
      if (e.type === 'strum') {
        const ring = demo ? 0.8 : undefined;
        synth.strum(e.chord, e.dir, when, { capo, muted: e.muted, gain: 0.5, dur: ring });
        return e.muted ? 0.25 : demo ? 0.9 : Math.max(0.3, e.dur * spb);
      }
      const dur = demo ? Math.min(0.9, Math.max(0.45, e.dur * spb)) : Math.max(0.3, e.dur * spb + 0.05);
      synth.note(e.string, e.fret, when, dur, { capo, gain: 0.55 });
      return dur;
    } catch (err) {
      console.error('guide sound failed', err);
      return 0;
    }
  }

  function click(when, accent) {
    if (!synth) return;
    try {
      synth.click(when, accent);
    } catch (err) {
      console.error('metronome click failed', err);
    }
  }

  function scheduleAudio(t) {
    if (frozen) return;
    const horizon = t + LOOKAHEAD;
    // clicks: always during a count-in, afterwards only when the metronome is on (and not audible to the mic)
    while (scheduleTime(nextClickBeat) <= horizon) {
      const k = nextClickBeat;
      nextClickBeat++;
      const when = scheduleTime(k);
      const inCount = k >= countFrom - 1e-9 && k < countTo - 1e-9;
      if (!inCount && (k >= chart.totalBeats - 1e-9 || k < countTo - 1e-9)) continue;
      if (!inCount && !clicksAfterCountIn()) continue;
      if (when < t - 0.03) continue; // too late to be useful
      const accent = ((Math.round(k) % bpb) + bpb) % bpb === 0;
      click(Math.max(when, t), accent);
      if (inCount && firstCountIn) countClickTimes.push(when + outLat);
    }
    if (guideInTempo()) {
      while (nextGuideIdx < events.length && scheduleTime(events[nextGuideIdx].t) <= horizon) {
        const e = events[nextGuideIdx++];
        const when = scheduleTime(e.t);
        if (when < t - 0.03) continue;
        playEvent(e, Math.max(when, t));
      }
    }
    // The sung melody of a strum-along song: heard whenever the guide may sound (Listen mode, or Play on
    // headphones), so the microphone never scores it. It is a tune to hum along with, never judged.
    if (lead.length && melody && guideInTempo()) {
      while (nextLeadIdx < lead.length && scheduleTime(lead[nextLeadIdx].t) <= horizon) {
        const n = lead[nextLeadIdx++];
        const when = scheduleTime(n.t);
        if (when < t - 0.03 || !synth || typeof synth.sing !== 'function') continue;
        try {
          synth.sing(n.midi, Math.max(when, t), Math.max(0.15, n.dur * spb * 0.95), 0.3);
        } catch (err) {
          console.error('melody sound failed', err);
        }
      }
    } else if (lead.length) {
      while (nextLeadIdx < lead.length && scheduleTime(lead[nextLeadIdx].t) <= horizon) nextLeadIdx++;
    }
  }

  function resetSchedule(fromBeat) {
    nextClickBeat = Math.ceil(fromBeat - 1e-9);
    nextGuideIdx = events.findIndex((e) => e.t >= Math.max(fromBeat, countTo) - 1e-9);
    if (nextGuideIdx < 0) nextGuideIdx = events.length;
    nextLeadIdx = lead.findIndex((n) => n.t >= Math.max(fromBeat, countTo) - 1e-9);
    if (nextLeadIdx < 0) nextLeadIdx = lead.length;
  }

  // ------------------------------------------------------------------------------------ judging

  function judge(rec, result, delta, detail = {}) {
    if (rec.done) return;
    rec.done = true;
    while (firstPending < recs.length && recs[firstPending].done) firstPending++;
    const entry = { i: rec.e.i, result, detail };
    if (Number.isFinite(delta)) entry.delta = delta;
    results.push(entry);
    const stats = tally.add(result, rec.e);
    if (rec.e.type === 'note') {
      lastJudgedMidi = rec.e.midi;
      if (result !== 'miss' && result !== 'wrong') {
        const t = now();
        ringing = ringing.filter((r) => r.until > t && r.midi !== rec.e.midi);
        ringing.push({ midi: rec.e.midi, until: t + (rec.e.fret === 0 ? RING_OPEN : RING_FRETTED) });
      }
    }
    emit('judge', { i: rec.e.i, event: rec.e, result, delta: entry.delta, detail, stats });
  }

  function hint(rec, heard) {
    const { text, short } = describeHeard(rec.e, heard, { capo });
    if (!text) return;
    emit('heard', { i: rec.e.i, event: rec.e, text, short, heardMidi: heard.midi, heard: heard.name });
  }

  const target = () => (firstPending < recs.length ? recs[firstPending] : null);

  /** wait mode: is a sound made at `time` allowed to count for the current target? */
  function waitTimeOk(rec, time) {
    if (frozen) return true;
    return (rec.e.t - beatAt(time)) * spb <= WAIT_EARLY;
  }

  /**
   * wait mode: the target was played. `soundTime` is when the sound was made; the clock picks up from
   * there (not from when the analysis finished), so a player who keeps a steady pulse never sees it stop.
   */
  function satisfy(rec, extra = {}, soundTime = null) {
    const t = now();
    let from = t;
    let waited = 0;
    if (frozen) {
      from = Math.min(t, Math.max(frozenSince, Number.isFinite(soundTime) ? soundTime : t));
      waited = Math.max(0, from - Math.max(frozenSince, deafUntil));
    }
    // Graded on attempts alone: the mode promises "take all the time you need".
    const result = rec.attempts === 0 ? 'perfect' : rec.attempts === 1 ? 'good' : 'late';
    judge(rec, result, undefined, { ...extra, attempts: rec.attempts, waited });
    lastSatisfiedAt = t;
    demoDue = null;
    if (frozen) {
      frozen = false;
      stuckSent = false;
      setAnchor(rec.e.t, from);
      resetSchedule(rec.e.t + 1e-6);
      setState('playing');
    }
  }

  function nearestPending(time, { type = null, unclaimedOnly = false } = {}) {
    const tb = beatAt(time);
    let best = null;
    let bestDelta = Infinity;
    for (let k = firstPending; k < recs.length; k++) {
      const rec = recs[k];
      const delta = (tb - rec.e.t) * spb;
      if (delta < -WINDOWS.max) break; // events are sorted by time
      if (rec.done || delta > WINDOWS.max) continue;
      if (type && rec.e.type !== type) continue;
      if (unclaimedOnly && rec.claimed) continue;
      if (Math.abs(delta) < Math.abs(bestDelta)) {
        best = rec;
        bestDelta = delta;
      }
    }
    return best ? { rec: best, delta: bestDelta } : null;
  }

  function previousStrumIndex(rec) {
    for (let k = rec.e.i - 1; k >= 0; k--) if (events[k].type === 'strum' && !events[k].muted) return k;
    return -1;
  }

  function chordTrusted(rec) {
    return !!lastChordOk && lastChordOk.chord === rec.e.chord && lastChordOk.i === previousStrumIndex(rec);
  }

  function runAnalysis() {
    const job = analysis;
    analysis = null;
    if (!job || job.rec.done) return;
    const rec = job.rec;
    const e = rec.e;
    let verdict = null;
    try {
      verdict = listener && typeof listener.analyzeChord === 'function' ? listener.analyzeChord(e.chord, { capo, candidates: chordCandidates }) : null;
    } catch (err) {
      console.error('chord analysis failed', err);
    }
    if (!verdict || verdict.reason === 'not-listening' || verdict.reason === 'unknown-chord') {
      // Cannot check the chord: judge the timing alone.
      if (mode === 'wait') satisfy(rec, { unchecked: true, timingOnly: true }, job.time);
      else judge(rec, judgeTiming(job.delta), job.delta, { unchecked: true, timingOnly: true });
      return;
    }
    if (verdict.heard === false) {
      // An attack with nothing ringing after it (a knock, a click, a fully muted swipe): not a strum.
      rec.claimed = false;
      return;
    }
    const quietStrings = (verdict.strings || []).filter((s) => s.present === false && s.confident !== false).map((s) => s.string);
    const bestName = verdict.best ? verdict.best.name : null;
    const bestScore = verdict.best ? verdict.best.score : 0;
    let matched = !!verdict.matched;
    // A verdict that rests on the one note telling two chords apart (G / G7) is final either way.
    const open = verdict.sure !== true;
    if (open && !matched && verdict.score >= 0.45 && bestName === e.chord) {
      // Nothing fits better than the wanted chord; the score is only held down by what was still ringing.
      matched = true;
    }
    if (open && !matched && rec.attempts === 0 && verdict.score >= 0.6 && bestScore - verdict.score <= 0.12) {
      // A strong match that a close relative (C / Am, G / Em: two shared notes) edges out: benefit of the
      // doubt — once. After a wrong attempt at this step the doubt is gone.
      matched = true;
    }
    if (open && !matched && chordTrusted(rec) && verdict.score >= 0.4 && bestScore - verdict.score <= 0.15) {
      // Mid-chord strums (up-strums, quick ones) catch fewer strings; the chord was right a moment ago.
      matched = true;
    }
    const detail = { score: verdict.score, quietStrings, bestScore };
    if (matched) {
      lastChordOk = { chord: e.chord, i: e.i };
      if (mode === 'wait') satisfy(rec, detail, job.time);
      else judge(rec, judgeTiming(job.delta), job.delta, detail);
      return;
    }
    lastChordOk = null;
    detail.heard = bestName;
    if (mode === 'wait') {
      rec.claimed = false;
      rec.attempts++;
      hint(rec, { name: bestName, quietStrings });
    } else {
      hint(rec, { name: bestName, quietStrings });
      judge(rec, 'wrong', job.delta, detail);
    }
  }

  function dropListeningState() {
    candidates = [];
    if (analysis) analysis.rec.claimed = false;
    analysis = null;
    changeRun = null;
  }

  /**
   * tempo mode: an attack that belongs to no step's timing window. Its distance from the nearest step is
   * kept: when nearly everything lands outside the windows by the same amount, that is sound delay in the
   * device (a slow Bluetooth speaker), and the report should say so instead of "I didn't hear you".
   */
  function noteStray(time) {
    if (strays.length >= 2000 || !events.length) return;
    const beat = beatAt(time);
    if (beat < -0.5 || beat > chart.totalBeats + 0.5) return;
    let lo = 0;
    let hi = events.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (events[mid].t < beat) lo = mid + 1;
      else hi = mid;
    }
    const after = events[lo].t - beat;
    const before = lo > 0 ? beat - events[lo - 1].t : Infinity;
    strays.push((before <= Math.abs(after) ? before : -after) * spb);
  }

  /** The chord analysis waits until the strum has finished arriving and has rung for a moment. */
  function analysisDue(first) {
    return Math.min(now() + ANALYZE_DELAY, first + strumMax + ANALYZE_DELAY);
  }

  /** Another string of the strum that is waiting to be analysed has arrived. */
  function extendAnalysis(time) {
    analysis.last = Math.max(analysis.last, time);
    analysis.due = analysisDue(analysis.time);
  }

  function onStrumMore(m) {
    if (!active() || !judged || !analysis || !m) return;
    const time = Number(m.time);
    if (Number.isFinite(time) && time - analysis.time <= strumMax) extendAnalysis(time);
  }

  function onOnset(o) {
    if (!active() || !judged || !o) return;
    const time = Number(o.time);
    if (!Number.isFinite(time)) return;
    if (state === 'countin' && firstCountIn) countOnsets.push(time);
    if (now() < deafUntil) return;
    demoGuard = null; // a real attack: whatever sounds now is the player's
    if (analysis && time - analysis.last <= strumGap && time - analysis.time <= strumMax) {
      // Not a new strum: a slow strum arriving string by string. Analysing now would judge half a chord.
      extendAnalysis(time);
      return;
    }
    if (analysis && mode === 'tempo') {
      // A second attack that sits closer to the same strum's beat (a stray sound came first, or the strum
      // was detected in two parts) replaces the first instead of spilling over onto the next strum.
      const again = (beatAt(time) - analysis.rec.e.t) * spb;
      if (Math.abs(again) < Math.abs(analysis.delta) && Math.abs(again) <= WINDOWS.max) {
        analysis = { rec: analysis.rec, due: analysisDue(time), delta: again, time, last: time };
        return;
      }
    }
    if (analysis) runAnalysis(); // the next strum is here: what rang until now is all there is to hear

    if (mode === 'wait') {
      const rec = target();
      if (!rec || !waitTimeOk(rec, time)) return;
      if (frozen && demoDue !== null) demoDue = Math.max(demoDue, now() + DEMO_AFTER); // they are trying: do not talk over them
      if (rec.e.type === 'strum') {
        if (rec.e.muted) {
          satisfy(rec, { timingOnly: true }, time);
        } else {
          // Every strum is listened to, also the ones after the chord was accepted: a tap, a voice or a
          // different chord must not pass as "the same chord again".
          rec.claimed = true;
          analysis = { rec, due: analysisDue(time), delta: 0, time, last: time };
        }
      } else {
        candidates.push({ time, readings: [], wrongMidi: null, done: false });
      }
      return;
    }

    const near = nearestPending(time, { unclaimedOnly: true });
    if (!near && !nearestPending(time)) noteStray(time);
    if (near && near.rec.e.type === 'strum') {
      const { rec, delta } = near;
      if (rec.e.muted) {
        judge(rec, judgeTiming(delta), delta, { timingOnly: true });
      } else {
        rec.claimed = true;
        analysis = { rec, due: analysisDue(time), delta, time, last: time };
      }
      return;
    }
    if (hasNotes) candidates.push({ time, readings: [], wrongMidi: null, done: false });
  }

  function midiMatches(want, got, clarity) {
    if (want === got) return true;
    return clarity < SURE_CLARITY && Math.abs(want - got) === 12;
  }

  function tryMatch(cand, midi, clarity) {
    if (mode === 'wait') {
      const rec = target();
      if (!rec || rec.e.type !== 'note' || !waitTimeOk(rec, cand.time)) return false;
      if (!midiMatches(rec.e.midi, midi, clarity)) return false;
      satisfy(rec, { heardMidi: midi }, cand.time);
      return true;
    }
    const tb = beatAt(cand.time);
    let best = null;
    let bestDelta = Infinity;
    for (let k = firstPending; k < recs.length; k++) {
      const rec = recs[k];
      const delta = (tb - rec.e.t) * spb;
      if (delta < -WINDOWS.max) break;
      if (rec.done || rec.e.type !== 'note' || delta > WINDOWS.max) continue;
      if (!midiMatches(rec.e.midi, midi, clarity)) continue;
      if (Math.abs(delta) < Math.abs(bestDelta)) {
        best = rec;
        bestDelta = delta;
      }
    }
    if (!best) return false;
    judge(best, judgeTiming(bestDelta), bestDelta, { heardMidi: midi });
    return true;
  }

  /** Is this pitch most likely a note the player played a moment ago, still ringing? */
  function stillRinging(midi) {
    if (midi === lastJudgedMidi) return true;
    const t = now();
    return ringing.some((r) => r.midi === midi && r.until > t);
  }

  /**
   * A new note played while an older one still rings loudly: the pitch detector keeps hearing the old one
   * (the mixture repeats at the lower note's period when the new note is an octave or a twelfth above it),
   * or hears nothing clear at all. The attack tells: the wanted note's own partials jump at it, and nothing
   * below it does (a jump an octave, a twelfth or two octaves below means a lower note was played, whose
   * harmonics merely include the wanted pitch).
   */
  function risesAt(midi, time) {
    if (!listener || typeof listener.attackRise !== 'function' || midi < 50) return false;
    const f = midiToFreq(midi);
    const lower = [2, 3, 4].map((k) => f / k).filter((x) => x >= 70);
    let rise = null;
    try {
      rise = listener.attackRise([f, 2 * f, ...lower], time);
    } catch {
      rise = null;
    }
    if (!rise) return false;
    if (!(rise[0] >= RISE_DB) || !(rise[1] >= -1)) return false;
    return rise.slice(2).every((db) => db < RISE_LOWER_DB);
  }

  /** The note an unidentified attack at cand.time would be for. */
  function wantedNote(cand) {
    if (mode === 'wait') {
      const rec = target();
      return rec && rec.e.type === 'note' && waitTimeOk(rec, cand.time) ? { rec, delta: 0 } : null;
    }
    const near = nearestPending(cand.time, { type: 'note' });
    return near && !near.rec.done ? near : null;
  }

  /** For attacks the pitch readings did not identify: was it the wanted note under something still ringing? */
  function checkRises(t) {
    for (const cand of candidates) {
      if (cand.done || cand.riseTried || t - cand.time < RISE_AFTER) continue;
      cand.riseTried = true;
      if (!ringing.some((r) => r.until > t)) continue; // nothing was ringing: the pitch readings are the judge
      // Only when what was heard is nothing clear, or a note that is known to be ringing still.
      if (cand.readings.some((m) => !stillRinging(m))) continue;
      const want = wantedNote(cand);
      if (!want || stillRinging(want.rec.e.midi) || !risesAt(want.rec.e.midi, cand.time)) continue;
      cand.done = true;
      soundingMidi = want.rec.e.midi;
      if (mode === 'wait') satisfy(want.rec, { heardMidi: want.rec.e.midi, byAttack: true }, cand.time);
      else judge(want.rec, judgeTiming(want.delta), want.delta, { heardMidi: want.rec.e.midi, byAttack: true });
    }
  }

  /** wait mode: attacks that were heard but never became a note. After two, say what may be in the way. */
  function countUnheard(t) {
    for (const cand of candidates) {
      if (cand.done || cand.expired || t - cand.time <= CANDIDATE_LIFE) continue;
      cand.expired = true;
      if (mode !== 'wait' || (cand.wrongMidi !== null && !cand.ringingOnly)) continue;
      const rec = target();
      if (!rec || rec.e.type !== 'note' || !frozen) continue;
      rec.unheard = (rec.unheard || 0) + 1;
      if (rec.unheard === 2) {
        emit('heard', {
          i: rec.e.i,
          event: rec.e,
          text: 'I can hear you play, but not which note — another string may still be ringing. Rest your hand on the strings for a moment, then pluck the note again.',
          short: 'Not heard clearly',
        });
      }
    }
  }

  function noteWrong(cand, midi) {
    if (stillRinging(midi)) {
      cand.ringingOnly = true; // most likely an earlier note still ringing, not what was just played
      return;
    }
    if (mode === 'wait') {
      const rec = target();
      if (!rec || rec.e.type !== 'note' || !waitTimeOk(rec, cand.time)) return;
      rec.attempts++;
      hint(rec, { midi });
      return;
    }
    const near = nearestPending(cand.time, { type: 'note' });
    if (!near) return;
    near.rec.wrong = { midi };
    hint(near.rec, { midi });
  }

  function onPitch(p) {
    if (!active() || !judged || !hasNotes || !p) return;
    if (now() < deafUntil) return;
    if (!(p.clarity >= MIN_CLARITY) || !Number.isFinite(p.nearestMidi)) return;
    const midi = p.nearestMidi;
    const time = Number(p.time);

    // the newest attack that is still waiting to be identified
    let cand = null;
    for (let k = candidates.length - 1; k >= 0; k--) {
      const c = candidates[k];
      if (!c.done && time - c.time <= CANDIDATE_LIFE) {
        cand = c;
        break;
      }
    }

    if (!cand) {
      // No attack was heard. A new, steady pitch still means a new note (soft pluck, hammer-on, slide).
      if (midi === soundingMidi || (demoGuard && midi === demoGuard.midi)) {
        changeRun = null;
        return;
      }
      if (!changeRun || changeRun.midi !== midi) changeRun = { midi, count: 1, time };
      else changeRun.count++;
      if (changeRun.count < 3) return;
      cand = { time: changeRun.time - 0.05, readings: [], wrongMidi: null, done: false };
      candidates.push(cand);
      changeRun = null;
    } else if (time < cand.time + NOTE_SETTLE) {
      return;
    }

    if (tryMatch(cand, midi, p.clarity)) {
      cand.done = true;
      soundingMidi = midi;
      return;
    }
    cand.readings.push(midi);
    const n = cand.readings.length;
    if (cand.wrongMidi === null && n >= 3 && cand.readings[n - 2] === midi && cand.readings[n - 3] === midi) {
      cand.wrongMidi = midi;
      soundingMidi = midi;
      noteWrong(cand, midi);
    }
  }

  function onSilence() {
    soundingMidi = null;
    changeRun = null;
    demoGuard = null;
  }

  // ------------------------------------------------------------------------------------ the loop

  function checkBleed(t) {
    if (bleedChecked || !firstCountIn) return;
    if (beatAt(t) < countTo - 0.55) return;
    bleedChecked = true;
    if (!judged || countClickTimes.length < 2) return;
    // The speaker answers every click after the same delay; a learner tapping or strumming along with the
    // count-in is never that regular (see clickBleed).
    const heard = clickBleed(countClickTimes, countOnsets, { reach: Math.min(BLEED_SEARCH, spb * 0.8), spread: BLEED_SPREAD });
    if (!heard.bleed) return;
    bleed = true;
    emit('notice', { kind: 'bleed', delay: heard.delay });
  }

  /** Once, when the count-in is over: is the room so loud that soft strums will be missed? */
  function checkNoise() {
    if (noiseChecked) return;
    noiseChecked = true;
    if (!judged || !listener || typeof listener.roomNoise !== 'function') return;
    let rms = null;
    try {
      rms = listener.roomNoise();
    } catch {
      rms = null;
    }
    if (Number.isFinite(rms) && rms >= NOISY_RMS) emit('notice', { kind: 'noisy', rms });
  }

  function finish() {
    if (state === 'ended' || state === 'stopped') return;
    if (analysis) runAnalysis();
    if (judged) {
      for (const rec of recs) {
        if (!rec.done) judge(rec, rec.wrong ? 'wrong' : 'miss', undefined, rec.wrong ? { heardMidi: rec.wrong.midi } : {});
      }
    }
    stopTimer();
    detach();
    setState('ended');
    emit('end', judged ? summarize(chart, results, { mode, speed: rate, passAccuracy, strays }) : { mode: 'listen', listened: true, speed: rate });
  }

  function update() {
    if (!active()) return;
    const t = now();

    // count-in
    if (state === 'countin') {
      const b = beatAt(t);
      const k = Math.floor(b + 1e-6);
      if (b < countTo - 1e-6) {
        if (k >= countFrom && k > countSent) {
          countSent = k;
          emit('countin', { n: Math.round(k - countFrom) + 1, total: Math.round(countTo - countFrom) });
        }
      } else {
        emit('countin', { n: 0, total: Math.round(countTo - countFrom) });
        if (firstCountIn) checkNoise();
        firstCountIn = false;
        setState('playing');
      }
    }
    checkBleed(t);
    scheduleAudio(t);

    if (judged) {
      if (analysis && t >= analysis.due) runAnalysis();
      if (hasNotes && candidates.length) {
        checkRises(t);
        countUnheard(t);
      }
      if (candidates.length > 8) candidates = candidates.filter((c) => !c.done && t - c.time < 2);

      if (mode === 'tempo') {
        const b = beatAt(t);
        for (let k = firstPending; k < recs.length; k++) {
          const rec = recs[k];
          const late = (b - rec.e.t) * spb;
          if (late <= WINDOWS.max + EXPIRE_GRACE) break;
          if (rec.done || rec.claimed) continue;
          if (rec.wrong) judge(rec, 'wrong', undefined, { heardMidi: rec.wrong.midi });
          else judge(rec, 'miss', undefined, {});
        }
      } else if (state !== 'countin' || beatAt(t) >= 0) {
        const rec = target();
        if (!frozen && rec && beatAt(t) >= rec.e.t - 1e-9) {
          frozen = true;
          frozenBeat = rec.e.t;
          frozenSince = t;
          stuckSent = false;
          setState('waiting');
          emit('wait', { i: rec.e.i, event: rec.e });
          // Guide on: demonstrate the step, but only after giving the player a fair chance to play it.
          demoDue = guide ? t + DEMO_AFTER : null;
        }
        if (frozen && rec && demoDue !== null && t >= demoDue) {
          demoDue = null;
          demo(rec);
        } else if (frozen && rec && !stuckSent && t - Math.max(frozenSince, deafUntil) > STUCK_AFTER) {
          stuckSent = true;
          emit('stuck', { i: rec.e.i, event: rec.e });
        }
      }
    }

    // the end
    if (state !== 'countin') {
      if (mode === 'wait') {
        if (firstPending >= recs.length) {
          if (endAt === null) endAt = Math.max(lastSatisfiedAt, t) + Math.min(1.2, Math.max(TAIL, spb));
          if (t >= endAt) return finish();
        }
      } else if (beatAt(t) >= chart.totalBeats + TAIL / spb && !analysis) {
        return finish();
      }
    }
    emit('tick', { beat: currentBeat() });
  }

  function demo(rec) {
    if (!rec || !synth) return;
    const t = now();
    const length = playEvent(rec.e, t + 0.03, { demo: true });
    if (!isolated()) {
      // Deaf while it sounds, and a little longer where the speaker is known to reach the microphone.
      deafUntil = t + 0.03 + length + (bleed ? 0.6 : 0.25);
      dropListeningState();
      // Its tail can outlive that in an echoing room: until there has been silence or a real attack, the
      // demonstrated pitch alone is the app's own sound, not the player's.
      soundingMidi = null;
      demoGuard = rec.e.type === 'note' ? { midi: rec.e.midi } : null;
    }
    stuckSent = false;
  }

  function startTimer() {
    if (!autoTick || timer !== null) return;
    timer = setInterval(update, tickMs);
  }

  function stopTimer() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function attach() {
    if (!judged || !listener || typeof listener.on !== 'function' || offs.length) return;
    offs = [listener.on('onset', onOnset), listener.on('strum-more', onStrumMore), listener.on('pitch', onPitch), listener.on('silence', onSilence)];
    configureListener({ strumGapMs: strumGap * 1000, strumMaxMs: strumMax * 1000 });
  }

  function configureListener(options) {
    if (!listener || typeof listener.configure !== 'function') return;
    try {
      listener.configure(options);
    } catch (err) {
      console.error('listener.configure failed', err);
    }
  }

  function detach() {
    if (offs.length) configureListener({ strumGapMs: STRUM_GAP[0] * 1000, strumMaxMs: STRUM_MAX[0] * 1000 });
    for (const off of offs) {
      try {
        if (typeof off === 'function') off();
      } catch {
        // already removed
      }
    }
    offs = [];
  }

  function beginCountIn(resumeBeat, t) {
    countTo = resumeBeat;
    countFrom = resumeBeat - countInBeats;
    countSent = -Infinity;
    setAnchor(countFrom, t + START_LEAD + outLat);
    resetSchedule(countFrom);
    setState(countInBeats > 0 ? 'countin' : 'playing');
  }

  return {
    /** Begin: count-in, then the chart. Call after audio is running (and the listener, for judged modes). */
    start() {
      if (state !== 'idle') return;
      if (synth && typeof synth.preload === 'function') {
        try {
          synth.preload(chart.chordsUsed, capo);
        } catch {
          // preloading is only an optimisation
        }
      }
      attach();
      beginCountIn(0, now());
      startTimer();
      update();
    },

    pause() {
      if (!active()) return;
      pausedBeat = currentBeat();
      pausedFrozen = frozen;
      frozen = false;
      dropListeningState();
      stopTimer();
      if (synth && typeof synth.stopAll === 'function') synth.stopAll();
      setState('paused');
    },

    /** Continue after pause(): a fresh count-in in tempo/listen mode, straight back to waiting in wait mode. */
    resume() {
      if (state !== 'paused') return;
      const t = now();
      firstCountIn = false;
      bleedChecked = true;
      if (mode === 'wait' && pausedFrozen) {
        frozen = true;
        frozenBeat = pausedBeat;
        frozenSince = t;
        stuckSent = false;
        setState('waiting');
      } else if (mode === 'wait' && pausedBeat >= 0) {
        setAnchor(pausedBeat, t + 0.05);
        resetSchedule(pausedBeat);
        setState('playing');
      } else {
        // Back to the bar line, so the count-in is a whole bar and its accent falls on "1". What was already
        // judged in that bar stays judged.
        const resumeBeat = pausedBeat <= 0 ? 0 : Math.floor((pausedBeat + 1e-6) / bpb) * bpb;
        beginCountIn(resumeBeat, t);
      }
      pausedBeat = null;
      startTimer();
      update();
    },

    /** Stop for good without a result (leaving the screen, restarting). */
    stop() {
      if (state === 'ended' || state === 'stopped') return;
      pausedBeat = currentBeat();
      frozen = false;
      dropListeningState();
      stopTimer();
      detach();
      if (synth && typeof synth.stopAll === 'function') synth.stopAll();
      setState('stopped');
    },

    /** Advance the session. Called by its own timer; call it from tests (autoTick:false) or an animation frame. */
    update,

    /**
     * "That was me": the attacks heard during the count-in were the player tapping along, not the speaker.
     * Brings the metronome (and, on headphones, the guide) back.
     */
    keepSound() {
      if (!bleed) return;
      bleed = false;
      if (active()) resetSchedule(Math.max(currentBeat(), countTo));
    },

    /** wait mode: play what the current step should sound like. */
    hear() {
      if (mode !== 'wait' || !active()) return;
      const rec = target();
      if (rec) demo(rec);
    },

    /** wait mode: give up on the current step (counted as a miss) and move on. */
    skip() {
      if (mode !== 'wait' || !active()) return;
      const rec = target();
      if (!rec) return;
      const t = now();
      dropListeningState();
      judge(rec, 'miss', undefined, { skipped: true, attempts: rec.attempts });
      lastSatisfiedAt = t;
      demoDue = null;
      if (frozen) {
        frozen = false;
        stuckSent = false;
        setAnchor(rec.e.t, t);
        resetSchedule(rec.e.t + 1e-6);
        setState('playing');
      }
    },

    on(evt, fn) {
      if (typeof fn !== 'function') return () => {};
      let set = handlers.get(evt);
      if (!set) handlers.set(evt, (set = new Set()));
      set.add(fn);
      return () => set.delete(fn);
    },

    get beat() {
      return currentBeat();
    },
    get state() {
      return state;
    },
    get mode() {
      return mode;
    },
    get speed() {
      return rate;
    },
    get chart() {
      return chart;
    },
    get results() {
      return results.map((r) => ({ ...r }));
    },
    get stats() {
      return tally.snapshot();
    },
    /** wait mode: the event the session is waiting for (or about to reach). */
    get target() {
      const rec = target();
      return rec ? rec.e : null;
    },
    get waiting() {
      return frozen;
    },
    /** What is actually sounding, after the safety rules: { guide, metronome, bleed }. */
    get audible() {
      return { guide: mode === 'wait' ? !!guide : guideInTempo(), metronome: clicksAfterCountIn(), bleed };
    },
  };
}
