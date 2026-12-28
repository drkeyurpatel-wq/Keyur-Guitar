# Guitar Teacher — Architecture & Module Contract

A complete, self-contained guitar teacher for a hobbyist adult beginner (steel-string acoustic,
right-handed by default, interested in Bollywood/Hindi and English pop/rock). It teaches from zero to
intermediate, shows guitar-hero style animated lessons, and listens through the microphone to correct
the player. The learner should need no other resource.

## Non-negotiables

- **Static site, zero dependencies, no build step.** Vanilla JS ES modules, HTML, CSS. Must run from
  any static host and from `python3 -m http.server`. No CDN, no external fonts/assets (offline PWA).
- **Works on phone (portrait, 360px wide), tablet and desktop.** Touch targets >= 44px.
- **No copyrighted songs**: only traditional / public-domain melodies and original pieces written
  "in the style of". No lyrics of copyrighted songs, no named copyrighted songs as charts.
- **Honest feedback**: single-note detection is reliable; chord detection is approximate. Wording of
  chord/string feedback must be a hint ("the B string sounds quiet — check finger 1 isn't touching it").
  Strum *direction* cannot be heard; only timing is judged.
- Pure logic lives in modules with no DOM/WebAudio access so it is unit-testable with `node --test`.
- Tests: `npm test` runs `node --test tests/*.test.js`; `npm run e2e` runs the browser smoke test
  (`tests/e2e/smoke.mjs`, needs Playwright). `package.json` has `"type": "module"`, no deps.
- Every file is owned by exactly one builder (see Ownership). Do not edit files you don't own; if a
  contract problem blocks you, work around it inside your files and report it in your final answer.
- Do not run `git commit` / `git push`. The orchestrator commits.

## Conventions

- **Strings** are numbered the guitarist way: string 6 = low E (thickest) … string 1 = high e.
- Arrays of 6 per-string values are ordered **string 6 → string 1** (low to high), index `6 - string`.
- Frets: `-1` muted/not played, `0` open. Fingers: `0` none, `1..4` index..pinky.
- MIDI numbers for pitch. Standard tuning `[40,45,50,55,59,64]` (E2 A2 D3 G3 B3 E4).
- Time inside charts is in **beats** (quarter notes). Audio clock time is seconds from `AudioContext.currentTime`.
- Views are routed by hash: `#/home`, `#/learn`, `#/lesson/<id>`, `#/songs`, `#/song/<id>`, `#/tuner`,
  `#/chords`, `#/tools`, `#/tools/<toolId>`, `#/mysongs`, `#/progress`, `#/reference`, `#/reference/<id>`, `#/settings`.

## File tree & ownership

```
index.html, package.json, css/styles.css, js/app.js        FOUNDATION
js/core/music.js  js/core/chart.js  js/core/store.js       FOUNDATION
js/core/dom.js (el(), clear(), svg helpers)                FOUNDATION
js/data/curriculum.js  js/data/songs.js (aggregators)      FOUNDATION
tests/music.test.js chart.test.js store.test.js data.test.js   FOUNDATION
js/views/*.js stubs for every view                         FOUNDATION (later overwritten by owners)

js/audio/context.js mic.js pitch.js chroma.js onset.js listener.js synth.js    AUDIO
tests/pitch.test.js chroma.test.js onset.test.js  tests/helpers/signal.js      AUDIO

js/ui/diagrams.js  js/ui/highway.js   tests/diagrams.test.js(optional)         UI

js/game/scoring.js js/game/session.js js/ui/player.js js/views/song.js
tests/scoring.test.js tests/session.test.js                                    GAME

js/data/lessons/level0.js level1.js level2.js              CONTENT-A
js/data/lessons/level3.js level4.js level5.js              CONTENT-B
js/data/lessons/level6.js level7.js level8.js              CONTENT-C
js/data/songs/traditional.js indian-traditional.js bollywood-style.js pop-rock-style.js singalong.js
js/data/reference.js                                       CONTENT-D

js/views/tuner.js chords.js tools.js mysongs.js  js/tools/*.js                 TOOLS
js/views/home.js learn.js lesson.js songs.js progress.js reference.js settings.js
js/data/achievements.js js/core/plan.js sw.js manifest.webmanifest icons/      SHELL
js/views/shell-common.js scripts/gen-precache.mjs scripts/gen-icons.mjs       SHELL
js/tools/theory.js shared.js tuner.js drills.js metronome.js trainers.js ear.js explore.js   TOOLS
README.md tests/e2e/smoke.mjs                                                  INTEGRATOR
```

