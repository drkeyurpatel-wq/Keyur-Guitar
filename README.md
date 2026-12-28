# Guitar Teacher

A complete guitar course that runs in the browser. It teaches an adult beginner from "which way up does
it go" to barre chords, fingerstyle, lead playing and working songs out by ear. Lessons are animated
guitar-hero style, and the app listens through the microphone while you play and tells you what to fix.

It is written for a hobbyist with a steel-string acoustic who likes Bollywood/Hindi music and English
pop and rock, and it is meant to be the only resource you need.

- **82 lessons in 9 levels**: Start here, First notes and chords, Open chords, Strumming and rhythm,
  Colour chords and capo, Barre and power chords, Fingerstyle, Scales and lead, Theory and playing by ear.
- **70 songs to play along with**: traditional and public-domain tunes, Indian traditional pieces, and
  original songs written in Bollywood, pop, rock and blues styles. No copyrighted songs or lyrics.
  **16 of them are songs to strum and sing**, with the words shown bar by bar and the tune played by the
  app: ten traditional songs (Amazing Grace, Oh! Susanna, Auld Lang Syne, Silent Night, the aarti Om Jai
  Jagdish Hare and others) and six of the app's own songs with words and tunes written for them, three in
  Hindi and three in English.
- **A play-along "highway"** for every exercise and song, with three modes: *Listen* (the app plays it),
  *Wait for me* (the music waits until you play the right thing) and *Play* (in time, scored, with stars).
