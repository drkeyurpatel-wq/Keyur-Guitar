// data/lessons/level6.js — Level 6: Fingerstyle.
// Schema: docs/ARCHITECTURE.md → Content. Validated by tests/data.test.js.
//
// Every fingerstyle exercise is a kind:'events' chart built from real chord shapes: the helper below looks
// up the fret of each string in CHORDS, so the tab can never disagree with the chord diagram.
// The microphone hears one note at a time, so no exercise asks for two notes on the same beat.
import { getChord } from "../../core/music.js";

/** Fret of `string` (6..1) inside a chord shape. Throws at load time if the shape mutes that string. */
function fretIn(chord, string) {
  const shape = getChord(chord);
  if (!shape) throw new Error(`level6: unknown chord ${chord}`);
  const fret = shape.frets[6 - string];
  if (fret < 0) throw new Error(`level6: ${chord} does not play string ${string}`);
  return fret;
}

/**
 * Build note events for a picking pattern.
 * @param step  length of one slot in beats (1 = quarter note, 0.5 = eighth note)
 * @param bars  [[chordName, slots], …]. A slot is
 *                a string number      → that string at the fret the chord shape uses
 *                [string, fret, len?, finger?] → an explicit fret (null = the chord's fret), ringing for len
 *                                       slots, plucked by `finger` ('p' | 'i' | 'm' | 'a')
 *                null                 → nothing on this slot
 * Every event carries the picking finger (the thumb for strings 6–4 and for tagged bass notes, otherwise
 * i, m, a for strings 3, 2, 1) and `hold`, the chord shape held underneath: the player shows both.
 */
function pick(step, bars) {
  const events = [];
  let t = 0;
  for (const [chord, slots] of bars) {
    for (const slot of slots) {
      if (slot !== null) {
        const string = Array.isArray(slot) ? slot[0] : slot;
        const explicit = Array.isArray(slot) ? slot[1] : null;
        const len = Array.isArray(slot) && slot[2] ? slot[2] : 1;
        const fret = explicit === null || explicit === undefined ? fretIn(chord, string) : explicit;
        const finger = (Array.isArray(slot) && slot[3]) || (string >= 4 ? "p" : "ima"[3 - string]);
        events.push({ t, dur: step * len, type: "note", string, fret, finger, hold: chord });
      }
      t += step;
    }
  }
  return events;
}

/** The same slots for every chord in a list. */
const each = (chords, slotsFor) => chords.map((c) => [c, slotsFor(c)]);

// Which string the thumb plays first (the chord's root) and second (the alternate bass).
const BASS = {
  Em: [6, 4], E: [6, 4], G: [6, 4],
  Am: [5, 4], C: [5, 4], A: [5, 4],
  D: [4, 3], Dm: [4, 3], Fmaj7: [4, 3],
};

/** A bass note played by the thumb (on D-family chords the thumb also plays string 3). */
const P = (string) => [string, null, 1, "p"];

// ---- picking patterns ------------------------------------------------------------------------------
const pima = (c) => [P(BASS[c][0]), 3, 2, 1]; // quarter notes
const ballad8 = (c) => [P(BASS[c][0]), 3, 2, 3, 1, 3, 2, 3]; // p i m i a i m i, eighth notes in 4/4
const roll6 = (c) => [P(BASS[c][0]), 3, 2, 1, 2, 3]; // p i m a m i, six counts in 6/8
const altBass8 = (c) => [P(BASS[c][0]), 3, 2, 3, P(BASS[c][1]), 3, 2, 3]; // root … other bass …
const thumbOnly = (c) => [P(BASS[c][0]), P(BASS[c][1]), P(BASS[c][0]), P(BASS[c][1])]; // quarter notes
const travisLite = (c) => [P(BASS[c][0]), null, P(BASS[c][1]), 3, P(BASS[c][0]), null, P(BASS[c][1]), null];
const travis = (c) => [P(BASS[c][0]), null, P(BASS[c][1]), 3, P(BASS[c][0]), 2, P(BASS[c][1]), 3];

// D's alternate bass is the open A string, which the D shape itself does not strum.
const dAltBass = ["D", [P(4), 3, 2, 3, [5, 0, 1, "p"], 3, 2, 3]];
// G with a walking bass note (B, string 5 fret 2) that leads up to C.
const gWalkToC = ["G", [P(6), 3, 2, 3, [5, 2, 1, "p"], 3, 2, 3]];

// ---- "Lamp at the Window" — the solo piece of this level (original) ----------------------------------
// Each half bar is thumb, index (string 3), a melody note, index again.
const half = (bass, melody) => [P(bass), 3, melody, 3];
const bar = (chord, bassA, melodyA, bassB, melodyB) => [chord, [...half(bassA, melodyA), ...half(bassB, melodyB)]];
const LAMP_A = [
  bar("Am", 5, [1, 0], 4, [2, 1]),
  bar("C", 5, [1, 0], 4, [1, 3]),
  bar("G", 6, [1, 3], 4, [2, 0]),
  bar("Em", 6, [2, 0], 4, [1, 0]),
];
const LAMP_A2 = [
  bar("Am", 5, [1, 0], 4, [2, 1]),
  bar("C", 5, [1, 0], 4, [1, 3]),
  bar("G", 6, [1, 3], 4, [2, 0]),
  bar("E", 6, [2, 0], 4, [1, 0]),
];
const LAMP_B = [
  bar("Fmaj7", 4, [1, 0], 4, [2, 1]),
  bar("C", 5, [1, 3], 4, [1, 0]),
  bar("Dm", 4, [1, 1], 4, [2, 3]),
  bar("E", 6, [1, 0], 4, [2, 0]),
];
const LAMP_END = [
  bar("Am", 5, [1, 0], 4, [2, 1]),
  bar("Fmaj7", 4, [1, 0], 4, [2, 1]),
  bar("E", 6, [2, 0], 4, [1, 0]),
  ["Am", [P(5), 3, 2, 3, [1, 0, 4], null, null, null]],
];