## core/music.js (pure)

```js
export const NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const STANDARD_TUNING = [40,45,50,55,59,64];       // string 6 → 1
export const STRING_NAMES = ['E','A','D','G','B','e'];     // string 6 → 1
export function midiToFreq(midi, a4 = 440): number
export function freqToMidi(freq, a4 = 440): number        // float
export function midiToName(midi): string                   // 'E2', 'C#4'
export function pcOf(midi): number                         // 0..11
export function centsOff(freq, targetMidi, a4 = 440): number
export function fretToMidi(string /*1..6*/, fret, capo = 0): number
export const CHORDS: Record<string, ChordShape>
// ChordShape = { name, frets:[6], fingers:[6], barre?:{fret, fromString, toString, finger}, baseFret?:number,
//                quality:'maj'|'min'|'7'|'maj7'|'m7'|'sus2'|'sus4'|'add9'|'5'|'dim'|..., root:'G', difficulty:1..5 }
// Must include at least: open: E A D G C Em Am Dm E7 A7 D7 B7 G7 C7 Emaj7? (skip if unsure) Amaj7 Dmaj7 Cmaj7 Fmaj7
//   Em7 Am7 Dm7 Asus2 Asus4 Dsus2 Dsus4 Esus4 Cadd9 G/B? (as 'G/B') D/F# ; F (small barre xx3211), F (full barre, key 'F_barre'),
//   barre: Bm B F#m F# Gm Cm C#m Bb Bbm Gm B7(open) ; power chords E5 A5 D5 G5 C5 F5 B5.
export function getChord(name): ChordShape | undefined
export function chordNotes(name, capo = 0): Array<{string, fret, midi, finger}>   // played strings only
export function chordPitchClasses(name, capo = 0): number[]                        // unique pcs
export function transposeChordName(name, semitones): string                        // 'Am' +2 → 'Bm'
export const SCALES: Record<string, number[]>   // major, naturalMinor, minorPentatonic, majorPentatonic, blues
export function scaleFretboard(rootPc, scaleName, {fromFret=0,toFret=12}): Array<{string,fret,midi,degree,isRoot}>
export function chordsInKey(rootName, mode='major'): Array<{numeral, name}>   // spelled one letter per degree (Ab: Ab Bbm Cm Db…)
// getChord() never fails for a real chord name: a chord outside CHORDS is built from a movable shape
// (E-, A- or D-shape, or a library chord with a new bass note) → { …shape, generated:true, simplified?:'<chord shown>' }
export function libraryKey(name), normalizeChordName(text) → { name, exact } | null   // 'Amin' → 'Am', 'F#m9' → 'F#m7'
export function keyNoteNames(root, mode), keyAccidental(root, mode), guessKey(chords), transposeChords(chords, semitones)
```

## core/chart.js (pure)

A **chart** is anything playable in the game (exercise or song).

Authoring (compact) form:

