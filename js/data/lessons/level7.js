// data/lessons/level7.js — Level 7: Scales & lead.
// Schema: docs/ARCHITECTURE.md → Content. Validated by tests/data.test.js.
//
// Scale shapes are written once as [string, fret] lists and turned into charts by the helpers below,
// so every exercise uses exactly the frets shown in the lesson's fretboard figure.

// A minor pentatonic, box 1 (5th position), low to high.
const AM_PENT = [[6, 5], [6, 8], [5, 5], [5, 7], [4, 5], [4, 7], [3, 5], [3, 7], [2, 5], [2, 8], [1, 5], [1, 8]];
// The next two positions of the same five notes (lesson 10).
const AM_PENT_2 = [[6, 8], [6, 10], [5, 7], [5, 10], [4, 7], [4, 10], [3, 7], [3, 9], [2, 8], [2, 10], [1, 8], [1, 10]];
const AM_PENT_3 = [[6, 10], [6, 12], [5, 10], [5, 12], [4, 10], [4, 12], [3, 9], [3, 12], [2, 10], [2, 13], [1, 10], [1, 12]];
// A blues scale: the same box plus the "blue note" (D#/Eb) on string 5 fret 6 and string 3 fret 8.
const A_BLUES = [[6, 5], [6, 8], [5, 5], [5, 6], [5, 7], [4, 5], [4, 7], [3, 5], [3, 7], [3, 8], [2, 5], [2, 8], [1, 5], [1, 8]];
// One octave of C major and of G major in open position.
const C_MAJOR = [[5, 3], [4, 0], [4, 2], [4, 3], [3, 0], [3, 2], [2, 0], [2, 1]];
const G_MAJOR = [[6, 3], [5, 0], [5, 2], [5, 3], [4, 0], [4, 2], [4, 4], [3, 0]];

/** Move a shape along the neck by a number of frets. */
const shift = (shape, frets) => shape.map(([s, f]) => [s, f + frets]);

/** Up the shape and back down in equal notes; the last note is held to the end of its 4/4 bar. */
function upDown(shape, beats) {
  const path = [...shape, ...shape.slice(0, -1).reverse()];
  const used = (path.length - 1) * beats;
  const last = 4 - (used % 4);
  return path.map(([s, f], idx) => [s, f, idx === path.length - 1 ? last : beats]);
}

/** "Threes": 1-2-3, 2-3-4, 3-4-5 … in eighth notes, finishing on a held note. */
function threes(shape, finish) {
  const out = [];
  for (let i = 0; i + 2 < shape.length; i++) {
    for (const [s, f] of shape.slice(i, i + 3)) out.push([s, f, 0.5]);
  }
  const used = out.length * 0.5;
  out.push([finish[0], finish[1], 4 - (used % 4)]);
  return out;
}

const fretboardMarkers = (shape, names, roots) =>
  shape.map(([string, fret], idx) => ({ string, fret, label: names[idx], root: roots.includes(names[idx]), pulse: roots.includes(names[idx]) }));

const REST_BAR = ["r", 4];

// ---- the five licks of lesson 7 (all inside A minor pentatonic box 1; one bar each) -------------------
const LICK_QUESTION = [[3, 5, 0.5], [3, 7, 0.5], [2, 5, 1], [2, 8, 0.5], [2, 5, 0.5], [3, 7, 1]];
const LICK_HOME = [[1, 8, 0.5], [1, 5, 0.5], [2, 8, 0.5], [2, 5, 0.5], [3, 7, 0.5], [3, 5, 0.5], [4, 7, 1]];
const LICK_GROWL = [[6, 5, 1], [6, 8, 0.5], [5, 5, 0.5], [5, 7, 1], [6, 5, 1]];
const LICK_CLIMB = [[4, 7, 0.5], [3, 5, 0.5], [3, 7, 0.5], [2, 5, 0.5], [2, 8, 0.5], [1, 5, 1.5]];
const LICK_REPEATER = [[2, 8, 0.5], [2, 5, 0.5], [3, 7, 0.5], [2, 8, 0.5], [2, 5, 0.5], [3, 7, 0.5], [2, 5, 1]];

const shiftNotes = (notes, frets) => notes.map((n) => (n[0] === "r" ? n : [n[0], n[1] + frets, n[2]]));