export default {
  level: 6,
  title: "Fingerstyle",
  description: "Put the pick down and play with your fingers: arpeggios, picking patterns in 4/4 and 6/8, a steady travis-style thumb and a complete solo piece.",
  lessons: [
    // ------------------------------------------------------------------------------------------------
    {
      id: "l6-01",
      title: "Meet your picking hand: p, i, m, a",
      summary: "Put the pick down. Learn which finger plays which string, how to rest your hand, and pluck your first fingerstyle notes on open strings.",
      minutes: 12,
      goals: [
        "Know the finger names p, i, m and a",
        "Park your thumb on the bass strings and your fingers on strings 3, 2 and 1",
        "Pluck open strings evenly with thumb and fingers",
      ],
      steps: [
        {
          type: "text",
          title: "A new sound from the same guitar",
          html: `<p>So far your picking hand has done one job: strum. <strong>Fingerstyle</strong> means plucking individual strings with your thumb and fingers instead. The same chords you already know suddenly sound gentle, detailed and complete, a bit like a small piano.</p>
<p>It is the sound behind countless slow Hindi film ballads and unplugged pop songs, and it is perfect for an acoustic guitar played quietly at home in the evening.</p>
<p>Good news: your fretting hand already knows everything it needs. This level is almost entirely about the other hand. Put your pick somewhere safe. You will not need it for a while.</p>`,
        },
        {
          type: "text",
          title: "The four letters: p, i, m, a",
          html: `<p>Guitarists all over the world name the picking-hand fingers with letters taken from Spanish:</p>
<ul>
<li><strong>p</strong> is the thumb (pulgar)</li>
<li><strong>i</strong> is the index finger (indice)</li>
<li><strong>m</strong> is the middle finger (medio)</li>
<li><strong>a</strong> is the ring finger (anular)</li>
</ul>
<p>The little finger is not used for now. Let it relax and move along with the ring finger.</p>
<p>Each finger has a home:</p>
<ul>
<li><strong>p</strong> looks after the three thick bass strings: 6, 5 and 4</li>
<li><strong>i</strong> plays string 3</li>
<li><strong>m</strong> plays string 2</li>
<li><strong>a</strong> plays string 1</li>
</ul>
<p>One finger per string means your hand never has to jump around or look for a string. That is the whole secret of playing patterns smoothly.</p>`,
        },
        {
          type: "figure",
          figure: "fingerstyle-hand",
          caption: "Rest your forearm on the guitar's upper edge and let the hand hang over the soundhole. The thumb (p) looks after strings 6, 5 and 4; i, m and a each own one of the three thin strings. The thumb sits a little ahead of the fingers (towards the neck) so they never collide. In every fingerstyle exercise the small letter above each note shows which finger plucks it.",
        },
        {
          type: "text",
          title: "How to pluck",
          html: `<p><strong>Thumb (p):</strong> push <em>down</em> through the string (towards the floor) and let the thumb come to rest in the air just past it. Move from the big joint at the base of the thumb, not the tip.</p>
<p><strong>Fingers (i, m, a):</strong> pull <em>up</em> into your palm, as if you were gently closing your hand. The movement comes from the big knuckle. Keep the fingers softly curved.</p>
<p>Use the fleshy tip of each finger for now. If your nails are slightly long the string will slide off flesh and nail together, which sounds brighter, but short nails are completely fine.</p>
<p><strong>What it should feel like:</strong> small and lazy. If the back of your hand bounces up and down with every note, you are pulling the strings away from the guitar instead of across it. Keep the hand still and let only the fingers move.</p>`,
        },
        {
          type: "exercise",
          title: "Thumb walk",
          instructions: "Thumb only, all open strings: 6, 5, 4, 5 and round again. Push down through each string and say the string number aloud. The app waits for each note, so take your time.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-01-thumb-walk",
            title: "Thumb walk",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [6, 0, 1], [5, 0, 1], [4, 0, 1], [5, 0, 1],
              [6, 0, 1], [5, 0, 1], [4, 0, 1], [5, 0, 1],
              [6, 0, 1], [4, 0, 1], [5, 0, 1], [4, 0, 1],
              [6, 0, 1], [5, 0, 1], [4, 0, 2],
            ],
          },
        },
        {
          type: "exercise",
          title: "Three fingers, three strings",
          instructions: "Now the fingers: i plays string 3, m plays string 2, a plays string 1. Rest your thumb lightly on string 6 so the hand stays still. Say “i, m, a, m” as you play.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-01-ima",
            title: "Three fingers, three strings",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [3, 0, 1], [2, 0, 1], [1, 0, 1], [2, 0, 1],
              [3, 0, 1], [2, 0, 1], [1, 0, 1], [2, 0, 1],
              [3, 0, 1], [1, 0, 1], [2, 0, 1], [1, 0, 1],
              [3, 0, 1], [2, 0, 1], [1, 0, 2],
            ],
          },
        },
        {
          type: "exercise",
          title: "p – i – m – a on open strings",
          instructions: "Put them together. Thumb plays a bass string, then i, m, a play strings 3, 2, 1. The thumb changes string each bar (6, 5, 4, 5); the fingers never move. Try it in time with the click once it feels easy.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-01-pima-open",
            title: "p-i-m-a on open strings",
            bpm: 60,
            beatsPerBar: 4,
            repeat: 2,
            kind: "notes",
            notes: [
              [6, 0, 1], [3, 0, 1], [2, 0, 1], [1, 0, 1],
              [5, 0, 1], [3, 0, 1], [2, 0, 1], [1, 0, 1],
              [4, 0, 1], [3, 0, 1], [2, 0, 1], [1, 0, 1],
              [5, 0, 1], [3, 0, 1], [2, 0, 1], [1, 0, 1],
            ],
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "Which finger normally plays string 2 (the B string) in fingerstyle?",
              options: ["p (thumb)", "i (index)", "m (middle)", "a (ring)"],
              answer: 2,
              explain: "i, m and a take strings 3, 2 and 1 in order, so the middle finger (m) owns string 2.",
            },
            {
              q: "Which strings does the thumb look after?",
              options: ["Strings 1, 2 and 3", "Strings 6, 5 and 4", "Only string 6", "Whichever is closest"],
              answer: 1,
              explain: "The thumb plays the three bass strings. Which one it plays depends on the chord: it goes for the chord's root note.",
            },
            {
              q: "Your hand bounces away from the guitar on every note. What is the fix?",
              options: [
                "Pluck harder",
                "Keep the hand still and move only the fingers, across the strings rather than away from the guitar",
                "Hold the wrist flat against the guitar top",
                "Use the little finger as well",
              ],
              answer: 1,
              explain: "Bouncing means you are lifting the strings. Small finger movements across the strings sound fuller and are much easier to control.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l6-02",
      title: "Planting, and your first arpeggios",
      summary: "Hold Em and Am and play the notes one at a time. Learn “planting”, the trick that makes fingerpicking accurate without looking.",
      minutes: 14,
      goals: [
        "Understand what an arpeggio is",
        "Plant your fingers on their strings before you play",
        "Play p-i-m-a over Em and Am and change chord without stopping",
      ],
      steps: [
        {
          type: "text",
          title: "Arpeggio: a chord, one note at a time",
          html: `<p>An <strong>arpeggio</strong> (say “ar-PEJ-ee-oh”) is simply a chord played one string at a time instead of all at once. Your fretting hand holds the chord shape as usual; your picking hand takes the notes out of it one by one.</p>
<p>Because every note is heard on its own, arpeggios are honest. A finger that is leaning on the next string, or not pressing close enough to the fret, cannot hide inside a strum any more. That is a gift: fingerstyle quietly cleans up all your chords.</p>
<p>The thumb always starts on the chord's <strong>root</strong>, the note the chord is named after:</p>
<ul>
<li><strong>Em, E, G</strong>: root on string 6</li>
<li><strong>Am, A, C</strong>: root on string 5</li>
<li><strong>D, Dm</strong>: root on string 4</li>
</ul>`,
        },
        {
          type: "text",
          title: "Planting: touch before you play",
          html: `<p><strong>Planting</strong> means resting your fingertips on their strings <em>before</em> plucking them. For the pattern p-i-m-a:</p>
<ul>
<li>Place p on the bass string, i on string 3, m on string 2 and a on string 1, all at once, without making a sound.</li>
<li>Play p, then i, then m, then a. Each finger leaves its string as it plays.</li>
<li>In the tiny gap after “a”, drop all four back onto their strings and go again.</li>
</ul>
<p>Planting feels slow at first, but it gives your hand a map. You always know where every string is because you are touching it. Later, when the pattern speeds up, the plant shrinks to a light brush and the notes ring into each other.</p>
<p><strong>Usual mistake:</strong> hovering the fingers in the air and stabbing at strings. If you keep hitting the wrong string, go back to a full plant.</p>`,
        },
        {
          type: "chord",
          chord: "Em",
          tips: [
            "Hold the full Em and pluck the strings slowly one at a time from string 6 to string 1. Every one should ring clearly.",
            "Press with the very tips of fingers 2 and 3 so the open strings next to them are free.",
            "Use “Check my chord” if a string sounds dull, then fix that one finger.",
          ],
          commonMistakes: [
            "The underside of finger 3 touching string 3, which mutes the very string your index finger is about to pluck",
            "Relaxing the fretting hand between notes so the bass note stops ringing early",
          ],
        },
        {
          type: "exercise",
          title: "Em arpeggio",
          instructions: "Hold Em. Thumb on string 6, then i, m, a on strings 3, 2, 1. Plant all four fingers before each bar. Let every note keep ringing; do not lift your fretting fingers.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-02-em-arp",
            title: "Em arpeggio",
            bpm: 60,
            beatsPerBar: 4,
            kind: "events",
            events: pick(1, each(["Em", "Em", "Em", "Em"], pima)),
          },
        },
        {
          type: "exercise",
          title: "Am arpeggio",
          instructions: "Hold Am. The root is now on string 5, so the thumb starts there. The fingers stay on strings 3, 2 and 1 exactly as before.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-02-am-arp",
            title: "Am arpeggio",
            bpm: 60,
            beatsPerBar: 4,
            kind: "events",
            events: pick(1, each(["Am", "Am", "Am", "Am"], pima)),
          },
        },
        {
          type: "text",
          title: "Changing chord without stopping",
          html: `<p>Here is something lovely about fingerstyle: the chord change is <em>easier</em> than when strumming. The thumb plays only the bass note on beat 1, so only the finger holding that note has to arrive on time. The rest of the shape has a whole beat to settle.</p>
<p>For Em to Am, lead with the fingers that play first and let the others follow. Keep your picking hand going like a slow clock, even if the fretting hand is a little late. A late finger is a small smudge; a stopped hand is a hole in the music.</p>`,
        },
        {
          type: "exercise",
          title: "Em to Am, picked",
          instructions: "Two bars of Em, two of Am, and back. Watch the thumb: string 6 for Em, string 5 for Am. This time play along with the click at a slow walking pace.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l6-02-em-am",
            title: "Em to Am, picked",
            bpm: 60,
            beatsPerBar: 4,
            kind: "events",
            events: pick(1, each(["Em", "Em", "Am", "Am", "Em", "Am", "Em", "Em"], pima)),
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "What is an arpeggio?",
              options: [
                "A very fast strum",
                "A chord played one note at a time",
                "A scale played backwards",
                "A chord with an extra finger added",
              ],
              answer: 1,
              explain: "Same chord shape, but the picking hand plays the strings separately.",
            },
            {
              q: "You are picking an Am chord. Which string does your thumb start on?",
              options: ["String 6", "String 5", "String 4", "String 3"],
              answer: 1,
              explain: "The thumb plays the root. The lowest A in the Am shape is the open 5th string. String 6 is not part of the chord.",
            },
            {
              q: "What does “planting” mean?",
              options: [
                "Resting the fingertips on their strings before plucking",
                "Pressing the fretting fingers down harder",
                "Resting the little finger on the guitar top",
                "Playing every note twice",
              ],
              answer: 0,
              explain: "Touch first, then play. It makes your aim reliable without looking at your hand.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l6-03",
      title: "The ballad pattern in 4/4",
      summary: "Eight flowing notes per bar: p-i-m-i-a-i-m-i. The picking pattern behind a thousand slow songs, over C, Am, Fmaj7 and G.",
      minutes: 15,
      goals: [
        "Play eighth-note arpeggios, two notes per beat",
        "Use the pattern p-i-m-i-a-i-m-i over four chords",
        "Keep the picking hand steady through chord changes",
      ],
      steps: [
        {
          type: "text",
          title: "Two notes per beat",
          html: `<p>In the last lesson you played one note per beat. Now you will play <strong>eighth notes</strong>: two notes for every click, counted “1 and 2 and 3 and 4 and”, exactly the counting you used for up-strums.</p>
<p>The pattern is eight notes long and fills one bar:</p>
<p><strong>p – i – m – i – a – i – m – i</strong></p>
<p>On the strings of a C chord that is: 5 – 3 – 2 – 3 – 1 – 3 – 2 – 3.</p>
<p>Look at what the index finger is doing: it plays every second note, like a little heartbeat on string 3. The thumb starts the bar, and m and a take turns singing on top. Once you hear it you will recognise it immediately. It is the classic slow-song accompaniment, the kind you hear under a romantic film ballad or an unplugged pop verse.</p>`,
        },
        {
          type: "text",
          title: "Learn it in two halves",
          html: `<p>Do not try to swallow eight notes at once.</p>
<ul>
<li>First half: <strong>p – i – m – i</strong>. Loop it until it is boring.</li>
<li>Second half: <strong>a – i – m – i</strong>. The same thing, but the ring finger starts instead of the thumb.</li>
<li>Then join them and say the count aloud: “1 and 2 and 3 and 4 and”. The thumb is always on “1”, the ring finger always on “3”.</li>
</ul>
<p><strong>What it should sound like:</strong> even, like slow rain. No note louder than the others, except perhaps the thumb, which may be a touch stronger.</p>
<p><strong>Usual mistake:</strong> rushing the easy first half and stumbling on the second. Slow down until both halves are the same speed. The app starts very slowly on purpose.</p>`,
        },
        {
          type: "exercise",
          title: "The pattern on C",
          instructions: "Hold C. Play 5-3-2-3-1-3-2-3 (p-i-m-i-a-i-m-i). The app waits for every note. Aim for a relaxed, even touch.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-03-c-pattern",
            title: "Ballad pattern on C",
            bpm: 50,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, each(["C", "C", "C", "C"], ballad8)),
          },
        },
        {
          type: "text",
          title: "Three more chords, one small change",
          html: `<p>The fingers i, m and a do exactly the same thing on every chord. Only the thumb moves:</p>
<ul>
<li><strong>C</strong> and <strong>Am</strong>: thumb on string 5</li>
<li><strong>Fmaj7</strong>: thumb on string 4 (your ring finger is holding fret 3 there, the note F)</li>
<li><strong>G</strong>: thumb on string 6</li>
</ul>
<p>C to Am is a gift: only one finger moves (finger 3 goes from string 5 to string 3). Fmaj7 is here instead of full F because the open first string rings beautifully in fingerstyle, and it gives your hand a rest.</p>`,
        },
        {
          type: "chord",
          chord: "Fmaj7",
          tips: [
            "Ring finger on string 4 fret 3, middle on string 3 fret 2, index on string 2 fret 1. String 1 stays open.",
            "Pluck strings 4, 3, 2 and 1 one at a time. In fingerstyle every one of them is heard on its own.",
            "From C, your index finger stays exactly where it is. Only fingers 2 and 3 move across one string each.",
          ],
          commonMistakes: [
            "The index finger lying flat and muting the open first string, which is the prettiest note in the chord",
            "Letting the thumb hit string 5 or 6 by habit. The bass note of this chord is on string 4.",
          ],
        },
        {
          type: "exercise",
          title: "C – Am – Fmaj7 – G, waiting for you",
          instructions: "One bar of the pattern on each chord. The app waits, so use the time to check where the thumb goes: 5, 5, 4, 6.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-03-prog-wait",
            title: "C – Am – Fmaj7 – G (slow)",
            bpm: 50,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, each(["C", "Am", "Fmaj7", "G"], ballad8)),
          },
        },
        {
          type: "exercise",
          title: "C – Am – Fmaj7 – G, in time",
          instructions: "The same four bars twice round, now with the click. If a chord arrives late, keep the picking hand moving and catch up. Lower the speed in the player if you need to.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l6-03-prog-tempo",
            title: "C – Am – Fmaj7 – G",
            bpm: 60,
            beatsPerBar: 4,
            repeat: 2,
            kind: "events",
            events: pick(0.5, each(["C", "Am", "Fmaj7", "G"], ballad8)),
          },
        },
        {
          type: "text",
          title: "Make it yours",
          html: `<p>This one pattern will accompany almost any slow song in 4/4. Try it on progressions you already know from earlier levels: G – Em – C – D, or Am – G – Fmaj7 – G. Just remember where the thumb goes for each chord.</p>
<p>If you sing, hum a tune over it. The pattern keeps time for you, like a patient friend.</p>`,
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l6-04",
      title: "The 6/8 roll",
      summary: "Six notes that rise and fall like a wave: p-i-m-a-m-i. The swaying picking feel of slow romantic film songs and folk ballads.",
      minutes: 15,
      goals: [
        "Count and feel 6/8 time",
        "Play the six-note roll p-i-m-a-m-i",
        "Play a complete eight-bar ballad accompaniment in A minor",
      ],
      steps: [
        {
          type: "text",
          title: "Counting in six",
          html: `<p>You met 6/8 time when strumming ballads in Level 4. Each bar has six quick counts, grouped in two lots of three:</p>
<p><strong>1</strong> 2 3 <strong>4</strong> 5 6</p>
<p>Lean a little on 1 and 4 and the music starts to sway, like rocking a cradle. A huge number of slow, emotional Hindi film songs live in this feel, and so do many old folk songs and lullabies.</p>
<p>In the exercises below the click sounds on all six counts, so you can simply count along “1 2 3 4 5 6”.</p>`,
        },
        {
          type: "text",
          title: "The roll: up the strings and back down",
          html: `<p>The pattern has six notes, one for each count:</p>
<p><strong>p – i – m – a – m – i</strong></p>
<p>On an Am chord that is strings 5 – 3 – 2 – 1 – 2 – 3. Up to the top string and back down, like a wave coming in and going out. The thumb lands on count 1 and the ring finger on count 4, exactly the two strong counts of the bar. The pattern does the swaying for you.</p>
<p><strong>What it should feel like:</strong> a slow rolling of the hand, with no gap between the last note of one bar and the thumb of the next. If there is a hiccup there, practise just “… m, i, p …” across the bar line.</p>`,
        },
        {
          type: "exercise",
          title: "The roll on Am",
          instructions: "Hold Am and play 5-3-2-1-2-3, counting 1 to 6. The app waits for each note. Let all the notes ring together.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-04-am-roll",
            title: "6/8 roll on Am",
            bpm: 96,
            beatsPerBar: 6,
            kind: "events",
            events: pick(1, each(["Am", "Am", "Am", "Am"], roll6)),
          },
        },
        {
          type: "chord",
          chord: "Dm",
          tips: [
            "Only the top four strings are played. The open 4th string is the root, and that is where the thumb goes.",
            "Pluck strings 4, 3, 2, 1 slowly and listen for the first string: it is fretted at fret 1 and gives Dm its sad colour.",
            "Coming from Am, finger 1 only has to hop from string 2 to string 1 at the same fret. Let it lead and the other two will follow.",
          ],
          commonMistakes: [
            "Finger 3 (string 2, fret 3) leaning back and muting string 1",
            "The thumb playing the open 5th or 6th string. They are not part of this chord and make it sound muddy.",
          ],
        },
        {
          type: "exercise",
          title: "Am and Dm",
          instructions: "Two bars each. For Dm the thumb moves up to the open 4th string. Keep counting to six and lean gently on 1 and 4.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l6-04-am-dm",
            title: "6/8 roll: Am and Dm",
            bpm: 96,
            beatsPerBar: 6,
            kind: "events",
            events: pick(1, each(["Am", "Am", "Dm", "Dm", "Am", "Am", "Dm", "Am"], roll6)),
          },
        },
        {
          type: "text",
          title: "A progression with a story",
          html: `<p>The next exercise is a full eight-bar piece called <strong>Rain on the Tin Roof</strong>:</p>
<p>Am | Dm | G | C | Am | Dm | E | Am</p>
<p>The first four bars drift downhill in a gentle chain (each chord leads naturally to the next). Then the <strong>E major</strong> chord in bar 7 adds a little tension that pulls strongly back home to Am. That E-to-Am pull is the sound of yearning in countless minor-key songs.</p>
<p>Thumb guide: Am string 5, Dm string 4, G string 6, C string 5, E string 6.</p>`,
        },
        {
          type: "exercise",
          title: "Rain on the Tin Roof (slow)",
          instructions: "All eight bars with the app waiting for you. Look ahead: while the last notes of a bar are ringing, think about where the thumb goes next.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-04-rain-wait",
            title: "Rain on the Tin Roof (slow)",
            bpm: 96,
            beatsPerBar: 6,
            kind: "events",
            events: pick(1, each(["Am", "Dm", "G", "C", "Am", "Dm", "E", "Am"], roll6)),
          },
        },
        {
          type: "exercise",
          title: "Rain on the Tin Roof",
          instructions: "Now in time, twice through. Play softly. A fingerpicked ballad should sound like you are trying not to wake someone.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l6-04-rain",
            title: "Rain on the Tin Roof",
            bpm: 112,
            beatsPerBar: 6,
            repeat: 2,
            kind: "events",
            events: pick(1, each(["Am", "Dm", "G", "C", "Am", "Dm", "E", "Am"], roll6)),
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "In 6/8 time, which counts are the strong ones?",
              options: ["1 and 3", "1 and 4", "2 and 5", "All six equally"],
              answer: 1,
              explain: "Six counts in two groups of three: ONE two three FOUR five six. That grouping creates the sway.",
            },
            {
              q: "In the roll p-i-m-a-m-i, which finger plays on count 4?",
              options: ["p (thumb)", "i (index)", "m (middle)", "a (ring)"],
              answer: 3,
              explain: "p-i-m-a puts the ring finger on the fourth note, the top of the wave, right on the second strong count.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l6-05",
      title: "A moving bass line",
      summary: "Teach your thumb a second note in each chord, then walk the bass from one chord to the next so your picking sounds like two instruments.",
      minutes: 15,
      goals: [
        "Alternate the thumb between two bass strings inside one chord",
        "Know the root and alternate bass string for G, C, D, Em and Am",
        "Play a walking bass note that leads from G up to C",
      ],
      steps: [
        {
          type: "text",
          title: "The thumb is your bass player",
          html: `<p>Until now your thumb has played one note per bar. Real fingerstyle players treat the thumb as a separate musician, a bass player, who keeps moving while the fingers play the pretty notes on top.</p>
<p>The first step is the <strong>alternating bass</strong>. In each bar the thumb plays the root on beat 1 and a <em>different</em> bass string on beat 3:</p>
<ul>
<li><strong>G, Em, E</strong>: string 6, then string 4</li>
<li><strong>C, Am, A</strong>: string 5, then string 4</li>
<li><strong>D, Dm</strong>: string 4, then the open 5th string (the note A) or string 3</li>
</ul>
<p>The fingers carry on with the ballad pattern you already know. So one bar becomes:</p>
<p><strong>p(root) – i – m – i – p(other bass) – i – m – i</strong></p>
<p>The ring finger takes a rest in this pattern; only i and m play on top.</p>`,
        },
        {
          type: "exercise",
          title: "Alternating bass on G and C",
          instructions: "G: thumb plays string 6, then string 4. C: string 5, then string 4. Between the thumb notes play i-m-i on strings 3-2-3. The app waits for you.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-05-alt-g-c",
            title: "Alternating bass: G and C",
            bpm: 50,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, each(["G", "G", "C", "C"], altBass8)),
          },
        },
        {
          type: "exercise",
          title: "G – Em – C – D with alternating bass",
          instructions: "A progression you know well, now picked. Thumb: G 6 then 4, Em 6 then 4, C 5 then 4, D 4 then the open 5th string. Slow and in time.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l6-05-alt-prog",
            title: "G – Em – C – D, alternating bass",
            bpm: 56,
            beatsPerBar: 4,
            repeat: 2,
            kind: "events",
            events: pick(0.5, [["G", altBass8("G")], ["Em", altBass8("Em")], ["C", altBass8("C")], dAltBass]),
          },
        },
        {
          type: "text",
          title: "Walking from G to C",
          html: `<p>Now a classic trick. The bass notes of G and C are two letters apart: G … A, <strong>B</strong>, C. If the thumb plays that B on the way, the bass <em>walks</em> up to the new chord, and it sounds wonderfully professional.</p>
<p>The note B is on <strong>string 5, fret 2</strong>, and here is the nice surprise: it is already inside your G chord, under the finger you have on string 5. Nothing new to fret. In the G bar, simply aim the thumb at string 5 on beat 3 instead of string 4:</p>
<p>G bar: <strong>6</strong> – 3 – 2 – 3 – <strong>5 (fret 2)</strong> – 3 – 2 – 3, then C arrives with its root on string 5, fret 3, just one fret higher.</p>
<p>You learned the chord <strong>G/B</strong> in Level 4. This is the same idea, a G chord with B in the bass, used for a moment as a stepping stone.</p>`,
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "The walking bass line: G on string 6 fret 3, then B on string 5 fret 2, then C on string 5 fret 3. Three notes climbing step by step into the new chord.",
          markers: [
            { string: 6, fret: 3, label: "G" },
            { string: 5, fret: 2, label: "B", pulse: true },
            { string: 5, fret: 3, label: "C" },
          ],
        },
        {
          type: "exercise",
          title: "The walk-up: G to C",
          instructions: "Bar 1 is G with the walking note on beat 3 (string 5, fret 2). Bar 2 is C. Listen to the bass climb G, B, C. The app waits for you.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-05-walk-g-c",
            title: "Walk-up from G to C",
            bpm: 50,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, [gWalkToC, ["C", altBass8("C")], gWalkToC, ["C", altBass8("C")]]),
          },
        },
        {
          type: "exercise",
          title: "Country Road Home",
          instructions: "A complete eight-bar tune: G (walk) | C | D | G, then G (walk) | C | D | G. Keep the thumb confident and the fingers light. That balance is what makes it sound like two players.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l6-05-country-road",
            title: "Country Road Home",
            bpm: 60,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, [
              gWalkToC, ["C", altBass8("C")], dAltBass, ["G", altBass8("G")],
              gWalkToC, ["C", altBass8("C")], dAltBass, ["G", [6, 3, 2, 3, [6, null, 4], null, null, null]],
            ]),
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "For a C chord, which two strings does the alternating thumb play?",
              options: ["6 then 4", "5 then 4", "4 then 3", "6 then 5"],
              answer: 1,
              explain: "C's root is on string 5 (fret 3). The other bass note is string 4 (fret 2, the note E).",
            },
            {
              q: "Which note lets the bass walk up from G to C?",
              options: ["A, the open 5th string", "B, on string 5 fret 2", "D, the open 4th string", "E, the open 6th string"],
              answer: 1,
              explain: "G, then B, then C. The B sits one fret below C on the same string, so it leads the ear straight to the new chord.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l6-06",
      title: "Travis-style thumb",
      summary: "The thumb plays a steady boom-boom-boom-boom on every beat while the fingers slip notes in between. The engine of folk and acoustic pop picking.",
      minutes: 16,
      goals: [
        "Keep the thumb alternating on all four beats without thinking",
        "Add finger notes between the beats without disturbing the thumb",
        "Play a full travis-style pattern over C, Am and G",
      ],
      steps: [
        {
          type: "text",
          title: "Thumb on every beat",
          html: `<p><strong>Travis picking</strong> is named after the American guitarist Merle Travis, and the idea is simple to say and deeply satisfying to play:</p>
<ul>
<li>The <strong>thumb</strong> plays a bass note on <em>every</em> beat: root, other bass, root, other bass. Boom, boom, boom, boom.</li>
<li>The <strong>fingers</strong> play in the gaps, on the “ands”.</li>
</ul>
<p>The result is a bouncy, rolling sound where the guitar seems to accompany itself. You hear it all over folk, country and acoustic pop.</p>
<p>The rule that makes it work: <strong>the thumb is the boss</strong>. It must become so automatic that you could hold a conversation while it plays. So you will start with the thumb entirely on its own.</p>`,
        },
        {
          type: "chord",
          chord: "C",
          tips: [
            "The thumb will alternate between string 5 (fret 3) and string 4 (fret 2), so both must ring clearly. Pluck just those two a few times.",
            "Press fingers 3 and 2 close to their frets so both bass notes sound full, not buzzy.",
            "Do not let the thumb wander to string 6. In a C chord it stays silent.",
          ],
          commonMistakes: [
            "Finger 2 flattening and muting the open 3rd string, the one your index finger plucks",
            "Finger 1 touching the open first string",
          ],
        },
        {
          type: "exercise",
          title: "Thumb alone",
          instructions: "Just the thumb, four notes per bar. C: strings 5, 4, 5, 4. Am: 5, 4, 5, 4. G: 6, 4, 6, 4. Play in time with the click and make all four notes equally strong.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l6-06-thumb-alone",
            title: "Travis thumb alone",
            bpm: 66,
            beatsPerBar: 4,
            kind: "events",
            events: pick(1, each(["C", "C", "Am", "Am", "G", "G", "C", "C"], thumbOnly)),
          },
        },
        {
          type: "text",
          title: "Slip one finger in",
          html: `<p>Now keep that exact thumb and add a single note: the <strong>index finger on string 3</strong>, played on the “and” after beat 2.</p>
<p>Count: <strong>1</strong> (thumb) … <strong>2</strong> (thumb) <strong>and</strong> (index) <strong>3</strong> (thumb) … <strong>4</strong> (thumb) …</p>
<p>The first time, your thumb will want to stop and wait for the finger. That is completely normal. It is your brain learning to run two jobs at once. Go painfully slowly. The moment the thumb stays steady while the finger sneaks in, something clicks, and it never un-clicks.</p>
<p><strong>Tip:</strong> lightly rest the heel of your hand near the bridge so the thumb has a stable base. If the bass strings sound a little muffled, that is actually the authentic travis sound.</p>`,
        },
        {
          type: "exercise",
          title: "Thumb plus one finger",
          instructions: "Thumb on every beat, index on string 3 just after beat 2. On C and Am. The app waits for each note, so think “thumb, thumb-and, thumb, thumb”.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-06-thumb-plus-one",
            title: "Travis: thumb plus one finger",
            bpm: 56,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, each(["C", "C", "Am", "Am"], travisLite)),
          },
        },
        {
          type: "text",
          title: "The full pattern",
          html: `<p>Add two more finger notes and you have a complete travis pattern:</p>
<p>Count: <strong>1</strong> … <strong>2 and 3 and 4 and</strong></p>
<ul>
<li>1: thumb (root)</li>
<li>2: thumb (other bass), and: <strong>i</strong> on string 3</li>
<li>3: thumb (root), and: <strong>m</strong> on string 2</li>
<li>4: thumb (other bass), and: <strong>i</strong> on string 3</li>
</ul>
<p>Thumb and fingers strictly take turns: thumb on the number, finger on the “and”.</p>
<p>Many players also <strong>pinch</strong> on beat 1: thumb and a finger pluck two strings at exactly the same moment. Try it away from the scored exercises: on beat 1 of a C chord, squeeze string 5 (thumb) and string 1 (ring finger) together. The app listens for one note at a time, so the exercises here keep thumb and fingers on separate moments.</p>`,
        },
        {
          type: "exercise",
          title: "Full travis pattern on C",
          instructions: "Hold C. Thumb: 5, 4, 5, 4 on the beats. Fingers: string 3, string 2, string 3 on the “ands” after beats 2, 3 and 4. The app waits for you.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-06-travis-c",
            title: "Travis pattern on C",
            bpm: 56,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, each(["C", "C", "C", "C"], travis)),
          },
        },
        {
          type: "exercise",
          title: "Porch Swing",
          instructions: "C | Am | G | C, twice, with the full pattern in time. Remember G's thumb strings are 6 and 4. If the thumb falters, drop the finger notes for a bar and get the thumb back first.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l6-06-porch-swing",
            title: "Porch Swing",
            bpm: 63,
            beatsPerBar: 4,
            repeat: 2,
            kind: "events",
            events: pick(0.5, each(["C", "Am", "G", "C"], travis)),
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "In travis-style picking, what does the thumb do?",
              options: [
                "Plays only on beat 1",
                "Plays a bass note on every beat, alternating between two strings",
                "Plays the melody on the top strings",
                "Rests on the guitar while the fingers play",
              ],
              answer: 1,
              explain: "The steady alternating thumb is the engine. Everything else is added around it.",
            },
            {
              q: "Your thumb keeps stopping when you add finger notes. What should you do?",
              options: [
                "Speed up so there is no time to stop",
                "Give up on the fingers",
                "Go back to thumb alone, then add just one finger note very slowly",
                "Play the thumb more quietly",
              ],
              answer: 2,
              explain: "Independence is built in layers. Make the thumb automatic, then add one note at a time at a slow tempo.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l6-07",
      title: "Bass and melody take turns",
      summary: "The step from accompaniment to solo guitar: your thumb plays a bass note, your fingers answer with a tune. One guitar, two voices.",
      minutes: 14,
      goals: [
        "Play a bass note and then a melody inside the same bar",
        "Let the bass note ring on underneath the melody",
        "Play a complete eight-bar two-voice piece",
      ],
      steps: [
        {
          type: "text",
          title: "One guitar, two voices",
          html: `<p>Everything so far in this level has been <strong>accompaniment</strong>: lovely patterns that wait for a singer. Now for the real magic of fingerstyle: playing the <strong>tune and the backing together</strong>, so the guitar is complete on its own.</p>
<p>The idea is a conversation between two voices:</p>
<ul>
<li>The <strong>bass voice</strong> (thumb, strings 6 to 4) says which chord we are on.</li>
<li>The <strong>melody voice</strong> (fingers, strings 1 to 3) sings the tune.</li>
</ul>
<p>In this lesson they take turns. The thumb plays a bass note on beat 1 and lets it ring. Then the fingers play three melody notes on beats 2, 3 and 4 while the bass is still sounding underneath.</p>`,
        },
        {
          type: "text",
          title: "Let the bass ring",
          html: `<p>The effect only works if the bass note keeps sounding under the melody. Two things kill it:</p>
<ul>
<li><strong>Lifting the fretting finger</strong> that holds the bass note. Keep it pressed for the whole bar, even while other fingers move for the melody.</li>
<li><strong>Touching the bass string</strong> with your thumb again too early. After playing, let the thumb float just above the strings.</li>
</ul>
<p>For the melody, alternate your <strong>i and m</strong> fingers like walking legs, whichever string the note is on. Walking fingers keep a melody smooth; using one finger for everything makes it lumpy.</p>
<p>The piece below is called <strong>Question and Answer</strong>. The bass notes are the roots of C, G, Am and F: string 5 fret 3, string 6 fret 3, open string 5, and string 4 fret 3. The melody stays on the top three strings within the first three frets.</p>`,
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "The four bass notes of Question and Answer: C (string 5 fret 3), G (string 6 fret 3), A (open string 5) and F (string 4 fret 3). The thumb plays these; the melody lives on strings 1 to 3.",
          markers: [
            { string: 5, fret: 3, label: "C", pulse: true },
            { string: 6, fret: 3, label: "G" },
            { string: 5, fret: 0, label: "A" },
            { string: 4, fret: 3, label: "F" },
          ],
        },
        {
          type: "exercise",
          title: "Question (bars 1 to 4)",
          instructions: "Beat 1 is always the thumb on a bass note. Beats 2, 3 and 4 are melody notes on the top strings. Keep the bass finger down so it rings under the tune. The app waits for you.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-07-question",
            title: "Question",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [5, 3, 1], [1, 0, 1], [2, 3, 1], [2, 1, 1],
              [6, 3, 1], [2, 0, 1], [2, 1, 1], [2, 3, 1],
              [5, 0, 1], [1, 0, 1], [2, 3, 1], [2, 1, 1],
              [6, 3, 1], [2, 0, 1], [3, 2, 1], [3, 0, 1],
            ],
          },
        },
        {
          type: "exercise",
          title: "Answer (bars 5 to 8)",
          instructions: "The reply climbs higher, then comes home to C. In the last bar the melody note C (string 2, fret 1) is held for three beats.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-07-answer",
            title: "Answer",
            bpm: 60,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [5, 3, 1], [1, 0, 1], [1, 3, 1], [1, 0, 1],
              [4, 3, 1], [1, 1, 1], [1, 0, 1], [2, 3, 1],
              [6, 3, 1], [2, 3, 1], [2, 0, 1], [2, 3, 1],
              [5, 3, 1], [2, 1, 3],
            ],
          },
        },
        {
          type: "exercise",
          title: "Question and Answer, complete",
          instructions: "All eight bars, played twice, in time. Play the bass notes warm and full and the melody a little brighter so the listener hears two separate voices.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l6-07-question-answer",
            title: "Question and Answer",
            bpm: 66,
            beatsPerBar: 4,
            repeat: 2,
            kind: "notes",
            notes: [
              [5, 3, 1], [1, 0, 1], [2, 3, 1], [2, 1, 1],
              [6, 3, 1], [2, 0, 1], [2, 1, 1], [2, 3, 1],
              [5, 0, 1], [1, 0, 1], [2, 3, 1], [2, 1, 1],
              [6, 3, 1], [2, 0, 1], [3, 2, 1], [3, 0, 1],
              [5, 3, 1], [1, 0, 1], [1, 3, 1], [1, 0, 1],
              [4, 3, 1], [1, 1, 1], [1, 0, 1], [2, 3, 1],
              [6, 3, 1], [2, 3, 1], [2, 0, 1], [2, 3, 1],
              [5, 3, 1], [2, 1, 3],
            ],
          },
        },
        {
          type: "text",
          title: "How solo arrangements are made",
          html: `<p>You have just played the basic recipe behind every solo guitar arrangement:</p>
<ul>
<li>Put the <strong>melody</strong> on the top strings.</li>
<li>Put the chord's <strong>root</strong> in the bass, at the start of each bar or each chord change.</li>
<li>Fill any gaps with notes from the chord (the patterns from the earlier lessons).</li>
</ul>
<p>As you progress, bass and melody notes often land on the same beat and are plucked together as a pinch. Try it with this piece: play each bar's bass note together with a melody note on beat 1 instead of leaving beat 1 to the thumb alone. It is the natural next step, and your hands are ready for it.</p>`,
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l6-08",
      title: "Your solo piece: Lamp at the Window",
      summary: "A complete sixteen-bar fingerstyle solo in A minor, learned in sections and then performed from start to finish.",
      minutes: 20,
      goals: [
        "Learn a full solo piece section by section",
        "Bring out a melody above a picking pattern",
        "Play sixteen bars from memory without stopping",
      ],
      steps: [
        {
          type: "text",
          title: "A piece of your own",
          html: `<p>This is the graduation piece of the fingerstyle level: <strong>Lamp at the Window</strong>, a gentle solo in A minor written for this course. It uses only things you can already do.</p>
<p>Every half bar is the same four-note move:</p>
<p><strong>thumb (bass) – i (string 3) – melody note – i (string 3)</strong></p>
<p>The melody note is played by <strong>m</strong> when it is on string 2 and by <strong>a</strong> when it is on string 1. The index finger keeps tapping string 3 like a quiet clock, the thumb alternates between two bass strings, and the tune appears on top, one note every two beats.</p>
<p>The piece has four lines of four bars:</p>
<ul>
<li><strong>Line 1:</strong> Am | C | G | Em</li>
<li><strong>Line 2:</strong> Am | C | G | E</li>
<li><strong>Line 3:</strong> Fmaj7 | C | Dm | E</li>
<li><strong>Line 4:</strong> Am | Fmaj7 | E | Am</li>
</ul>`,
        },
        {
          type: "text",
          title: "The melody notes",
          html: `<p>Most melody notes are simply part of the chord you are holding, or an open string. Only one needs an extra finger:</p>
<ul>
<li>On <strong>C</strong>: the note G, string 1 fret 3, played with your <strong>little finger</strong>, which is free in the C shape.</li>
<li>On <strong>Dm</strong>: the note D (string 2 fret 3) is already under your ring finger and F (string 1 fret 1) under your index. Nothing extra to do.</li>
<li>On <strong>G</strong>: string 1 fret 3 is already part of the chord.</li>
</ul>
<p>So the only real stretch in the whole piece is adding the little finger on string 1, fret 3 during the C bars. Hold C and practise tapping the little finger on and off that spot a few times without disturbing the other three fingers.</p>
<p><strong>Thumb guide:</strong> Am 5 then 4. C 5 then 4. G 6 then 4. Em and E 6 then 4. Fmaj7 and Dm stay on string 4.</p>`,
        },
        {
          type: "exercise",
          title: "Line 1 and line 2",
          instructions: "Am | C | G | Em, then Am | C | G | E. Thumb, index, melody, index, twice per bar. The app waits for every note, so focus on which string carries the melody.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-08-lamp-lines-1-2",
            title: "Lamp at the Window: lines 1 and 2",
            bpm: 54,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, [...LAMP_A, ...LAMP_A2]),
          },
        },
        {
          type: "exercise",
          title: "Line 3 and the ending",
          instructions: "Fmaj7 | C | Dm | E, then Am | Fmaj7 | E | Am. The last bar slows to a stop: four notes, then the open first string rings for two beats.",
          passAccuracy: 0.7,
          startMode: "wait",
          chart: {
            id: "l6-08-lamp-lines-3-4",
            title: "Lamp at the Window: lines 3 and 4",
            bpm: 54,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, [...LAMP_B, ...LAMP_END]),
          },
        },
        {
          type: "text",
          title: "From notes to music",
          html: `<p>You can play the notes. Now make it a performance:</p>
<ul>
<li><strong>Bring out the tune.</strong> Pluck the melody notes (m and a) a little more firmly than the index finger's string 3 notes. The index is background.</li>
<li><strong>Shape the lines.</strong> Start each line softly, grow a little towards the third bar, and relax again in the fourth.</li>
<li><strong>Line 3 is the heart.</strong> The Fmaj7 chord is a change of colour, like a window opening. Play it slightly louder.</li>
<li><strong>Breathe at the end.</strong> Let the very last note ring until it fades by itself. Silence after the final note is part of the piece.</li>
</ul>
<p>Listen to the app play it once in <strong>Listen</strong> mode with your eyes closed before you try the full version.</p>`,
        },
        {
          type: "exercise",
          title: "Lamp at the Window, complete",
          instructions: "All sixteen bars in time. Do not stop for slips. Keep the thumb walking and rejoin at the next bar. When you pass this, play it for someone. You are a fingerstyle guitarist now.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l6-08-lamp-full",
            title: "Lamp at the Window",
            bpm: 60,
            beatsPerBar: 4,
            kind: "events",
            events: pick(0.5, [...LAMP_A, ...LAMP_A2, ...LAMP_B, ...LAMP_END]),
          },
        },
        {
          type: "text",
          title: "Keeping fingerstyle in your life",
          html: `<p>You now own five tools: the p-i-m-a arpeggio, the 4/4 ballad pattern, the 6/8 roll, the alternating bass and the travis thumb. Between them they will accompany almost any slow or mid-tempo song you want to play.</p>
<ul>
<li>When a song feels too gentle for strumming, try the ballad pattern (4/4) or the roll (6/8).</li>
<li>When it bounces along, try the travis pattern.</li>
<li>Any chart in the <strong>Songs</strong> library or in <strong>My Songs</strong> can be fingerpicked: read the chord names and let your picking hand choose the pattern.</li>
<li>Keep <strong>Lamp at the Window</strong> as a party piece. Two minutes of it, three times a week, will keep the fingers fluent.</li>
</ul>
<p>Next, you will pick the plectrum back up for something completely different: scales, licks and your first improvised solos.</p>`,
        },
      ],
    },
  ],
};