```js
{
  id, title, bpm: 80, beatsPerBar: 4, capo: 0,
  kind: 'chords',  bars: ['G','G',['C','D'],'G'],   // one entry per bar; array = chords split evenly across the bar
  pattern: 'D-DU-UDU',   // one char per slot; slots = pattern.length per bar (8 → eighths in 4/4, 4 → quarters,
                         // 16 → sixteenths, 6 → eighths in 3/4). D=down U=up x=muted strum -=nothing
  repeat: 2,
}
// a song to sing is written in sections; each may have its own strum, a repeat, words per bar and the sung tune
{ ..., kind: 'chords', pattern, sections: [{ name:'Verse', bars:[...], lyrics:['words of bar 1', ...],
                                              melody:[[string, fret, beats], ['r', beats], ...], pattern?, repeat? }] }
{ ..., kind: 'notes', notes: [[string, fret, beats], ['r', beats], ...] }   // sequential melody/tab
{ ..., kind: 'events', events: [ ...normalized-style events without i ] }   // full control (fingerstyle, mixed)
```

```js
export function expandChart(chart): NormalizedChart   // idempotent on already-normalized charts
// NormalizedChart = { ...meta, kind, bpm, beatsPerBar, capo, totalBeats, events: Event[] sorted by t,
//                     chordsUsed: string[], normalized: true,
//                     barInfo?: [{section, sectionStart, lyric}] per bar, lead?: [{t, dur, midi}] the sung tune (never judged) }
// note events may carry finger:'p'|'i'|'m'|'a' and hold:'<chord held underneath>' (fingerstyle)
export function flattenBars(chart), hasSections(chart)
// Event = { i, t, dur, bar, type:'note', string, fret, midi }
//       | { i, t, dur, bar, type:'strum', chord, dir:'D'|'U', muted:boolean }
export function validateChart(chart): string[]        // human-readable problems; [] when valid
export function beatsToSeconds(beats, bpm): number
export function secondsToBeats(sec, bpm): number
```

## core/store.js

localStorage key `kg.v1`. Must work in node tests (inject storage: `createStore(storageLike)`), default
export is a singleton using `globalThis.localStorage` (falls back to in-memory).

```js
state = {
  settings: { leftHanded:false, a4:440, latencyMs:0, guideSound:true, metronome:true, volume:0.8,
              micDeviceId:null, dailyMinutes:20, reducedMotion:false },
  xp: 0, streak: { count:0, lastDay:'YYYY-MM-DD'|null, best:0 },
  lessons: { [lessonId]: { done:true, best:0..1, completedAt } },
  steps:   { [lessonId]: number /* furthest step index reached */ },
  songs:   { [chartId]: { plays, bestAccuracy, bestScore, stars, lastPlayed } },
  drills:  { [drillKey]: { best, history:[{day, value}] } },   // e.g. 'changes:Em-Am' → changes per minute
  practiceLog: [{ day, seconds }],
  customSongs: [ chart ... ], achievements: { [id]: dayUnlocked },
}
store.get(), store.update(mutatorFn), store.subscribe(fn) → unsubscribe
store.refresh() /* adopt what another tab saved; also done before every change and on 'storage' events */,
store.onSaveError(fn) /* storage full or blocked: called once */, store.saveFailing
store.completeLesson(id, accuracy, {played=true}) /* played:false = read only: done + `read`, no XP until played */,
store.setStep(id, idx), store.recordPlay(chartId, summary)
store.recordDrill(key, value), store.addXp(n), store.logPractice(seconds), store.touchStreak()
store.saveCustomSong(chart), store.deleteCustomSong(id), store.exportJSON(), store.importJSON(str), store.reset()
export function levelFromXp(xp): { level, into, needed }
```

## core/dom.js

```js
export function el(tag, attrs = {}, ...children): HTMLElement   // attrs: class, dataset, on<Event>, html, style, etc.
export function svg(tag, attrs = {}, ...children): SVGElement
export function clear(node), export function toast(message, kind='info')
export function navigate(hash)
```

## js/app.js — shell & router