export default {
  level: 7,
  title: "Scales & lead",
  description: "Single-note playing: alternate picking, the A minor pentatonic box, hammer-ons, pull-offs and slides, the major scale, the blues, licks and your first improvised solos.",
  lessons: [
    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-01",
      title: "One note at a time: alternate picking",
      summary: "Pick the plectrum back up and learn the down-up picking motion that makes melodies and solos flow, plus the one-finger-per-fret hand position.",
      minutes: 12,
      goals: [
        "Pick single strings with strict down-up alternate picking",
        "Use one finger per fret in 5th position",
        "Keep both hands synchronised on eighth notes",
      ],
      steps: [
        {
          type: "text",
          title: "From rhythm guitar to lead guitar",
          html: `<p>Chords are <strong>rhythm guitar</strong>. Melodies, fills between the lines of a song and solos are <strong>lead guitar</strong>: one note at a time. You played a few simple melodies back in Level 1. Now you will learn to do it properly, with the technique that lets you play smoothly at any speed.</p>
<p>You do not need to become a soloist. But a hobby guitarist who can play the tune of a song, add a small fill at the end of a line, or noodle happily over a backing track has a lot more fun. That is what this level is for.</p>
<p>Pick your plectrum back up for this level.</p>`,
        },
        {
          type: "text",
          title: "Alternate picking: down, up, down, up",
          html: `<p>When you strummed eighth notes, your hand went down on the beat and up on the “and”. <strong>Alternate picking</strong> is exactly the same motion, shrunk to a single string:</p>
<ul>
<li><strong>Down</strong>-stroke on the beat (1, 2, 3, 4)</li>
<li><strong>Up</strong>-stroke on the “and”</li>
</ul>
<p>Why bother? Because the pick has to come back up anyway. If it plays a note on the way, you get two notes for the effort of one. Players who only pick downwards hit a speed wall very early.</p>
<p><strong>How it should feel:</strong></p>
<ul>
<li>Only the very tip of the pick touches the string, a millimetre or two.</li>
<li>The movement is tiny and comes from the wrist, like shaking water off your fingers very gently.</li>
<li>You may rest the heel of your hand lightly on the bridge or the lower strings for stability.</li>
</ul>
<p><strong>Usual mistakes:</strong> digging the pick in too deep (it gets stuck on up-strokes), and two down-strokes in a row whenever the string changes. Say “down, up, down, up” aloud at first. The app cannot hear pick direction, only you can keep yourself honest.</p>`,
        },
        {
          type: "figure",
          figure: "pick-grip",
          caption: "A reminder of the grip: the pick rests on the side of your index finger with the thumb flat on top, and only a couple of millimetres of the tip showing. For single notes, hold it a little more firmly than for strumming.",
        },
        {
          type: "exercise",
          title: "Down-up on open strings",
          instructions: "Eighth notes: two notes per click, strictly down-up-down-up. Four notes on string 1, four on string 2, then string 3 and back. Keep the alternation going when you change string.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-01-alt-open",
            title: "Down-up on open strings",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [1, 0, 0.5], [1, 0, 0.5], [1, 0, 0.5], [1, 0, 0.5], [2, 0, 0.5], [2, 0, 0.5], [2, 0, 0.5], [2, 0, 0.5],
              [3, 0, 0.5], [3, 0, 0.5], [3, 0, 0.5], [3, 0, 0.5], [2, 0, 0.5], [2, 0, 0.5], [2, 0, 0.5], [2, 0, 0.5],
              [1, 0, 0.5], [1, 0, 0.5], [2, 0, 0.5], [2, 0, 0.5], [3, 0, 0.5], [3, 0, 0.5], [2, 0, 0.5], [2, 0, 0.5],
              [1, 0, 4],
            ],
          },
        },
        {
          type: "text",
          title: "5th position: one finger per fret",
          html: `<p>Most lead playing happens higher up the neck, where the frets are closer together. Slide your hand up so that your <strong>first finger sits at fret 5</strong> (the second dot on most guitars is at fret 5). This is called <strong>5th position</strong>.</p>
<p>Now each finger owns one fret:</p>
<ul>
<li>Finger 1: fret 5</li>
<li>Finger 2: fret 6</li>
<li>Finger 3: fret 7</li>
<li>Finger 4 (little finger): fret 8</li>
</ul>
<p>Thumb behind the neck, roughly behind finger 2. Fingers curved and hovering close to the strings. When you play a higher fret on the same string, <strong>leave the lower fingers down</strong>. It keeps the hand steady and makes coming back down effortless.</p>
<p>Your little finger will feel weak and clumsy. Everyone's does. It gets strong surprisingly quickly if you insist on using it instead of sliding finger 3 up to do its job.</p>`,
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "5th position on string 1: finger 1 on fret 5, finger 2 on fret 6, finger 3 on fret 7 and finger 4 on fret 8. The same four frets apply on every string.",
          markers: [
            { string: 1, fret: 5, label: "1" },
            { string: 1, fret: 6, label: "2" },
            { string: 1, fret: 7, label: "3" },
            { string: 1, fret: 8, label: "4" },
          ],
        },
        {
          type: "exercise",
          title: "Four fingers, four frets",
          instructions: "String 1: frets 5, 6, 7, 8 with fingers 1, 2, 3, 4, then back down. Repeat on string 2. The app waits for each note, so place each finger just behind its fret.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l7-01-four-fingers",
            title: "Four fingers, four frets",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [1, 5, 1], [1, 6, 1], [1, 7, 1], [1, 8, 1],
              [1, 8, 1], [1, 7, 1], [1, 6, 1], [1, 5, 1],
              [2, 5, 1], [2, 6, 1], [2, 7, 1], [2, 8, 1],
              [2, 8, 1], [2, 7, 1], [2, 6, 1], [2, 5, 1],
            ],
          },
        },
        {
          type: "exercise",
          title: "The spider",
          instructions: "The same four frets in eighth notes with alternate picking, climbing strings 3, 2, 1 and coming back down. Both hands must move at exactly the same moment. That is the real skill here.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l7-01-spider",
            title: "The spider",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [3, 5, 0.5], [3, 6, 0.5], [3, 7, 0.5], [3, 8, 0.5], [2, 5, 0.5], [2, 6, 0.5], [2, 7, 0.5], [2, 8, 0.5],
              [1, 5, 0.5], [1, 6, 0.5], [1, 7, 0.5], [1, 8, 0.5], [1, 8, 0.5], [1, 7, 0.5], [1, 6, 0.5], [1, 5, 0.5],
              [2, 8, 0.5], [2, 7, 0.5], [2, 6, 0.5], [2, 5, 0.5], [3, 8, 0.5], [3, 7, 0.5], [3, 6, 0.5], [3, 5, 0.5],
              [3, 5, 4],
            ],
          },
        },
        {
          type: "text",
          title: "A warm-up for life",
          html: `<p>The spider is not music, but one minute of it at the start of a practice session wakes up all four fingers and locks your two hands together. Many guitarists play some version of it every day for decades.</p>
<p>Keep it slow enough to be clean. Speed is simply what accuracy turns into when you repeat it.</p>`,
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-02",
      title: "The A minor pentatonic box",
      summary: "Five notes, two per string, one hand position. The most useful scale shape on the guitar and the home of a million solos.",
      minutes: 15,
      goals: [
        "Know what a scale is and why the pentatonic is special",
        "Play A minor pentatonic box 1 up and down from memory",
        "Find the three root notes (A) inside the box",
      ],
      steps: [
        {
          type: "text",
          title: "What is a scale?",
          html: `<p>A <strong>scale</strong> is a set of notes that sound good together, arranged in order from low to high. Think of it as the alphabet that melodies are spelled with. If a song is “in A minor”, its tune is made almost entirely from the notes of an A minor scale.</p>
<p>The <strong>minor pentatonic</strong> scale has only five different notes (<em>penta</em> means five). It is the friendliest scale in music for one reason: <strong>none of its notes clash</strong> with the chords of the key. Whatever you play from it, in whatever order, sounds reasonable. That makes it the perfect scale for learning to improvise.</p>
<p>It is also ancient and universal. The same five-note idea appears in blues and rock, in folk music from every continent, and in Indian music too (several well-loved ragas are five-note scales).</p>
<p>In A minor pentatonic the five notes are <strong>A, C, D, E, G</strong>.</p>`,
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "A minor pentatonic, box 1. Two notes on every string. Fret 5 is always finger 1. Fret 7 is finger 3. Fret 8 is finger 4. The pulsing dots are the root note A.",
          markers: fretboardMarkers(AM_PENT, ["A", "C", "D", "E", "G", "A", "C", "D", "E", "G", "A", "C"], ["A"]),
        },
        {
          type: "text",
          title: "The shape, string by string",
          html: `<p>Put your hand in 5th position (first finger at fret 5). There are exactly two notes on each string:</p>
<ul>
<li><strong>String 6:</strong> frets 5 and 8 (fingers 1 and 4)</li>
<li><strong>String 5:</strong> frets 5 and 7 (fingers 1 and 3)</li>
<li><strong>String 4:</strong> frets 5 and 7 (fingers 1 and 3)</li>
<li><strong>String 3:</strong> frets 5 and 7 (fingers 1 and 3)</li>
<li><strong>String 2:</strong> frets 5 and 8 (fingers 1 and 4)</li>
<li><strong>String 1:</strong> frets 5 and 8 (fingers 1 and 4)</li>
</ul>
<p>A way to remember it: the thickest string and the two thinnest strings reach to fret 8; the three in between (strings 5, 4 and 3) only reach fret 7. Say it like a phone number: <strong>5-8, 5-7, 5-7, 5-7, 5-8, 5-8</strong>.</p>
<p>The <strong>root note A</strong> appears three times: string 6 fret 5, string 4 fret 7 and string 1 fret 5. These are “home”. A phrase that ends on one of them sounds finished.</p>`,
        },
        {
          type: "exercise",
          title: "The low half",
          instructions: "Strings 6, 5 and 4 only: up six notes and back down. The app waits for you. Say the fret numbers aloud: 5, 8, 5, 7, 5, 7.",
          passAccuracy: 0.75,
          startMode: "wait",
          chart: {
            id: "l7-02-low-half",
            title: "A minor pentatonic: low half",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: upDown(AM_PENT.slice(0, 6), 1),
          },
        },
        {
          type: "exercise",
          title: "The high half",
          instructions: "Strings 3, 2 and 1: frets 5-7, 5-8, 5-8, then back down. Use your little finger for fret 8.",
          passAccuracy: 0.75,
          startMode: "wait",
          chart: {
            id: "l7-02-high-half",
            title: "A minor pentatonic: high half",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: upDown(AM_PENT.slice(6), 1),
          },
        },
        {
          type: "exercise",
          title: "The whole box, up and down",
          instructions: "All twelve notes from the low A to the high C and back, one note per click. Alternate your pick strokes: down, up, down, up. Try to look away from your hands on the second attempt.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-02-full-box",
            title: "A minor pentatonic: the whole box",
            bpm: 66,
            beatsPerBar: 4,
            kind: "notes",
            notes: upDown(AM_PENT, 1),
          },
        },
        {
          type: "drill",
          drill: "scale",
          root: "A",
          scale: "minorPentatonic",
          bpm: 66,
        },
        {
          type: "quiz",
          questions: [
            {
              q: "How many different notes are in a pentatonic scale?",
              options: ["Three", "Five", "Seven", "Twelve"],
              answer: 1,
              explain: "Penta means five. In A minor pentatonic they are A, C, D, E and G. The box repeats them in different octaves.",
            },
            {
              q: "In box 1 of A minor pentatonic, which frets do you play on string 4?",
              options: ["5 and 8", "5 and 7", "5 and 6", "7 and 8"],
              answer: 1,
              explain: "The three middle strings (5, 4 and 3) all use frets 5 and 7. Strings 6, 2 and 1 use 5 and 8.",
            },
            {
              q: "Where is a root note A in the box?",
              options: ["String 6, fret 8", "String 5, fret 7", "String 4, fret 7", "String 2, fret 8"],
              answer: 2,
              explain: "The A notes are string 6 fret 5, string 4 fret 7 and string 1 fret 5. Ending a phrase on one of them sounds like coming home.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-03",
      title: "Turning a scale into music",
      summary: "A scale run up and down is an exercise. Add rhythm, patterns and breathing space and it becomes a melody.",
      minutes: 14,
      goals: [
        "Play the box in eighth notes with alternate picking",
        "Play the scale in a “threes” sequence",
        "Play short phrases that end on a long note, with space in between",
      ],
      steps: [
        {
          type: "text",
          title: "Nobody wants to hear a scale",
          html: `<p>If you play the box from bottom to top and back, it sounds like… a scale. Correct, and a little dull. Music happens when you do three things to it:</p>
<ul>
<li><strong>Rhythm:</strong> mix long and short notes instead of making them all the same.</li>
<li><strong>Patterns:</strong> skip around the scale instead of always taking the next note.</li>
<li><strong>Space:</strong> stop. Leave a gap. Singers have to breathe, and tunes that breathe sound human.</li>
</ul>
<p>This lesson gives you one exercise for each. First, get the box flowing at double speed.</p>`,
        },
        {
          type: "exercise",
          title: "The box in eighth notes",
          instructions: "Up and down the whole box, two notes per click. Down-stroke on the click, up-stroke in between. Because there are two notes per string, every string starts with a down-stroke. Use that to stay organised.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l7-03-box-eighths",
            title: "The box in eighth notes",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: upDown(AM_PENT, 0.5),
          },
        },
        {
          type: "text",
          title: "Sequences: the scale in threes",
          html: `<p>A <strong>sequence</strong> is a small pattern repeated from each step of the scale. The most famous is <strong>threes</strong>: play three notes up, then go back one step and play three notes up again.</p>
<p>If we number the notes of the box 1 to 12, threes goes: <strong>1-2-3, 2-3-4, 3-4-5, 4-5-6</strong> and so on.</p>
<p>It sounds instantly more like a guitar solo than a plain scale, and it forces you to really <em>know</em> the box rather than just run through it on autopilot. It is tricky for the picking hand at first because the pattern crosses strings in unexpected places. Go slowly and keep the pick alternating.</p>`,
        },
        {
          type: "exercise",
          title: "Threes",
          instructions: "1-2-3, 2-3-4, 3-4-5 … all the way up the box in eighth notes, ending on the high A (string 1, fret 5). The app waits for you, so learn the route first and worry about speed later.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l7-03-threes",
            title: "The box in threes",
            bpm: 56,
            beatsPerBar: 4,
            kind: "notes",
            notes: threes(AM_PENT, [1, 5]),
          },
        },
        {
          type: "text",
          title: "Phrases: musical sentences",
          html: `<p>A <strong>phrase</strong> is a musical sentence: a handful of notes followed by a pause. Good phrases have a shape:</p>
<ul>
<li>A few quick notes to get going</li>
<li>One <strong>long note</strong> to land on</li>
<li>Then <strong>silence</strong>, before the next phrase</li>
</ul>
<p>The landing note matters most. Land on <strong>A</strong> (the root) and the phrase sounds finished, like a full stop. Land on another note, such as D or E, and it sounds like a comma or a question, and the listener wants more.</p>
<p>The next exercise has three short phrases: a question, a second question, and an answer that comes home to A. Notice how few notes it needs.</p>`,
        },
        {
          type: "exercise",
          title: "Three short sentences",
          instructions: "Play each phrase, hold its last note, and really rest in the gaps. Count the rests in your head. The third phrase ends on the root A (string 4, fret 7).",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-03-sentences",
            title: "Three short sentences",
            bpm: 66,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [4, 7, 1], [3, 5, 0.5], [3, 7, 0.5], [2, 5, 2],
              [2, 8, 0.5], [2, 5, 0.5], [3, 7, 1], ["r", 2],
              [3, 7, 0.5], [3, 5, 0.5], [4, 7, 0.5], [4, 5, 0.5], [4, 7, 2],
              REST_BAR,
            ],
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "You want a phrase to sound finished, like a full stop. Which note should it end on in A minor?",
              options: ["Any note played loudly", "The root note, A", "The highest note in the box", "The note D"],
              answer: 1,
              explain: "The root is home. Ending on A gives the feeling of arrival. Other notes leave the phrase hanging, which is useful for questions.",
            },
            {
              q: "What is the “threes” sequence?",
              options: [
                "Playing every note three times",
                "Playing only three strings",
                "Three notes up from each step of the scale: 1-2-3, 2-3-4, 3-4-5 …",
                "Playing in 3/4 time",
              ],
              answer: 2,
              explain: "A sequence repeats a small shape from each scale step. Threes is the classic first one.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-04",
      title: "Hammer-ons, pull-offs and slides",
      summary: "Three ways to sound a note without picking it. They make single notes smooth and vocal, and they are easier than they look.",
      minutes: 15,
      goals: [
        "Play a hammer-on from fret 5 to fret 7",
        "Play a pull-off from fret 7 to fret 5",
        "Slide between two notes on one string",
      ],
      steps: [
        {
          type: "text",
          title: "Smooth notes: legato",
          html: `<p>Every note you have played so far began with a pick stroke, so each has a little “click” at the front. Singers do not sing like that. They glide from note to note. Guitarists copy the voice with three techniques, together called <strong>legato</strong> (Italian for “tied together”):</p>
<ul>
<li><strong>Hammer-on:</strong> pick a note, then tap a higher finger down to sound the next note.</li>
<li><strong>Pull-off:</strong> pick a note, then pluck the string with the fretting finger as it leaves, sounding a lower note.</li>
<li><strong>Slide:</strong> pick a note, then glide the finger along the string to another fret.</li>
</ul>
<p>In written tab they are marked <strong>h</strong>, <strong>p</strong> and <strong>/</strong> (for example 5h7, 7p5, 5/7).</p>
<p><strong>An honest note about the app:</strong> the microphone hears <em>which</em> note you played and <em>when</em>, not how you produced it. So the exercises here will pass whether you hammer or pick. Be your own teacher on this one: pick only the notes the instructions tell you to pick.</p>`,
        },
        {
          type: "text",
          title: "The hammer-on",
          html: `<p>Try it on string 3:</p>
<ul>
<li>Hold fret 5 with finger 1 and <strong>pick</strong> the note.</li>
<li>While it rings, bring finger 3 down hard and fast onto fret 7, like a tiny hammer. Do <strong>not</strong> pick again.</li>
<li>The second note sounds by itself.</li>
</ul>
<p><strong>What makes it work:</strong> speed and accuracy, not strength. The fingertip must land right behind the fret, coming down from about a centimetre above the string. Keep finger 1 pressed the whole time.</p>
<p><strong>Usual mistakes:</strong> a slow, soft landing (the note dies), landing on the fleshy pad instead of the tip, or lifting finger 1 as finger 3 arrives.</p>
<p>On a steel-string acoustic the hammered note is naturally a bit quieter than the picked one. That is normal and part of the sound.</p>`,
        },
        {
          type: "exercise",
          title: "Hammer-ons: 5h7",
          instructions: "Pick fret 5, hammer finger 3 onto fret 7 and let it ring. Twice on string 3, twice on string 4, twice on string 5. One pick stroke for every two notes.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-04-hammer",
            title: "Hammer-ons: 5h7",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [3, 5, 0.5], [3, 7, 1.5], [3, 5, 0.5], [3, 7, 1.5],
              [4, 5, 0.5], [4, 7, 1.5], [4, 5, 0.5], [4, 7, 1.5],
              [5, 5, 0.5], [5, 7, 1.5], [5, 5, 0.5], [5, 7, 1.5],
              [4, 7, 4],
            ],
          },
        },
        {
          type: "text",
          title: "The pull-off",
          html: `<p>The pull-off is the hammer-on in reverse, with one important twist.</p>
<ul>
<li>Place <strong>both</strong> fingers first: finger 1 on fret 5 and finger 3 on fret 7 of string 3.</li>
<li>Pick the string (you hear fret 7).</li>
<li>Now pull finger 3 off <strong>sideways</strong>, downwards towards the floor, so that the fingertip plucks the string as it leaves. You hear fret 5.</li>
</ul>
<p>The twist is that sideways flick. If you simply lift the finger straight up, the note just stops. Your fretting finger has to act like a tiny pick.</p>
<p><strong>Usual mistakes:</strong> lifting straight up (a weak or silent note), forgetting to place finger 1 in advance, or flicking so hard that you bump the next string. Finger 1 can lean slightly against the string below to keep it quiet.</p>`,
        },
        {
          type: "exercise",
          title: "Pull-offs: 7p5",
          instructions: "Both fingers down, pick fret 7, then flick finger 3 off to sound fret 5. Twice each on strings 3, 4 and 5, finishing on a hammered pair back up to the root A.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-04-pull",
            title: "Pull-offs: 7p5",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [3, 7, 0.5], [3, 5, 1.5], [3, 7, 0.5], [3, 5, 1.5],
              [4, 7, 0.5], [4, 5, 1.5], [4, 7, 0.5], [4, 5, 1.5],
              [5, 7, 0.5], [5, 5, 1.5], [5, 7, 0.5], [5, 5, 1.5],
              [4, 5, 0.5], [4, 7, 3.5],
            ],
          },
        },
        {
          type: "text",
          title: "The slide",
          html: `<p>A slide joins two notes with a little swoop, the most voice-like sound of all. It is everywhere in Indian music, where gliding between notes (<em>meend</em>) is at the heart of the style, and it suits Hindi film melodies beautifully.</p>
<ul>
<li>Pick string 3 at fret 5 with finger 3 (yes, finger 3 for this one).</li>
<li>Keep the pressure on and glide the finger along the string to fret 7.</li>
<li>Stop right behind fret 7. Do not pick again.</li>
</ul>
<p><strong>The feel:</strong> firm enough that the string keeps ringing, relaxed enough that the finger can travel. Your thumb must loosen its grip on the neck and travel with the hand. Aim with your eyes: look at the fret you are going <em>to</em>, not the one you are leaving.</p>
<p><strong>Usual mistakes:</strong> releasing the pressure while moving (the sound disappears), or overshooting. Slow slides are easier to control than fast ones.</p>`,
        },
        {
          type: "exercise",
          title: "Slides: 5/7 and 7\\5",
          instructions: "Pick fret 5 and slide up to fret 7. Then pick fret 7 and slide back down to 5. First on string 3, then on string 4. The last bar slides up into a little phrase that ends on A.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-04-slide",
            title: "Slides",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [3, 5, 0.5], [3, 7, 1.5], [3, 7, 0.5], [3, 5, 1.5],
              [4, 5, 0.5], [4, 7, 1.5], [4, 7, 0.5], [4, 5, 1.5],
              [3, 5, 0.5], [3, 7, 0.5], [2, 5, 1], [4, 7, 2],
            ],
          },
        },
        {
          type: "exercise",
          title: "A legato line",
          instructions: "Put them together. Hammer every 5-to-7 or 5-to-8 pair going up, and pull off every pair coming down. You should need only about half as many pick strokes as notes.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l7-04-legato-line",
            title: "A legato line",
            bpm: 63,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [3, 5, 0.5], [3, 7, 0.5], [2, 5, 0.5], [2, 8, 0.5], [2, 8, 0.5], [2, 5, 0.5], [3, 7, 0.5], [3, 5, 0.5],
              [4, 5, 0.5], [4, 7, 0.5], [3, 5, 0.5], [3, 7, 0.5], [4, 7, 2],
            ],
          },
        },
        {
          type: "drill",
          drill: "record",
          title: "Did the hammer-ons really sound?",
          seconds: 10,
          intro: "The microphone hears which notes sounded and when, but not how you made them: it cannot tell a hammer-on from a picked note. Record the first bar of the legato line with hammer-ons and pull-offs, then compare it with the reference.",
          listenFor: [
            "The hammered and pulled-off notes should be nearly as loud as the picked ones. If every second note is faint, hammer harder and closer to the fret, and flick the pull-offs sideways.",
            "The line should flow like one breath, smoother than when you pick every note. Record it once all-picked and once legato, and hear the difference.",
            "Are the notes even in time? Hammer-ons tend to rush; count \"1 and 2 and\" aloud.",
          ],
          chart: {
            id: "l7-04-legato-reference",
            title: "The legato line, first bar",
            bpm: 63,
            beatsPerBar: 4,
            kind: "notes",
            notes: [[3, 5, 0.5], [3, 7, 0.5], [2, 5, 0.5], [2, 8, 0.5], [2, 8, 0.5], [2, 5, 0.5], [3, 7, 0.5], [3, 5, 0.5]],
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "What is the secret of a pull-off that actually sounds?",
              options: [
                "Lifting the finger straight up as fast as possible",
                "Flicking the finger off sideways so it plucks the string",
                "Picking the second note very softly",
                "Pressing harder with the thumb",
              ],
              answer: 1,
              explain: "The leaving finger must pluck the string. A straight lift just stops the note.",
            },
            {
              q: "During a slide, what must the sliding finger do?",
              options: [
                "Lift off and land again on the new fret",
                "Keep pressing the string down all the way",
                "Bend the string sideways",
                "Tap the string repeatedly",
              ],
              answer: 1,
              explain: "Constant pressure keeps the string ringing while the note glides up or down.",
            },
            {
              q: "Can the app tell whether you hammered a note or picked it?",
              options: [
                "Yes, it detects every technique",
                "No. It hears the pitch and the timing, so you have to check the technique yourself",
                "Only on the first string",
                "Only if you use headphones",
              ],
              answer: 1,
              explain: "Pitch and timing are judged. How the note was produced is up to you, so follow the picking instructions honestly.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-05",
      title: "The major scale: do re mi, sa re ga",
      summary: "The seven-note scale behind most melodies you know. Learn it in C and in G, hear how it differs from the pentatonic, and play a famous tune hidden inside it.",
      minutes: 15,
      goals: [
        "Play a one-octave C major scale in open position",
        "Connect the major scale to do-re-mi and to sargam",
        "Play a one-octave G major scale, including F sharp",
      ],
      steps: [
        {
          type: "text",
          title: "The scale you already know by ear",
          html: `<p>Sing “do re mi fa so la ti do”. Or, if you grew up with Indian music, <strong>“sa re ga ma pa dha ni sa”</strong>. Either way you have just sung a <strong>major scale</strong>: seven different notes, and then the first one again, higher.</p>
<p>These are two names for the same ladder of notes. (In Hindustani music this scale with all natural notes is called <em>Bilawal</em>.) If you can sing sargam, you already own the sound; today you find it on the guitar.</p>
<p>Most happy, bright, singable melodies are built from the major scale: nursery rhymes, hymns, anthems, and a great many film songs and pop choruses. The pentatonic you learned is its simpler cousin with two notes left out.</p>
<p>The easiest major scale on the guitar is <strong>C major</strong>, because it uses only the natural notes: C D E F G A B C.</p>`,
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "One octave of C major in open position. Use finger 1 for fret 1, finger 2 for fret 2 and finger 3 for fret 3. The pulsing dots are the two C notes: low sa and high sa.",
          markers: fretboardMarkers(C_MAJOR, ["C", "D", "E", "F", "G", "A", "B", "C"], ["C"]),
        },
        {
          type: "text",
          title: "C major, note by note",
          html: `<p>Come back down to the open position (first finger near fret 1).</p>
<ul>
<li><strong>C</strong> (sa): string 5, fret 3</li>
<li><strong>D</strong> (re): string 4, open</li>
<li><strong>E</strong> (ga): string 4, fret 2</li>
<li><strong>F</strong> (ma): string 4, fret 3</li>
<li><strong>G</strong> (pa): string 3, open</li>
<li><strong>A</strong> (dha): string 3, fret 2</li>
<li><strong>B</strong> (ni): string 2, open</li>
<li><strong>C</strong> (sa): string 2, fret 1</li>
</ul>
<p>Say or sing the names as you play, in whichever system feels like home. Connecting your voice to your fingers is the first step to playing tunes by ear, which is where Level 8 is heading.</p>`,
        },
        {
          type: "exercise",
          title: "C major, up and down",
          instructions: "From the low C (string 5, fret 3) up to the high C (string 2, fret 1) and back. The app waits for each note. Sing along if you can: sa re ga ma pa dha ni sa.",
          passAccuracy: 0.75,
          startMode: "wait",
          chart: {
            id: "l7-05-c-major",
            title: "C major scale",
            bpm: 66,
            beatsPerBar: 4,
            kind: "notes",
            notes: upDown(C_MAJOR, 1),
          },
        },
        {
          type: "text",
          title: "A tune that is just the scale",
          html: `<p>Here is proof that scales are music. The Christmas carol <strong>Joy to the World</strong> (a traditional hymn tune from the 1830s) begins by simply walking <em>down</em> the major scale from the high sa to the low sa. Only the rhythm turns it into a melody.</p>
<p>The second line then climbs back up from pa. You will play it here with a slightly smoothed rhythm.</p>`,
        },
        {
          type: "exercise",
          title: "Joy to the World (opening)",
          instructions: "Start on the high C (string 2, fret 1) and walk down the C major scale with this rhythm, then climb back up G, A, A, B, B, C. Alternate your pick strokes on the quick notes.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-05-joy",
            title: "Joy to the World (opening)",
            bpm: 72,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [2, 1, 1], [2, 0, 0.5], [3, 2, 0.5], [3, 0, 1.5], [4, 3, 0.5],
              [4, 2, 1], [4, 0, 1], [5, 3, 1.5], [3, 0, 0.5],
              [3, 2, 1.5], [3, 2, 0.5], [2, 0, 1.5], [2, 0, 0.5],
              [2, 1, 3], ["r", 1],
            ],
          },
        },
        {
          type: "text",
          title: "G major and its one sharp",
          html: `<p>Start the same ladder from G and something interesting happens. To keep the do-re-mi sound, the seventh note has to be raised: <strong>F sharp</strong> instead of F. Every major scale except C needs at least one sharp or flat to keep the pattern of steps the same. That is all “key signatures” are.</p>
<ul>
<li><strong>G:</strong> string 6, fret 3</li>
<li><strong>A:</strong> string 5, open</li>
<li><strong>B:</strong> string 5, fret 2</li>
<li><strong>C:</strong> string 5, fret 3</li>
<li><strong>D:</strong> string 4, open</li>
<li><strong>E:</strong> string 4, fret 2</li>
<li><strong>F sharp:</strong> string 4, fret 4 (little finger)</li>
<li><strong>G:</strong> string 3, open</li>
</ul>
<p>Play F natural (fret 3) there by mistake and you will hear immediately that it is wrong. Your ear already knows this scale.</p>`,
        },
        {
          type: "exercise",
          title: "G major, up and down",
          instructions: "From the low G on string 6 up to the open 3rd string and back. Watch for the F sharp: string 4, fret 4, with your little finger.",
          passAccuracy: 0.75,
          startMode: "wait",
          chart: {
            id: "l7-05-g-major",
            title: "G major scale",
            bpm: 66,
            beatsPerBar: 4,
            kind: "notes",
            notes: upDown(G_MAJOR, 1),
          },
        },
        {
          type: "drill",
          drill: "scale",
          root: "C",
          scale: "major",
          bpm: 66,
        },
        {
          type: "quiz",
          questions: [
            {
              q: "“Sa re ga ma pa dha ni sa” with all natural notes is the same as which Western scale?",
              options: ["The minor pentatonic", "The major scale", "The blues scale", "The chromatic scale"],
              answer: 1,
              explain: "Do-re-mi and sa-re-ga are two naming systems for the same seven-note major scale.",
            },
            {
              q: "Which note is sharp in the G major scale?",
              options: ["C", "B", "F", "No note is sharp"],
              answer: 2,
              explain: "G major is G A B C D E F# G. The F is raised to F sharp to keep the major-scale pattern.",
            },
            {
              q: "How many different notes does a major scale have?",
              options: ["Five", "Six", "Seven", "Eight"],
              answer: 2,
              explain: "Seven different notes. The eighth is the first note again, one octave higher.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-06",
      title: "The blues",
      summary: "The twelve-bar blues is the most jammed-on chord pattern in the world. Learn the form in A, add the “blue note” to your box, and play your first blues licks.",
      minutes: 16,
      goals: [
        "Play a twelve-bar blues in A with A7, D7 and E7",
        "Add the blue note to the pentatonic box to make the blues scale",
        "Play two blues licks",
      ],
      steps: [
        {
          type: "text",
          title: "Twelve bars that changed music",
          html: `<p>The <strong>blues</strong> began among African American musicians in the southern United States over a century ago. Rock and roll, rock, soul, jazz and a great deal of pop all grew from it. Its most famous gift to musicians is a chord pattern, the <strong>twelve-bar blues</strong>, which every guitarist on earth knows. Learn it and you can jam with a stranger within ten seconds of meeting.</p>
<p>It uses just three chords. In the key of A those are the sevenths you learned in Level 3:</p>
<ul>
<li><strong>A7</strong> is the home chord</li>
<li><strong>D7</strong> is the “away” chord</li>
<li><strong>E7</strong> is the “turn back” chord</li>
</ul>
<p>The twelve bars go in three lines of four:</p>
<p>A7 | A7 | A7 | A7<br>D7 | D7 | A7 | A7<br>E7 | D7 | A7 | E7</p>
<p>Line 1 states an idea. Line 2 repeats it with a change of colour. Line 3 answers, and the final E7 turns the whole thing round to start again. Blues lyrics follow the same shape: say a line, say it again, then answer it.</p>`,
        },
        {
          type: "chord",
          chord: "A7",
          tips: [
            "A7 is an A chord with the finger on string 3 lifted off: fingers on strings 4 and 2 at fret 2, with the 3rd string open between them.",
            "That open 3rd string is the “seventh”, the slightly restless note that gives the blues its flavour. Make sure it rings.",
            "Strum from the open 5th string.",
          ],
          commonMistakes: [
            "The finger on string 4 leaning over and muting the open 3rd string",
            "Strumming the low 6th string, which muddies the chord",
          ],
        },
        {
          type: "drill",
          drill: "chord-change",
          chords: ["A7", "D7", "E7"],
          seconds: 60,
          target: 30,
        },
        {
          type: "strum",
          pattern: "D-DUD-DU",
          beatsPerBar: 4,
          bpm: 80,
          tips: [
            "Count “1, 2-and, 3, 4-and”. It is a relaxed, chugging rhythm.",
            "For a bluesy shuffle feel, let the “and” strums arrive a little late, as if the rhythm had a lazy limp. The app judges straight timing, so keep it straight in the exercise and try the shuffle on your own.",
            "Hit the bass strings a bit harder on beats 1 and 3.",
          ],
        },
        {
          type: "exercise",
          title: "Twelve-bar blues in A",
          instructions: "All twelve bars. The app shows each chord coming. Say the line numbers to yourself (“line one… line two… line three”) so you always know where you are in the form.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l7-06-twelve-bar",
            title: "Twelve-bar blues in A",
            bpm: 80,
            beatsPerBar: 4,
            kind: "chords",
            pattern: "D-DUD-DU",
            bars: ["A7", "A7", "A7", "A7", "D7", "D7", "A7", "A7", "E7", "D7", "A7", "E7"],
          },
        },
        {
          type: "text",
          title: "The blue note",
          html: `<p>Take your A minor pentatonic box and add <strong>one</strong> extra note: the note between D and E. It is called the <strong>blue note</strong>, and it appears twice in the box:</p>
<ul>
<li><strong>String 5, fret 6</strong> (finger 2), between frets 5 and 7</li>
<li><strong>String 3, fret 8</strong> (finger 4), just above fret 7</li>
</ul>
<p>Pentatonic plus the blue note is the <strong>blues scale</strong>.</p>
<p>The blue note is spicy. It clashes on purpose. So treat it like chilli: <strong>pass through it, do not sit on it</strong>. Slide or walk through it on the way to the note on either side and it sounds deliciously gritty. Stop on it and it just sounds wrong.</p>`,
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "The A blues scale: the pentatonic box plus the blue note (marked b5) on string 5 fret 6 and string 3 fret 8.",
          markers: fretboardMarkers(A_BLUES, ["A", "C", "D", "b5", "E", "G", "A", "C", "D", "b5", "E", "G", "A", "C"], ["A"]),
        },
        {
          type: "exercise",
          title: "The blues scale, up and down",
          instructions: "The box with the two blue notes added: string 5 goes 5-6-7 and string 3 goes 5-7-8. The app waits for you. Listen to how the blue note leans into the note after it.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l7-06-blues-scale",
            title: "A blues scale",
            bpm: 66,
            beatsPerBar: 4,
            kind: "notes",
            notes: upDown(A_BLUES, 1),
          },
        },
        {
          type: "exercise",
          title: "Two blues licks",
          instructions: "Lick one walks up through the blue note on string 5 (frets 5-6-7) and lands on A. Lick two dips into the blue note on string 3 (7-8-7) and comes home. There is a bar of rest after each: breathe.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-06-blues-licks",
            title: "Two blues licks",
            bpm: 72,
            beatsPerBar: 4,
            repeat: 2,
            kind: "notes",
            notes: [
              [5, 5, 0.5], [5, 6, 0.5], [5, 7, 0.5], [4, 5, 0.5], [4, 7, 2],
              REST_BAR,
              [3, 7, 0.5], [3, 8, 0.5], [3, 7, 0.5], [3, 5, 0.5], [4, 7, 2],
              REST_BAR,
            ],
          },
        },
        {
          type: "drill",
          drill: "scale",
          root: "A",
          scale: "blues",
          bpm: 66,
        },
        {
          type: "text",
          title: "Jam on it",
          html: `<p>The blues scale in A fits over all twelve bars of the blues in A. You never have to change scale when the chords change. That is why the blues is the world's favourite jam.</p>
<p>The band is waiting on the next page, already set to a <strong>12-bar blues in A</strong> at a slow tempo. Start it and try your two licks over it. Then change one note of a lick and see what happens. That is improvising, and it is the subject of the last lesson in this level.</p>
<p>Later you can find the same band under <a href="#/tools/backing">Tools → Backing band</a>: choose key <strong>A</strong> and the progression <strong>12-bar blues</strong>. (Other progressions in A are in A <em>major</em>, where this scale does not fit; the tool shows the right scale for whatever you pick.)</p>`,
        },
        {
          type: "drill",
          drill: "backing",
          title: "Jam on the blues in A",
          key: "A",
          progression: "blues",
          bpm: 72,
          minutes: 3,
          intro: "The band plays the twelve bars round and round with A7, D7 and E7. You play notes from the A blues box at frets 5 to 8, shown under the band. Nothing is scored: play a lick, leave a gap, play it again.",
        },
        {
          type: "quiz",
          questions: [
            {
              q: "In a twelve-bar blues in A, which chord starts the second line (bar 5)?",
              options: ["A7", "D7", "E7", "Am"],
              answer: 1,
              explain: "Line 1 is four bars of A7. Line 2 moves to D7 for two bars, then returns to A7.",
            },
            {
              q: "How should you use the blue note?",
              options: [
                "Hold it as long as possible",
                "End every phrase on it",
                "Pass through it on the way to a neighbouring note",
                "Avoid it completely",
              ],
              answer: 2,
              explain: "It is a passing spice. Moving through it sounds bluesy; resting on it sounds like a mistake.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-07",
      title: "A pocketful of licks",
      summary: "Licks are the ready-made phrases that soloists reach for. Learn five that fit the pentatonic box, then chain them into a short solo.",
      minutes: 16,
      goals: [
        "Play five one-bar licks from memory",
        "Hear the difference between a “question” lick and a “coming home” lick",
        "Chain licks together into a six-bar solo",
      ],
      steps: [
        {
          type: "text",
          title: "Licks are vocabulary",
          html: `<p>When you speak, you do not invent every word. You combine words and phrases you already know into new sentences. Soloing works the same way. A <strong>lick</strong> is a short ready-made phrase, usually a bar or two, that you know so well it comes out without thinking.</p>
<p>Every guitarist you admire has a private collection of them. “Improvising” mostly means choosing, joining and bending these phrases to fit the moment.</p>
<p>In this lesson you collect five. All of them sit inside the A minor pentatonic box, and each has a job:</p>
<ul>
<li><strong>The Question:</strong> ends up in the air, wanting an answer</li>
<li><strong>Coming Home:</strong> runs down from the top and lands on the root</li>
<li><strong>The Growl:</strong> low and slow on the bass strings</li>
<li><strong>The Climb:</strong> runs up to the high A</li>
<li><strong>The Repeater:</strong> three notes going round and round</li>
</ul>
<p>Use hammer-ons and pull-offs wherever two notes on the same string follow each other. That is what makes a lick sound like a lick and not like an exercise.</p>`,
        },
        {
          type: "exercise",
          title: "The Question and Coming Home",
          instructions: "The Question climbs strings 3 and 2 and stops on D, unfinished. After a bar of rest, Coming Home answers: down from string 1 fret 8 to the root A on string 4. Twice through.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-07-question-home",
            title: "The Question and Coming Home",
            bpm: 72,
            beatsPerBar: 4,
            repeat: 2,
            kind: "notes",
            notes: [...LICK_QUESTION, REST_BAR, ...LICK_HOME, REST_BAR],
          },
        },
        {
          type: "exercise",
          title: "The Growl and The Climb",
          instructions: "The Growl lives on strings 6 and 5: dig in and play it with attitude. Then The Climb runs from string 4 up to a long high A on string 1. Twice through.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-07-growl-climb",
            title: "The Growl and The Climb",
            bpm: 72,
            beatsPerBar: 4,
            repeat: 2,
            kind: "notes",
            notes: [...LICK_GROWL, REST_BAR, ...LICK_CLIMB, REST_BAR],
          },
        },
        {
          type: "text",
          title: "The Repeater",
          html: `<p>The last lick uses a favourite trick: a <strong>three-note figure repeated in a four-beat bar</strong>. Because three does not divide evenly into the beat, the accent lands in a different place each time round, and the lick seems to tumble forward. Rock and film-song guitarists use this constantly to build excitement.</p>
<p>The three notes are string 2 fret 8, string 2 fret 5 (pull off to it), and string 3 fret 7. Play that twice, then land on string 2 fret 5.</p>
<p><strong>A word about string bending:</strong> in electric guitar solos you will see players push a string sideways to raise its pitch. On a steel-string acoustic the strings are thick and tight, so big bends are hard work and not worth the sore fingers. A slide up two frets gives you a very similar singing effect. Use slides wherever a tab asks for a bend.</p>`,
        },
        {
          type: "exercise",
          title: "The Repeater",
          instructions: "Fret 8, pull off to 5, then string 3 fret 7. Twice round, then land on string 2 fret 5. Keep the notes perfectly even so the tumbling effect comes through.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-07-repeater",
            title: "The Repeater",
            bpm: 66,
            beatsPerBar: 4,
            repeat: 3,
            kind: "notes",
            notes: [...LICK_REPEATER, REST_BAR],
          },
        },
        {
          type: "text",
          title: "From licks to a solo",
          html: `<p>A solo tells a small story. A reliable shape is:</p>
<ul>
<li><strong>Start low and simple</strong> (The Growl)</li>
<li><strong>Ask something</strong> (The Question)</li>
<li><strong>Climb</strong> to the high point (The Climb)</li>
<li><strong>Get excited</strong> at the top (The Repeater)</li>
<li><strong>Come home</strong> (Coming Home), and finish on a long root note</li>
</ul>
<p>The next exercise is exactly that: your five licks in a row with no rests, plus a final low A. It is a real, complete six-bar solo.</p>`,
        },
        {
          type: "exercise",
          title: "Five-lick solo",
          instructions: "Growl, Question, Climb, Repeater, Coming Home, then a long low A on string 6. No rests this time, so look one lick ahead. Start in Wait mode if the joins feel rushed.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l7-07-five-lick-solo",
            title: "Five-lick solo",
            bpm: 69,
            beatsPerBar: 4,
            kind: "notes",
            notes: [...LICK_GROWL, ...LICK_QUESTION, ...LICK_CLIMB, ...LICK_REPEATER, ...LICK_HOME, [6, 5, 4]],
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "What is a lick?",
              options: [
                "A type of guitar polish",
                "A short ready-made phrase that you can reuse in solos",
                "A way of tuning the guitar",
                "A chord with only two notes",
              ],
              answer: 1,
              explain: "Licks are musical vocabulary. You learn them, then combine and vary them.",
            },
            {
              q: "A tab for electric guitar asks for a big string bend. What is a good substitute on a steel-string acoustic?",
              options: ["Skip the note", "Play it louder", "Slide up to the target note", "Tune the string higher"],
              answer: 2,
              explain: "Sliding up two frets reaches the same note with a similar vocal swoop and far less effort on heavy acoustic strings.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-08",
      title: "Any key you like: moving the box",
      summary: "The box is a shape, not a set of notes. Slide it along the neck to play in any minor key, and learn the open-string version in E minor that sounds huge on an acoustic.",
      minutes: 14,
      goals: [
        "Move the pentatonic box to a new key by finding the root on string 6",
        "Play the open-position E minor pentatonic",
        "Understand that the same notes also give you a major key (the relative major)",
      ],
      steps: [
        {
          type: "text",
          title: "The shape is movable",
          html: `<p>You learned in Level 5 that barre and power chords can slide anywhere on the neck, taking their name from the note under the first finger. The pentatonic box works in exactly the same way.</p>
<p>The box's lowest note, under <strong>finger 1 on string 6</strong>, is the root. In A minor that is fret 5, because string 6 fret 5 is the note A. Move the whole shape and the key moves with it:</p>
<ul>
<li>First finger at <strong>fret 3</strong> (G): G minor pentatonic</li>
<li>First finger at <strong>fret 5</strong> (A): A minor pentatonic</li>
<li>First finger at <strong>fret 7</strong> (B): B minor pentatonic</li>
<li>First finger at <strong>fret 8</strong> (C): C minor pentatonic</li>
<li>First finger at <strong>fret 10</strong> (D): D minor pentatonic</li>
<li>First finger at <strong>fret 12</strong> (E): E minor pentatonic</li>
</ul>
<p>The notes along string 6 are worth memorising, since they also name your barre chords: open E, 1 F, 3 G, 5 A, 7 B, 8 C, 10 D, 12 E. The <strong>Fretboard</strong> game in Tools will drill them into you painlessly.</p>`,
        },
        {
          type: "exercise",
          title: "B minor pentatonic",
          instructions: "Slide your hand up two frets so finger 1 is at fret 7. Same shape, same fingers: 7-10, 7-9, 7-9, 7-9, 7-10, 7-10. Up and down, with the app waiting for you.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l7-08-bm-box",
            title: "B minor pentatonic box",
            bpm: 66,
            beatsPerBar: 4,
            kind: "notes",
            notes: upDown(shift(AM_PENT, 2), 1),
          },
        },
        {
          type: "text",
          title: "E minor in the open position",
          html: `<p>Slide the box all the way down past the nut and the open strings replace your first finger. This is <strong>E minor pentatonic in open position</strong>, and it is the acoustic guitarist's best friend: easy to fret, and the open strings ring loud and long.</p>
<ul>
<li><strong>String 6:</strong> open, fret 3</li>
<li><strong>String 5:</strong> open, fret 2</li>
<li><strong>String 4:</strong> open, fret 2</li>
<li><strong>String 3:</strong> open, fret 2</li>
<li><strong>String 2:</strong> open, fret 3</li>
<li><strong>String 1:</strong> open, fret 3</li>
</ul>
<p>Use finger 2 for the fret-2 notes and finger 3 for the fret-3 notes. Look closely and you will see the Em and G chord shapes hiding inside it. That is no accident: this scale fits perfectly over songs in <strong>E minor</strong> and in <strong>G major</strong>, two of the most common guitar keys.</p>
<p>Hammer-ons from an open string are especially easy and sound great: pick the open string, hammer onto fret 2.</p>`,
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "E minor pentatonic in open position: every open string, plus fret 3 on strings 6, 2 and 1 and fret 2 on strings 5, 4 and 3. The pulsing dots are the root note E.",
          markers: fretboardMarkers(shift(AM_PENT, -5), ["E", "G", "A", "B", "D", "E", "G", "A", "B", "D", "E", "G"], ["E"]),
        },
        {
          type: "exercise",
          title: "Open E minor pentatonic",
          instructions: "From the open 6th string up to string 1 fret 3 and back down. Let the open strings ring. This is the box you know, moved five frets lower.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-08-em-open",
            title: "Open E minor pentatonic",
            bpm: 66,
            beatsPerBar: 4,
            kind: "notes",
            notes: upDown(shift(AM_PENT, -5), 1),
          },
        },
        {
          type: "exercise",
          title: "Licks in a new key",
          instructions: "Two of your licks moved to open E minor: The Question, a rest, then Coming Home. The fingering changes but the tune is the same. That is transposing a lick.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l7-08-licks-em",
            title: "The Question and Coming Home in E minor",
            bpm: 72,
            beatsPerBar: 4,
            repeat: 2,
            kind: "notes",
            notes: [...shiftNotes(LICK_QUESTION, -5), REST_BAR, ...shiftNotes(LICK_HOME, -5), REST_BAR],
          },
        },
        {
          type: "text",
          title: "Two keys for the price of one",
          html: `<p>Here is a bonus that doubles the value of every box you know. Each minor key has a <strong>relative major</strong> key that uses exactly the same notes. It is always three frets higher:</p>
<ul>
<li>A minor pentatonic = <strong>C major</strong> pentatonic</li>
<li>E minor pentatonic = <strong>G major</strong> pentatonic</li>
<li>B minor pentatonic = <strong>D major</strong> pentatonic</li>
</ul>
<p>Same frets, same shape. The only difference is which note you treat as home. Over a song in C major, play your A minor box but finish your phrases on <strong>C</strong> (string 6 fret 8, string 3 fret 5 or string 1 fret 8) instead of A, and it sounds sunny instead of moody.</p>
<p>So to solo over a major-key song: find the key note on string 6, then put your <strong>little finger</strong> on it instead of your first finger, and play the box from there. For G major, the little finger goes on fret 3, which puts the box in the open position you have just learned.</p>`,
        },
        {
          type: "drill",
          drill: "scale",
          root: "E",
          scale: "minorPentatonic",
          bpm: 66,
        },
        {
          type: "quiz",
          questions: [
            {
              q: "You want to solo in G minor. At which fret does your first finger start the box on string 6?",
              options: ["Fret 3", "Fret 5", "Fret 7", "Fret 10"],
              answer: 0,
              explain: "String 6 fret 3 is the note G, so the box starts there: 3-6, 3-5, 3-5, 3-5, 3-6, 3-6.",
            },
            {
              q: "A song is in C major. Which box can you use?",
              options: [
                "C minor pentatonic at fret 8",
                "A minor pentatonic at fret 5, ending phrases on C",
                "E minor pentatonic in open position",
                "None, the pentatonic only works in minor keys",
              ],
              answer: 1,
              explain: "A minor is the relative minor of C major. They share the same notes, so the same box works; just treat C as home.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-09",
      title: "Your first improvised solo",
      summary: "Improvising is not magic. It is a few notes, a few rules and a backing track. Learn the rules, practise call and response, then jam.",
      minutes: 18,
      goals: [
        "Improvise short phrases using three or four notes of the box",
        "Leave space and land phrases on the root",
        "Jam over a backing track in A minor using the Backing band tool",
      ],
      steps: [
        {
          type: "text",
          title: "You are allowed to make things up",
          html: `<p><strong>Improvising</strong> means making up music as you go. It sounds frightening, but you do it every day when you talk: nobody hands you a script for a chat with a friend.</p>
<p>And here is the secret that takes the fear away: inside the pentatonic box, <strong>there are no wrong notes</strong>. Some choices are more exciting than others, but nothing you play from the box over a backing in the right key will sound bad.</p>
<p>Beginners fail at improvising for one reason only: they try to play too much. So we start with rules that make it almost impossible to fail.</p>`,
        },
        {
          type: "text",
          title: "Five rules for a first solo",
          html: `<ul>
<li><strong>1. Use only three notes.</strong> Start with string 3 fret 5, string 3 fret 7 and string 2 fret 5. Really, just those. Limits make you creative.</li>
<li><strong>2. Play a little, then stop.</strong> A phrase of three to six notes, then at least two beats of silence. Imagine you are speaking and have to breathe.</li>
<li><strong>3. Rhythm before notes.</strong> One note played with a great rhythm beats ten notes played evenly. Try tapping out the rhythm of a spoken sentence on a single note.</li>
<li><strong>4. Repeat yourself.</strong> Play a phrase. Play it again. Then change its ending. Repetition is what makes a solo sound intentional.</li>
<li><strong>5. Come home.</strong> End every second or third phrase on an A: string 4 fret 7 is right under your third finger.</li>
</ul>
<p>When three notes feel comfortable, add a fourth (string 2 fret 8), then spread out across the box.</p>`,
        },
        {
          type: "exercise",
          title: "Call and response",
          instructions: "The chart plays a lick with you, then gives you an empty bar. In each empty bar, answer with something of your own: copy the lick, change its ending, or play just two notes. Only the written licks are scored, so the gaps are yours.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l7-09-call-response",
            title: "Call and response",
            bpm: 72,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              ...LICK_QUESTION, REST_BAR,
              ...LICK_CLIMB, REST_BAR,
              ...LICK_REPEATER, REST_BAR,
              ...LICK_HOME, REST_BAR,
            ],
          },
        },
        {
          type: "text",
          title: "A model solo",
          html: `<p>Before you jam, learn one complete written solo so your fingers know what a well-shaped one feels like. <strong>Night Window</strong> is eight bars long and follows every rule above:</p>
<ul>
<li>Bars 1 and 2: a short idea, then the same idea answered (repetition with a change)</li>
<li>Bar 3: a run up to the high A, held</li>
<li>Bar 4: silence</li>
<li>Bars 5 and 6: slow notes falling from the top, then a pause</li>
<li>Bars 7 and 8: one longer run that comes home to A</li>
</ul>
<p>Notice how much of it is long notes and rests. That space is why it sounds like a melody and not an exercise.</p>`,
        },
        {
          type: "exercise",
          title: "Night Window",
          instructions: "The whole eight-bar solo in time. Count the rests carefully, because they are part of the music. Use hammer-ons and pull-offs where two notes share a string.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l7-09-lantern-street",
            title: "Night Window",
            bpm: 76,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [3, 5, 0.5], [3, 7, 0.5], [2, 5, 1], ["r", 2],
              [2, 8, 0.5], [2, 5, 0.5], [3, 7, 1], ["r", 2],
              [3, 5, 0.5], [3, 7, 0.5], [2, 5, 0.5], [2, 8, 0.5], [1, 5, 2],
              REST_BAR,
              [1, 8, 1], [1, 5, 1], [2, 8, 1], [2, 5, 1],
              [3, 7, 0.5], [3, 5, 0.5], [4, 7, 1], ["r", 2],
              [4, 5, 0.5], [4, 7, 0.5], [3, 5, 0.5], [3, 7, 0.5], [2, 5, 0.5], [3, 7, 0.5], [3, 5, 1],
              [4, 7, 4],
            ],
          },
        },
        {
          type: "text",
          title: "Now jam",
          html: `<p>This is the moment the whole level has been leading to.</p>
<ul>
<li>The band on the next page is already set up: the key of <strong>A minor</strong>, the progression <strong>i – VI – III – VII</strong> (Am, F, C, G) and a slow tempo.</li>
<li>Press <strong>Start the band</strong> and let it loop. Listen for a full round before you play anything.</li>
<li>Then follow the five rules: three notes, short phrases, space, repetition, come home to A.</li>
</ul>
<p>Play for five minutes. Some phrases will be forgettable and one or two will make you grin. Those are yours: nobody has ever played exactly that before.</p>
<p><strong>Ideas for later sessions:</strong></p>
<ul>
<li>Drop in one of your five licks, then answer it with something made up.</li>
<li>Try a blues in A (key A, progression "12-bar blues") and add the blue note.</li>
<li>Switch the band to key <strong>E</strong> with any progression from the <strong>Minor keys</strong> group and use the open E minor box.</li>
<li>In <a href="#/tools/backing">Tools → Backing band</a>, the key list has only note names. Whether you get A minor or A major depends on the progression: pick one from the "Minor keys" group for the box you know. A progression from "Major keys" needs the major pentatonic, which the tool draws for you.</li>
<li>Hum a phrase first, then find it on the guitar. This is the single best ear-training exercise there is.</li>
</ul>
<p>Five minutes of jamming at the end of a practice session is a reward, and it quietly trains your ear, your timing and your fingers all at once.</p>`,
        },
        {
          type: "drill",
          drill: "backing",
          title: "Your first jam: A minor",
          key: "A",
          progression: "minor-pop",
          bpm: 76,
          minutes: 5,
          intro: "Am, F, C, G, round and round. Every note of the A minor pentatonic box (frets 5 to 8, drawn under the band) fits over all four chords. Three notes, short phrases, space, repetition, come home to A.",
        },
        {
          type: "drill",
          drill: "scale",
          root: "A",
          scale: "minorPentatonic",
          bpm: 80,
        },
        {
          type: "quiz",
          questions: [
            {
              q: "What is the most common mistake when beginners improvise?",
              options: [
                "Using too few notes",
                "Leaving too much silence",
                "Playing too many notes without stopping",
                "Ending on the root note",
              ],
              answer: 2,
              explain: "Non-stop notes sound like an exercise. Short phrases with space between them sound like music.",
            },
            {
              q: "You play a phrase you like. What is a good next move?",
              options: [
                "Never play it again",
                "Play it again, perhaps with a different ending",
                "Immediately move to a different key",
                "Play it twice as fast",
              ],
              answer: 1,
              explain: "Repetition with a small change is how melodies are built. It tells the listener you meant it.",
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------------------------------------
    {
      id: "l7-10",
      title: "Up the neck: pentatonic boxes 2 and 3",
      summary: "The five notes you know do not stop at fret 8. Learn the next two positions of A minor pentatonic and the slides that join all three into one long road.",
      minutes: 16,
      goals: [
        "Play A minor pentatonic box 2 (frets 7 to 10) and box 3 (frets 9 to 13)",
        "Slide from one box into the next on a single string",
        "Find the root note A in each box",
      ],
      steps: [
        {
          type: "text",
          title: "Same notes, new places",
          html: `<p>Box 1 at frets 5 to 8 holds every note of A minor pentatonic once or twice. The same five notes (A, C, D, E, G) repeat all the way up the neck, and each stretch of four or five frets has its own shape. Players number them: the shape you know is <strong>box 1</strong>; the next one up is <strong>box 2</strong>, then <strong>box 3</strong>.</p>
<p>Why bother, when box 1 already has everything?</p>
<ul>
<li><strong>Higher notes.</strong> Box 3 reaches the E at fret 12 on the thinnest string, four frets above the top of box 1. Solos that climb sound like they are going somewhere.</li>
<li><strong>Slides.</strong> Moving between boxes along one string is the most vocal sound the guitar has, and the heart of Indian-style melody playing.</li>
<li><strong>No new notes to learn.</strong> Every lick you know still works: only the fingering changes.</li>
</ul>
<p>The boxes overlap. The <em>top</em> notes of box 1 on each string are the <em>bottom</em> notes of box 2. Learn where they join and the neck stops being three shapes and becomes one.</p>`,
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "A minor pentatonic, box 2 (frets 7 to 10). The ringed notes are A: string 4 fret 7 and string 2 fret 10. The lower fret on every string is a note you already know as the top of box 1.",
          markers: fretboardMarkers(AM_PENT_2, ["C", "D", "E", "G", "A", "C", "D", "E", "G", "A", "C", "D"], ["A"]),
        },
        {
          type: "text",
          title: "Box 2, string by string",
          html: `<p>Move your hand up so that your <strong>first finger is at fret 7</strong> (on strings 2, 1 and 6 it will reach to fret 8 with the second finger).</p>
<ul>
<li><strong>String 6:</strong> frets 8 and 10 (fingers 2 and 4)</li>
<li><strong>String 5:</strong> frets 7 and 10 (fingers 1 and 4)</li>
<li><strong>String 4:</strong> frets 7 and 10 (fingers 1 and 4)</li>
<li><strong>String 3:</strong> frets 7 and 9 (fingers 1 and 3)</li>
<li><strong>String 2:</strong> frets 8 and 10 (fingers 2 and 4)</li>
<li><strong>String 1:</strong> frets 8 and 10 (fingers 2 and 4)</li>
</ul>
<p>The <strong>root note A</strong> is at string 4 fret 7 (under your first finger) and string 2 fret 10 (under your little finger). End phrases there.</p>`,
        },
        {
          type: "exercise",
          title: "Box 2, up and down",
          instructions: "All twelve notes from string 6 to string 1 and back. The app waits for you. Say the fret numbers aloud: 8, 10, 7, 10, 7, 10, 7, 9, 8, 10, 8, 10.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: { id: "l7-10-box2", title: "A minor pentatonic: box 2", bpm: 66, beatsPerBar: 4, kind: "notes", notes: upDown(AM_PENT_2, 1) },
        },
        {
          type: "text",
          title: "The bridge between the boxes",
          html: `<p>The easiest door from box 1 into box 2 is on <strong>string 3</strong>:</p>
<ul>
<li>Play fret 5, then fret 7, with fingers 1 and 3: you are in box 1.</li>
<li>Now <strong>slide finger 3 from fret 7 up to fret 9</strong>. Keep the pressure on so the note sings all the way.</li>
<li>Your hand has arrived in box 2: finger 1 is now over fret 7.</li>
</ul>
<p>Coming back, slide from fret 9 down to fret 7 with the same finger and you are home in box 1. The same trick works on string 5 (slide 7 to 10 with the little finger) and string 1 (slide 8 to 10).</p>`,
        },
        {
          type: "exercise",
          title: "Through the door and back",
          instructions: "Box 1 on strings 4 and 3, slide up string 3 from fret 7 to fret 9, finish the phrase in box 2, then come back the same way. Slide where the same finger plays two frets in a row.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l7-10-door",
            title: "Through the door and back",
            bpm: 66,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [4, 5, 0.5], [4, 7, 0.5], [3, 5, 0.5], [3, 7, 0.5], [3, 9, 1], ["r", 1],
              [2, 8, 0.5], [2, 10, 0.5], [1, 8, 1], [2, 10, 2],
              [2, 10, 0.5], [2, 8, 0.5], [3, 9, 0.5], [3, 7, 0.5], [3, 5, 1], ["r", 1],
              [4, 7, 0.5], [4, 5, 0.5], [3, 5, 1], [4, 7, 2],
            ],
          },
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "A minor pentatonic, box 3 (frets 9 to 13). The ringed notes are A: string 5 fret 12 and string 2 fret 10. Fret 12, with the double dot on your guitar's neck, is the same note as the open string, one octave up.",
          markers: fretboardMarkers(AM_PENT_3, ["D", "E", "G", "A", "C", "D", "E", "G", "A", "C", "D", "E"], ["A"]),
        },
        {
          type: "text",
          title: "Box 3",
          html: `<p>Shift again so that your <strong>first finger sits at fret 10</strong> (it drops back to fret 9 on string 3 only).</p>
<ul>
<li><strong>String 6:</strong> frets 10 and 12</li>
<li><strong>String 5:</strong> frets 10 and 12</li>
<li><strong>String 4:</strong> frets 10 and 12</li>
<li><strong>String 3:</strong> frets 9 and 12</li>
<li><strong>String 2:</strong> frets 10 and 13</li>
<li><strong>String 1:</strong> frets 10 and 12</li>
</ul>
<p>On an acoustic guitar the body starts around fret 12 or 14, so the highest notes need you to bring the thumb round a little. Play what is comfortable: strings 4 to 1 are where the tunes are.</p>
<p>The door from box 2 into box 3 is on <strong>string 2</strong>: slide from fret 8 up to fret 10, or on string 1 from fret 10 up to fret 12.</p>`,
        },
        {
          type: "exercise",
          title: "Box 3, the top four strings",
          instructions: "Strings 4, 3, 2 and 1 only, up and back. The app waits. Let the note at fret 13 ring: it is the highest C you have played.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: { id: "l7-10-box3", title: "A minor pentatonic: box 3", bpm: 63, beatsPerBar: 4, kind: "notes", notes: upDown(AM_PENT_3.slice(4), 1) },
        },
        {
          type: "exercise",
          title: "One road: three boxes",
          instructions: "A single line that starts in box 1, slides into box 2 on string 3, slides into box 3 on string 1, and comes to rest on the high A. Take it slowly: the slides are the music.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l7-10-one-road",
            title: "One road: three boxes",
            bpm: 63,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [4, 5, 0.5], [4, 7, 0.5], [3, 5, 0.5], [3, 7, 0.5], [3, 9, 2],
              [2, 8, 0.5], [2, 10, 0.5], [1, 8, 0.5], [1, 10, 0.5], [1, 12, 2],
              [1, 10, 0.5], [1, 8, 0.5], [2, 10, 1], [2, 8, 0.5], [3, 9, 0.5], [3, 7, 1],
              [2, 10, 4],
            ],
          },
        },
        {
          type: "text",
          title: "Using the new boxes",
          html: `<ul>
<li><strong>Move a lick you know.</strong> Take the Question lick from box 1 and find the same notes an octave higher in boxes 2 and 3. Same tune, brighter voice.</li>
<li><strong>Climb as the solo grows.</strong> Start a solo low in box 1, move to box 2 for the middle, and save box 3 for the high point. Then come home.</li>
<li><strong>Other keys.</strong> The three boxes move together. For E minor everything is seven frets lower (or five frets higher): box 2 of E minor sits at frets 2 to 5.</li>
<li>The <strong>Scale explorer</strong> draws the pentatonic along the whole neck in any key. Pick A minor pentatonic there and find the three boxes you now know; the remaining two fill the gaps on either side.</li>
</ul>
<p>The band on the next page plays in A minor. Try the same three-note idea in all three boxes.</p>`,
        },
        {
          type: "drill",
          drill: "backing",
          title: "Jam across three boxes",
          key: "A",
          progression: "andalusian",
          bpm: 80,
          minutes: 5,
          intro: "Am, G, F, G: a driving minor progression. The box drawn under the band is box 1; boxes 2 and 3 are the same five notes further up, as in this lesson. Play a phrase low, answer it high.",
        },
        {
          type: "quiz",
          questions: [
            {
              q: "What is different about the notes in box 2 compared with box 1?",
              options: ["They are a different scale", "They are the same five notes, higher up the neck", "They only work in major keys", "They have sharps in them"],
              answer: 1,
              explain: "A, C, D, E and G again. Only the place on the neck, and so the fingering, changes.",
            },
            {
              q: "Which slide takes you from box 1 into box 2?",
              options: ["String 3, fret 7 up to fret 9", "String 6, fret 5 up to fret 6", "String 1, fret 5 down to fret 3", "String 4, fret 5 up to fret 6"],
              answer: 0,
              explain: "Fret 7 on string 3 is the top of box 1; fret 9 is in box 2. Both are notes of the scale (D and E).",
            },
            {
              q: "In box 2, where is the root note A?",
              options: ["String 6 fret 8", "String 4 fret 7 and string 2 fret 10", "String 3 fret 9", "String 1 fret 8"],
              answer: 1,
              explain: "String 4 fret 7 and string 2 fret 10 are both A. Ending a phrase there sounds finished.",
            },
          ],
        },
      ],
    },
  ],
};