- **Tools**: tuner, chord library with "Check my chord" (82 chord shapes, and a playable shape built on
  demand for any other chord name: F#7, Bbmaj7, C/E…), metronome, one-minute chord changes, strumming
  trainer, ear training (including "find the key" and "which progression"), scale explorer, note finder,
  capo and transpose, backing band.
- **My Songs**: put any song you know into the app. Paste or type a chord sheet (chords above the words)
  and it becomes a playable chart with sections, the words on screen and a diagram for every chord; or
  build it bar by bar. Transpose it and play it in the same player.
- **A 30-article handbook**, a daily practice plan (10, 20 or 30 minutes), streaks, badges and progress charts.
- **Works offline** once opened, installs to the home screen, and runs on phones, tablets and desktops.

There is no account and no server. Progress is stored in the browser, and microphone sound is analysed
on the device and never uploaded. Nothing is recorded, with one exception you start yourself: a few
lessons have a "record yourself and compare" step, whose short clip stays in the page's memory and is
discarded when you leave the step.

## Run it locally

You need a browser and any static file server. Nothing is installed or built.

```sh
python3 -m http.server 8080      # or: npm start
# open http://localhost:8080
```

Opening `index.html` straight from the disk (`file://`) does not work: browsers block ES modules and
the microphone there. `localhost` counts as a secure address, so the microphone works without HTTPS.

Use a current Chrome, Edge, Safari or Firefox. The first screen walks you through a microphone test
and tuning.

## Put it on the web

Copy the repository to any static host: GitHub Pages, Netlify, Cloudflare Pages, Vercel, an S3 bucket,
or a folder on your own web server. All paths are relative, so it also works from a sub-folder such as
`https://name.github.io/guitar/`.

1. Run `npm run precache` (see "Offline copy" below).
2. Upload `index.html`, `manifest.webmanifest`, `sw.js`, `css/`, `js/` and `icons/`. The `tests/`,
   `docs/` and `scripts/` folders are not needed by the running app.
3. Serve it over **HTTPS**. Browsers only allow the microphone, and the offline copy, on HTTPS.

For GitHub Pages: push to the repository, then Settings → Pages → "Deploy from a branch", choose the
branch and the `/ (root)` folder.

To use it like an app on a phone, open the site and choose "Add to Home Screen" (Safari) or "Install
app" (Chrome).

### Offline copy

`sw.js` is a service worker that saves every file of the app on the device the first time it is
opened. The list of files and a version stamp are generated:

```sh
npm run precache     # node scripts/gen-precache.mjs
```

Run this after changing any file and before every deployment (`npm test` runs it first, so a tested
copy is always current). The version is a hash of all the files, and it is the only way browsers that
already have the app learn there is a new one: the worker serves each version strictly from its own
saved copy and never mixes files of two versions. A new version is downloaded in the background, all
files or none, and used the next time the app is opened, or straight away from Settings → "Check for
updates". If the app ever fails to start, the start screen offers "Repair and reload" after a few
seconds, which discards the offline copy (not your progress) and loads everything afresh.

On `localhost` the service worker always prefers the network, so you never see stale files while
developing.

## How the listening works

Everything is done in the browser with the Web Audio API; there is no machine-learning model and no
network call. The microphone is opened with echo cancellation, noise suppression and automatic gain
switched off, because those are designed for speech and damage a guitar's sound.

| What | How | File |
| --- | --- | --- |
| Single notes (tuner, melodies, scales) | McLeod pitch method: a normalised autocorrelation that finds the period of the wave. Tested from E2 to E5 to within a few cents. | `js/audio/pitch.js` |
| When you played | An onset detector takes a short spectrum every 6 ms and looks for frequency bins that rise above their own recent level (spectral flux), each bin against its own noise floor. That finds a strum on top of a chord that is still ringing, also over room noise. One strum gives one onset, however slowly the pick crosses the strings (in chord charts strings up to 0.1 s apart are one strum). | `js/audio/onset.js` |
| Which chord | A spectrum (FFT) of about 0.2 seconds after the last string of the strum is folded into twelve pitch classes and compared with the expected chord and its likely confusions. Chords that differ by one note (G and G7, E and E7) are told apart on that note alone. Every strum is checked, in Wait for me as in Play. | `js/audio/chroma.js` |
| Which string is quiet | The level of each string's own harmonics is measured against the rest of the chord. | `js/audio/chroma.js` |
| Putting it together | The listener polls the microphone every 20 ms and emits pitch, onset and level events. The session lines these up with the chart and judges each note or strum as perfect, good, early, late, wrong or missed. | `js/audio/listener.js`, `js/game/session.js`, `js/game/scoring.js` |

### What it can and cannot hear

Be realistic about this; the app's wording is deliberately cautious for the same reasons.

- **Single notes are reliable.** The tuner and melody scoring can be trusted.
- **Chords are a good guess, not a verdict.** It can usually tell a right chord from a wrong one and often
  which string is quiet, but closely related chords (C and Am, G and Em) can occasionally pass for each
  other, G7 played where G is wanted still passes (its one extra note is too faint in a strum), and a
  muted string whose notes are doubled by another string usually goes unnoticed: "Check my chord" names
  the strings it heard and the ones it did not check. "Check string by string" is the precise check,
  and it is the one offered first the first time each chord is met.
  A strum that is in time but the wrong chord earns nothing.
- **Strum direction cannot be heard.** Only the timing of a strum is judged. Dynamics, palm muting,
  hammer-ons, pull-offs, slides, bends and which picking-hand finger you use are not judged either. The
  lessons on dynamics, palm muting and legato have a "record yourself and compare" step instead: you
  record a few seconds, play it back next to the app's version and judge it against a short checklist.
- **Soft up-strums, muted "chucks" and fast sixteenth-note strumming** are sometimes missed, more so in a
  noisy room: ordinary strumming is heard down to about 20 dB above the room's noise, very soft
  up-strums need a quieter room. The app warns before a song when the room is loud. Pass marks for
  those exercises are set lower.
- **A note over a string that is still ringing** an octave or a twelfth below is recognised from its
  attack when the pitch detector cannot separate the two; a very soft note over a loud ringing string
  can still be missed. Resting the hand on the strings first always works.
- **The microphone also hears the app.** In Play mode the guide sound is silent unless you switch on "I'm
  wearing headphones". During the count-in the app checks whether the microphone hears its own clicks
  (also through a late Bluetooth speaker) and mutes the metronome if so; the strumming trainer does the
  same. With speakers, keep the volume low.
- **Timing depends on the device.** Bluetooth headphones and speakers add a large delay; wired
  headphones are better. When every note lands late by the same amount, the results screen says it
  looks like device delay and offers "Adjust for this delay"; Settings → Timing delay → "Measure the
  delay" measures it (on headphones, clap or tap the guitar on each click).
- **Wait for me is not timed.** A step that is right at the first attempt is full marks however long it
  took; wrong attempts before it lower the mark.
- **Tune first.** An out-of-tune guitar confuses the chord check.
- **Tested with generated audio, not with every real guitar and phone.** The automated tests feed
  synthesised guitar sound through a fake microphone. Real rooms and real microphones score lower than
  that; if the app seems harsh, slow the song down or use Wait for me mode.

## Tests

```sh
npm test         # 261 unit tests, Node 20 or newer, no dependencies (also refreshes the offline file list)
npm run e2e      # browser smoke test, six to nine minutes; needs Playwright
npm run e2e:full # the same, plus every step of every lesson at phone and desktop sizes
```

`npm test` covers music theory and every chord shape, chart expansion, the saved-progress store, pitch,
chord and onset detection on synthesised signals (noisy rooms, soft attacks and slow strums included),
the listener against a fake microphone, scoring, the play session, the practice plan, badges, the
tools' logic, the offline file list, and a validator that checks every lesson, song and handbook
article.

`npm run e2e` (`tests/e2e/smoke.mjs`) starts its own server and drives headless Chromium:

1. opens every route, tool, chord page, handbook article, song and lesson at 390x844 and 1280x800 and
   fails on any console error or warning, uncaught exception, failed request, empty page, broken in-app
   link or sideways scrolling;
2. steps through the first lesson of each level with the Next button (every lesson with `--full`);
3. plays songs through a fake microphone fed with a generated performance: a melody in Play and Wait
   for me modes, a strummed song, an eighth-note strumming song in a noisy room, a deliberately wrong
   performance (which must score near zero), a performance that is 150 ms late throughout (which must
   be recognised as device delay and corrected with one tap), a lesson exercise that must pass, and
   Listen mode;
4. leaves eight different views in the middle of playing and checks the microphone, sound and animation
   all stop;
5. reloads the app with the network off.

It exits non-zero if anything fails. Playwright is not a dependency of the app; install it when you want
to run this (`npm i -D playwright && npx playwright install chromium`) or point `PLAYWRIGHT_PATH` at an
existing copy. Two extra switches are handy when writing content:

```sh
node tests/e2e/smoke.mjs --exercise=l2-08:6          # play one lesson exercise note-perfectly, print the score
node tests/e2e/smoke.mjs --song=pop-paper-boats:wait # the same for a song (id:mode:correct|wrong|silent|late|noisy)
```

## Project layout

```
index.html              the single page
css/styles.css          all shared styling (design tokens and components; see docs/STYLEGUIDE.md)
sw.js, manifest.webmanifest, icons/     offline copy and install-to-home-screen
js/app.js               shell, navigation and hash router
js/core/                pure logic: music.js (notes, chord shapes, scales), chart.js (playable charts),
                        store.js (saved progress), plan.js (daily plan), dom.js (small DOM helpers)
js/audio/               microphone, pitch / chord / onset detection, listener, plucked-string synth
js/game/                scoring.js and session.js: judging a performance against a chart
js/ui/                  highway.js (the falling-notes canvas), player.js (the whole play-along screen),
                        diagrams.js (chord boxes, fretboards, tab, strum patterns, illustrations)
js/tools/               tuner, metronome, trainers, ear training, scales, capo, backing band, lesson drills
js/views/               one module per screen (home, learn, lesson, songs, song, tuner, chords, tools,
                        mysongs, progress, reference, settings)
js/data/lessons/        level0.js … level8.js: the course
js/data/songs/          the song library, one file per style
js/data/reference.js    the handbook
js/data/achievements.js badges
scripts/                gen-precache.mjs (offline file list), gen-icons.mjs (PNG icons from the SVG)
tests/                  unit tests (*.test.js), helpers/signal.js (synthesised guitar), e2e/smoke.mjs
docs/                   ARCHITECTURE.md (module contracts and data formats), STYLEGUIDE.md,
                        screenshots/ (home, learn, a lesson exercise, the song player, tuner and chord
                        library at 390x844 and 1280x800)
```

There is no framework and no build step: plain ES modules, loaded directly by the browser. Modules in
`js/core/`, `js/game/`, most of `js/audio/` and `js/tools/theory.js` touch neither the DOM nor Web
Audio, which is why they can be unit-tested in Node.

Routes are hash-based: `#/home`, `#/learn`, `#/lesson/<id>`, `#/songs`, `#/song/<id>`, `#/tuner`,
`#/chords`, `#/chords/<name>`, `#/tools/<tool>`, `#/mysongs`, `#/progress`, `#/reference/<id>`,
`#/settings`.

## Adding a song

The quickest way needs no code: **My Songs** in the app has an editor for chord charts, and exports
and imports them as text.

To add a song to the built-in library, add an object to one of the files in `js/data/songs/`:

```js
{
  id: 'pop-my-new-song',            // lowercase with dashes, unique across all songs and lesson exercises
  title: 'My New Song',
  artist: 'Original',               // 'Original' or 'Traditional'
  style: 'pop',                     // traditional | indian | bollywood-style | pop | rock | fingerstyle | blues
  arrangement: 'chords',            // melody | chords | fingerstyle
  difficulty: 2,                    // 1 to 5
  level: 2,                         // the course level at which it appears under "Ready for me"
  about: 'One or two sentences about the piece.',
  tips: ['Keep the strumming hand moving.'],

  bpm: 84, beatsPerBar: 4, capo: 0,
  kind: 'chords',
  bars: ['G', 'G', ['C', 'D'], 'G'],   // one entry per bar; an array splits the bar evenly
  pattern: 'D-DU-UDU',                 // one character per slot: D down, U up, x muted, - nothing
  repeat: 2,
}
```

- The pattern length sets the grid: 4 characters are quarter notes in 4/4, 8 are eighths, 16 are
  sixteenths; 6 characters with `beatsPerBar: 3` are eighths in 3/4. A bar can carry its own pattern:
  `{ chord: 'G', pattern: 'D---D---' }`.
- A song to sing is written in `sections` instead of `bars`: `{ name, bars, lyrics, melody, pattern, repeat }`
  per section. `part()` in `js/data/songs/traditional.js` builds one from rows of
  `[chords, words of the bar, tune of the bar]`; see `js/data/songs/singalong.js`.
- Any chord name works; the ones listed at the top of `js/core/music.js` have hand-made shapes.
- A melody uses `kind: 'notes'` and `notes: [[string, fret, beats], ['r', beats], …]`, with string 6 as
  the low E and string 1 as the high e. In `js/data/songs/traditional.js`, the `tune()` helper turns
  note names into that form and checks that every bar adds up.
- Fingerstyle and mixed pieces use `kind: 'events'`; see `docs/ARCHITECTURE.md`.
- Only add music you have the right to publish: traditional and public-domain tunes or your own work.

Then run `npm test` (the validator names any problem in plain words), try it with
`node tests/e2e/smoke.mjs --song=pop-my-new-song`, and run `npm run precache`.

## Adding a lesson

Lessons live in `js/data/lessons/level<N>.js`. Each file exports `{ level, title, description, lessons }`,
and a lesson is:

```js
{
  id: 'l2-10',                      // 'l<level>-<number>'; lessons unlock in the order they are listed
  title: 'A new chord: D minor',
  summary: 'One sentence shown on the lesson card.',
  minutes: 12,
  goals: ['Play Dm cleanly', 'Change between Am and Dm'],
  steps: [
    { type: 'text', title: 'Why Dm', html: '<p>Short paragraphs. <strong>Bold</strong>, lists and emphasis only.</p>' },
    { type: 'figure', figure: 'fretboard', caption: 'Where the notes are', markers: [{ string: 1, fret: 1, label: 'F' }] },
    { type: 'chord', chord: 'Dm', tips: ['Arch the fingers.'], commonMistakes: ['Finger 1 touching string 2.'] },
    { type: 'strum', pattern: 'D-DU-UDU', beatsPerBar: 4, bpm: 70, tips: ['The hand never stops.'] },
    { type: 'drill', drill: 'chord-change', chords: ['Am', 'Dm'], seconds: 60, target: 20 },
    { type: 'quiz', questions: [{ q: 'Which strings does Dm use?', options: ['All six', 'The thinnest four'], answer: 1, explain: 'Strings 4 to 1.' }] },
    { type: 'exercise', title: 'Am to Dm', instructions: 'Two bars each.', startMode: 'wait', passAccuracy: 0.65,
      chart: { id: 'l2-10-am-dm', bpm: 66, beatsPerBar: 4, kind: 'chords', bars: ['Am', 'Am', 'Dm', 'Dm'], pattern: 'D-D-D-D-' } },
  ],
}
```

- Step types are `text`, `figure`, `chord`, `strum`, `exercise`, `drill` and `quiz`. Drills are
  `chord-change`, `tuner`, `scale`, `ear` (a fixed number of ear-training questions with a pass mark),
  `backing` (the backing band preset to a key and progression) and `record` (record yourself and compare
  with a reference chart). Figures are `anatomy`, `posture`, `fretting-hand`, `strumming-hand`,
  `pick-grip`, `fretboard`, `tab-explained`, `chord-diagram-explained`, `barre`, `palm-mute`,
  `fingerstyle-hand`, `capo` and `restring`.
- A tool named in bold in lesson text (`<strong>Metronome</strong>`, `<strong>My Songs</strong>`) becomes
  a link automatically; `<a href="#/tools/ear">` also works.
- An exercise chart is written exactly like a song chart. Give it an id that starts with the lesson id.
  `passAccuracy` must be between 0.6 and 0.85; use the low end for anything involving chords.
- Every lesson needs at least one thing to play, and should end with one.
- HTML in a lesson may not contain images, scripts, links to other sites or form elements.

Run `npm test`, then `node tests/e2e/smoke.mjs --exercise=l2-10:7` to see the exercise scored against a
note-perfect performance, and `npm run precache` before publishing.

## Privacy and data

- Nothing leaves the device. There are no analytics, no accounts and no external requests of any kind.
- Two open copies (two tabs, or a tab and the installed app) share the same progress and pick up each
  other's changes. If the browser refuses to save (storage full, private browsing) the app says so once.
- Progress is kept in the browser's `localStorage` (keys `kg.v1`, `kg.ui.v1`, `kg.player.v1`, and `kg.drafts.v1` for unsaved My Songs charts). Clearing
  site data erases it, and it does not follow you to another browser or device. Settings → "Save a
  backup file" and "Restore a backup" move it by hand.

## Known limitations

- The listening has been verified with synthesised audio through a fake microphone, not with a range of
  real guitars, rooms and phones. See "What it can and cannot hear".
- It has been exercised in desktop Chromium at phone and desktop sizes only. Safari on iOS, Firefox and
  real touch devices have not been tested.
- The songbook has one traditional Hindi song with its tune (Om Jai Jagdish Hare). Other well-known
  bhajans were left out because their tunes could not be checked note by note in this build, and film
  songs cannot be included at all; My Songs is the route to those.
- The words and tunes of the app's own songs, and the chords set to Om Jai Jagdish Hare, were written
  for this app and have not been tried by singers.
- Chords built on demand (outside the 82 library shapes) are reasonable movable shapes, not always the
  fingering a teacher would choose; a few rare chord types are shown as their nearest simpler chord, and
  the app says so.
- My Songs edits chord charts only; an imported melody can be played and retitled but not edited note by note.
- The technique illustrations are schematic drawings, not photographs or video.