Each view module: `export default { id, title, mount(container, params /* string[] after the route id */) → cleanup? }`.
app.js statically imports all views listed in the tree, renders the persistent nav (bottom tab bar on
phones, sidebar on wide screens: Home, Learn, Songs, Tools, Progress), handles hash routing, calls the
previous view's cleanup, registers `sw.js`. A cleanup function MUST stop any audio/mic/animation loops.

## Audio (AUDIO owner)

```js
// context.js
export function getAudioContext(): AudioContext      // lazily created singleton
export async function resumeAudio()                   // call from a user gesture
// mic.js — getUserMedia with echoCancellation/noiseSuppression/autoGainControl all false
export const mic = { async start(deviceId?), stop(), get active(), get sampleRate(),
                     getTimeData(Float32Array) /* fills latest samples */, level() /* RMS 0..1 */, async listDevices() }
// pitch.js (pure) — McLeod/YIN, range 70–1200 Hz, robust to guitar harmonics
export function detectPitch(buf: Float32Array, sampleRate, {minFreq=70,maxFreq=1200,threshold}={}):
       { freq, clarity /*0..1*/, rms } | null
// chroma.js (pure, includes its own FFT)
export function computeChroma(buf, sampleRate): Float32Array /*12, normalized to max 1*/
export function scoreChord(chroma, pitchClasses: number[]): number /*0..1, higher = better match*/
export function rankChords(chroma, candidates: Array<{name, pcs:number[]}>): Array<{name, score}> // desc
export function stringPresence(buf, sampleRate, notes: Array<{string, midi}>): Array<{string, midi, level, present}>
// chroma.js also holds the one place a chord is judged:
export function judgeChord(buf, sampleRate, expected:{name,pcs,notes}, pool:[{name,pcs,notes?}], {a4}) →
       { score, matched, best:{name,score}, strings, sure }   // sure: decided on the one note that tells G from G7
// onset.js (pure) — per-bin spectral flux with per-bin noise floors (see the file header)
export function createOnsetDetector({sensitivity=1, minIntervalMs=70, strumGapMs=45, strumMaxMs=250}={}):
       { process(buf, sampleRate, timeSec): {onset, strength, time, more, moreTime}, configure(options), reset() }
       // more: a further string of the strum already reported (chord charts widen strumGapMs to ~100)
// listener.js — high-level, polls the mic every ~15–25 ms
export function createListener({minFreq=70, strumGapMs, strumMaxMs}={}): {
  async start(), stop(), get running(),   // stop() during a pending start() cancels it (the mic is released)
  configure({minFreq, strumGapMs, strumMaxMs}),
  on(evt, fn) → off,          // 'pitch' {time, freq, midi(float), nearestMidi, cents, clarity, rms}
                               // 'onset' {time, strength}   'strum-more' {time}   'level' {rms}   'silence' {time}
  analyzeChord(expectedName, {capo=0, candidates?:string[]}) →   // call ~0.2 s after the last 'strum-more'
       { score, matched:boolean, best:{name,score}, strings:[{string, present, level, confident}], rms, heard, sure },
  attackRise(freqs, onsetTime) → dB[] | null,   // how much each frequency jumped at an attack
  roomNoise(): number | null,                    // RMS of the room's own noise
  now(): number               // AudioContext time minus configured input latency
}
// synth.js — Karplus-Strong plucked string; pleasant acoustic-guitar-like tone
export const synth = { pluck(midi, when=now, dur=1.5, gain=0.5), strum(chordName, dir='D', when, {capo=0, muted=false, gain}),
                       click(when, accent=false), note(string, fret, when, dur, {capo}), setVolume(v), stopAll() }
```
Test helper `tests/helpers/signal.js`: `sine`, `pluckedString(midi, seconds, sampleRate)` (harmonic-rich,
decaying), `mixChord(name)`, `noise` — used by audio & game tests and by e2e WAV generation
(`export function toWav(float32, sampleRate): Uint8Array`).

## UI (UI owner)

```js
// diagrams.js — all return live SVG/HTML elements styled by CSS variables
export function chordDiagram(name, {size='md', showFingers=true, leftHanded=false, highlightStrings?:number[], capo=0}): SVGElement
export function fretboardView({frets=12, markers:[{string,fret,label?,color?,pulse?}], leftHanded=false, showNoteNames=false}): SVGElement
export function strumPatternView(pattern, {activeIndex=-1, beatsPerBar=4}): HTMLElement   // arrows + count ("1 & 2 &")
export function tabView(notes /* compact notes */, {activeIndex=-1}): SVGElement
export function guitarAnatomy(), postureDiagram(), handDiagram(kind) : SVGElement  // labelled teaching illustrations
// highway.js — canvas, guitar-hero style; items fall/approach a strike line
export function createHighway(canvas, { chart /*normalized*/, leftHanded=false, lookaheadBeats=4, reducedMotion=false }): {
  render(beatNow: number), setResult(eventIndex, result /* 'perfect'|'good'|'early'|'late'|'wrong'|'miss' */),
  flash(kind), resize(), destroy() }
// Note charts: 6 string lanes (colour per string, thickness hints), gems show fret numbers, sustain tails.
// Strum charts: a chord lane with chord name + mini chord diagram card when the chord changes, plus big
// ↓ / ↑ arrows per strum (muted = ✕), beat/bar lines, and a "next chord" preview. Must be legible at 360px.
```

## Game (GAME owner)

```js
// scoring.js (pure)
export const WINDOWS = { perfect: 0.08, good: 0.16, max: 0.25 }  // seconds
export function judgeTiming(deltaSec): 'perfect'|'good'|'early'|'late'|'miss'
export function summarize(chart, results: Array<{i, result, delta?, detail?}>, {mode, speed, passAccuracy, strays}):
  { accuracy /*0..1*/, score, stars /*0..3*/, maxStreak, counts, timingBias /*avg sec, + = late*/,
    deviceDelay /* {ms, spreadMs, outside?} | null: a large, very even offset is the device, not the player */,
    firstTime /* steps right with no wrong attempt first */, checks /* {chord, timingOnly} accepted strums */,
    weakChords: string[], weakChanges: Array<[from,to]>, weakStrings: number[], tips: string[] }
export function clickBleed(clickTimes, onsetTimes, {reach, spread}) → { bleed, delay }   // the mic hears the app's clicks
// session.js — drives a chart against the listener
export function createSession({ chart, listener, synth, mode:'tempo'|'wait'|'listen', speed=1, guide=true, metronome=true, countInBars=1 }): {
  start(), pause(), resume(), stop(), get beat(), get state(),
  on(evt, fn) → off   // 'judge' {i, event, result, delta, detail} 'tick' {beat} 'countin' {n} 'end' summary 'heard' {...}
}
// 'tempo': clock runs, events judged in their window. 'wait': clock stops at each event until the right
// note/chord is heard (beginner mode); graded on attempts only, never on how long it took.
// 'listen': app plays it, nothing judged (demo).
// Note events: hit when detected nearestMidi == event.midi (octave errors tolerated only if clarity low)
// within the window, or — under a string that is still ringing — when the note's own partials jump at the
// attack (listener.attackRise). Strum events: onset in window, then, once the last string has arrived,
// listener.analyzeChord(event.chord) → matched or 'wrong' with best guess + quiet strings in detail; every
// strum is analysed in both judged modes. A wrong chord in time earns no accuracy. Muted strums: onset only.
// Also: 'notice' {kind:'bleed'|'noisy'}, keepSound(), resume() counts in from the bar line.
// ui/player.js — the complete play experience, reused by lessons, songs, custom songs
export function mountPlayer(container, { chart, passAccuracy=0.7, onDone(summary)?, startMode?, title? }) → cleanup
// Shows: highway, current/next chord diagram, strum pattern, HUD (score, streak, accuracy), controls
// (mode: Listen / Wait for me / Play; speed 50–100%; metronome; guide sound; restart), mic-permission flow,
// headphones hint, and a results screen with stars + specific, kind, actionable feedback from summarize().
```

## Content

```js
// data/lessons/levelN.js
export default { level: N, title, description, lessons: [ Lesson ] }
// Lesson = { id:'l<N>-<nn>', title, summary, minutes, goals:[string], steps:[Step] }
// Step =
//  { type:'text', title, html }                         // friendly prose, short paragraphs, <ul>, <strong>; no scripts/external media
//  { type:'figure', figure:'anatomy'|'posture'|'fretting-hand'|'strumming-hand'|'pick-grip'|'fretboard'|'tab-explained'|'chord-diagram-explained',
//    caption, markers? }   (also 'barre'|'palm-mute'|'fingerstyle-hand'|'capo'|'restring')
//  { type:'chord', chord:'Em', tips:[string], commonMistakes:[string] }   // diagram + hear it + "check my chord" with mic
//  { type:'strum', pattern:'D-DU-UDU', beatsPerBar:4, bpm, tips:[string] } // animated pattern + hear it
//  { type:'exercise', title, instructions, chart:{compact chart}, passAccuracy:0.6..0.85, startMode:'wait'|'tempo' }
//  { type:'drill', drill:'chord-change', chords:['Em','Am'], seconds:60, target:20 }
//  { type:'drill', drill:'tuner', listenOnly? } | { type:'drill', drill:'scale', root:'A', scale:'minorPentatonic', bpm }
//  { type:'drill', drill:'ear', mode:'major-minor'|'chord-id'|'home'|'progression'|…, questions, pass, title, chords? }
//  { type:'drill', drill:'backing', key:'A', progression:'minor-pop', bpm, title }      // the backing band, preset
//  { type:'drill', drill:'record', title, listenFor:[string], chart?, seconds? }        // record yourself and compare
//  { type:'quiz', questions:[{ q, options:[string], answer:index, explain }] }
// data/curriculum.js
export const LEVELS: Array<level modules>, export function getLesson(id), export function allLessons(),
export function nextLesson(id), export function isUnlocked(id, state)   // linear unlock; everything unlockable via settings "unlock all"
// data/songs/*.js: export default [ Song ];  Song = compact chart + { artist:'Traditional'|'Original', style:'traditional'|'indian'|
//   'bollywood-style'|'pop'|'rock'|'fingerstyle'|'blues', difficulty:1..5, level /*min course level*/, about, tips:[string],
//   arrangement:'melody'|'chords'|'fingerstyle' }
// data/songs.js: export const SONGS, export function getSong(id)  (also resolves custom songs via store)
// data/reference.js: export default [ { id, title, category, html } ]  — the "everything else" handbook.
```

### Curriculum outline (≈ 7–8 lessons per level, each 8–20 min, every lesson ends with something played and heard)

0. **Start here** — parts of the guitar; sitting & holding; holding a pick; tuning with the built-in tuner; reading
   chord boxes, tab and the game highway; first plucked notes on open strings; fretting cleanly; finger soreness & practice habits.
1. **First notes, first chords** — notes on strings 1–3; a first melody; counting 1-2-3-4; Em and Am (and easy 1–2 finger
   versions); down-strums in time; first chord change; first song.
2. **Open chords** — E, A, D, G, C; anchor & pivot fingers; one-minute changes; bass-strum; 3- and 4-chord songs.
3. **Strumming & rhythm** — eighth notes, up-strums, the "D-DU-UDU" pattern, 3/4 time, muted/percussive strum, Dm, E7 A7 D7 B7 G7,
   dynamics; playing while counting aloud; triplets and the shuffle.
4. **Colour chords, capo & song craft** — Fmaj7 → small-barre F, sus2/sus4, add9, slash chords, capo & transposing, song
   forms (intro/verse/chorus), typical Bollywood ballad strums (6/8 & 4/4 16ths lite), typical pop progressions (I–V–vi–IV…).
5. **Barre & power chords** — full F, E-shape and A-shape barre (Bm, F#m, B, Bb…), endurance tips, power chords, palm muting,
   rock rhythm, moving shapes anywhere, movable 7 / m7 / maj7 shapes.
6. **Fingerstyle** — p-i-m-a, arpeggio patterns, picking chords in 4/4 and 6/8, travis-style thumb, a solo arrangement.
7. **Scales & lead** — A minor pentatonic box 1, alternate picking, hammer-ons/pull-offs/slides, major scale, the blues,
   simple licks, improvising over a backing (the backing band is embedded in the lesson), pentatonic boxes 2 and 3.
8. **Theory you'll actually use & playing by ear** — keys, chord families, Nashville numbers, finding the key of a song,
   working out chords by ear, 16th-note strumming, writing your own chart in My Songs, where to go next, maintenance (strings).

## Tools (TOOLS owner)

- **Tuner**: big needle/strobe, auto string detection + manual string select, cents, "tune up/down" wording, reference tones.
- **Chord library**: searchable/filterable grid of every chord in CHORDS, detail panel with diagram, hear it (strum + arpeggio),
  **Check my chord** (strum → per-string hint), fingering tips.
- **Tools hub** (`#/tools/<id>`): `metronome` (tap tempo, accents, subdivisions), `changes` (one-minute chord-change trainer,
  counts changes with the mic and saves bests), `strum` (strumming trainer: pick a pattern/bpm, judged on timing),
  `ear` (ear training: higher/lower, identify chord major vs minor, identify chord among set, interval — synth only),
  `scales` (scale explorer on fretboard + play-along with mic), `fretboard` (note-finding game with mic), `capo` (capo/transpose calculator),
  `backing` (pick key/progression/bpm → synth backing loop to jam over).
- **My Songs**: editor to create/edit/delete a chart: title, bpm, time signature, capo, sections (name, repeat, own strum),
  bars of chords (tap-to-add from the palette, or any chord name typed), words per bar, strum pattern picker; "Paste a
  chord sheet" (`parseChordSheet` in tools/theory.js) turns chords-over-words text into sections; transposes with one
  spelling; drafts are autosaved (`kg.drafts.v1`); plays in the same player. Import/export as JSON text.

## Shell (SHELL owner)

- **Home**: greeting, streak, "Continue: <next lesson>", today's practice plan (core/plan.js builds a 10/20/30-minute routine:
  warm-up → review drill → new lesson → song), quick links, first-run onboarding (mic test, tune the guitar).
- **Learn**: the level path with locked/unlocked/done states and progress rings.
- **Lesson**: step-by-step runner rendering every Step type above (uses ui/diagrams, ui/player, tools drills), saves furthest
  step, awards XP, marks done, shows next lesson.
- **Songs**: library with filters (style, difficulty), stars, plus custom songs; `#/song/<id>` (GAME owns) shows about/tips then player.
- **Progress**: XP level, streak calendar, practice minutes, lessons done, song stars, drill bests charts, achievements.
- **Reference**: searchable handbook from data/reference.js. **Settings**: left-handed, mic device, input-latency calibration,
  A4, volumes, daily goal, unlock all, export/import/reset data.
- **PWA**: manifest + service worker that precaches every file (cache-first, versioned), SVG/PNG icons generated in-repo.

## Visual design

Dark "stage" theme, warm amber/orange primary (wood & string), teal accent for correct, coral for errors; high contrast,
large type in play mode; one colour per string used consistently in highway, tab and fretboard
(6:#e5484d 5:#f5a524 4:#f2d94e 3:#3dd68c 2:#4cc2ff 1:#b18cff). CSS custom properties in `:root`; system font stack.
Respect `prefers-reduced-motion`. No emoji as the only carrier of meaning; all controls have text labels/aria-labels.
