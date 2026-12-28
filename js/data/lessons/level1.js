// data/lessons/level1.js — Level 1 "First notes, first chords": notes on strings 1–3, counting,
// Em and Am, down-strums in time, the first chord change and a first song.
// Schema: docs/ARCHITECTURE.md → Content. Validated by tests/data.test.js.
// Conventions: string 6 = low E (thickest) … string 1 = high e. Notes are [string, fret, beats].

// Traditional melodies, written once and reused for the "learn it" and "play it in time" versions.
const MARY_HAD_A_LITTLE_LAMB = [
  [1, 0, 1], [2, 3, 1], [2, 1, 1], [2, 3, 1],
  [1, 0, 1], [1, 0, 1], [1, 0, 2],
  [2, 3, 1], [2, 3, 1], [2, 3, 2],
  [1, 0, 1], [1, 3, 1], [1, 3, 2],
  [1, 0, 1], [2, 3, 1], [2, 1, 1], [2, 3, 1],
  [1, 0, 1], [1, 0, 1], [1, 0, 1], [1, 0, 1],
  [2, 3, 1], [2, 3, 1], [1, 0, 1], [2, 3, 1],
  [2, 1, 4],
];

// Beethoven's theme, in C, with the rhythm of bars 4 and 8 simplified to plain quarter and half notes.
const ODE_TO_JOY = [
  [1, 0, 1], [1, 0, 1], [1, 1, 1], [1, 3, 1],
  [1, 3, 1], [1, 1, 1], [1, 0, 1], [2, 3, 1],
  [2, 1, 1], [2, 1, 1], [2, 3, 1], [1, 0, 1],
  [1, 0, 1], [2, 3, 1], [2, 3, 2],
  [1, 0, 1], [1, 0, 1], [1, 1, 1], [1, 3, 1],
  [1, 3, 1], [1, 1, 1], [1, 0, 1], [2, 3, 1],
  [2, 1, 1], [2, 1, 1], [2, 3, 1], [1, 0, 1],
  [2, 3, 1], [2, 1, 1], [2, 1, 2],
];

// "Twinkle, Twinkle, Little Star" (traditional French melody) in G.
const TWINKLE_A = [
  [3, 0, 1], [3, 0, 1], [2, 3, 1], [2, 3, 1],
  [1, 0, 1], [1, 0, 1], [2, 3, 2],
  [2, 1, 1], [2, 1, 1], [2, 0, 1], [2, 0, 1],
  [3, 2, 1], [3, 2, 1], [3, 0, 2],
];
const TWINKLE_B = [
  [2, 3, 1], [2, 3, 1], [2, 1, 1], [2, 1, 1],
  [2, 0, 1], [2, 0, 1], [3, 2, 2],
];
const TWINKLE = [...TWINKLE_A, ...TWINKLE_B, ...TWINKLE_B, ...TWINKLE_A];

// Sa Re Ga Ma Pa Dha Ni Sa with Sa = G, up and back down.
const SARGAM_UP = [[3, 0, 1], [3, 2, 1], [2, 0, 1], [2, 1, 1], [2, 3, 1], [1, 0, 1], [1, 2, 1], [1, 3, 1]];
const SARGAM = [...SARGAM_UP, ...SARGAM_UP.slice().reverse()];

export default {
  level: 1,
  title: 'First notes, first chords',
  description: 'Learn the notes on the three thin strings, play well-known melodies, count the beat, and strum your first two chords in a real song.',
  lessons: [
    // ------------------------------------------------------------------------------------------
    {
      id: 'l1-01',
      title: 'The first string: E, F and G',
      summary: 'Learn the musical alphabet and three notes on the thin e string, then play a short tune made from them.',
      minutes: 12,
      goals: [
        'Know the seven letter names of music',
        'Play E, F and G on string 1 and say their names',
        'Keep your eyes on the screen for a few notes at a time',
      ],
      steps: [
        {
          type: 'text',
          title: 'The musical alphabet',
          html: `
<p>Welcome to Level 1. Your guitar is in tune, you sit comfortably and you can make a clean note. Now we give the notes names and start making music with them.</p>
<p>Music uses only seven letters: <strong>A B C D E F G</strong>. After G it starts again from A, a step higher. That is the whole alphabet.</p>
<p>If you grew up with Indian music you may know notes as <strong>Sa Re Ga Ma Pa Dha Ni</strong>. It is the same idea with different names: seven steps, then Sa again. We will use both now and then, because they help each other.</p>
<p>On the guitar every string and fret is one of these notes. You do not need to learn them all. We will collect them a few at a time, starting with three you have already played.</p>`,
        },
        {
          type: 'text',
          title: 'Three notes on string 1',
          html: `
<ul>
<li><strong>E</strong> — string 1 open (no fingers)</li>
<li><strong>F</strong> — string 1, fret 1, with <strong>finger 1</strong> (index)</li>
<li><strong>G</strong> — string 1, fret 3, with <strong>finger 3</strong> (ring)</li>
</ul>
<p>Notice the pattern: <strong>the finger number matches the fret number</strong>. Fret 1 gets finger 1, fret 3 gets finger 3. Guitarists call this playing in <strong>first position</strong>, and all the melodies in this level use it. Fret 2 belongs to finger 2 and fret 4 to the little finger.</p>
<p>When you play G, leave finger 1 resting on fret 1. It does no harm there, and it will already be in place when F comes back.</p>`,
        },
        {
          type: 'figure',
          figure: 'fretboard',
          caption: 'String 1: E is open, F is at fret 1 (finger 1), G is at fret 3 (finger 3).',
          markers: [
            { string: 1, fret: 0, label: 'E' },
            { string: 1, fret: 1, label: 'F' },
            { string: 1, fret: 3, label: 'G' },
          ],
        },
        {
          type: 'exercise',
          title: 'Say it and play it',
          instructions:
            'Play each note twice and say its name out loud as you pick it: "E, E, F, F, G, G, F, F, E". Saying the name really does make it stick. The game waits for you.',
          chart: {
            id: 'l1-01-say-and-play',
            title: 'Say it and play it',
            bpm: 60,
            kind: 'notes',
            notes: [[1, 0, 1], [1, 0, 1], [1, 1, 1], [1, 1, 1], [1, 3, 1], [1, 3, 1], [1, 1, 1], [1, 1, 1], [1, 0, 4]],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'Eyes up',
          html: `
<p>It is natural to stare at your fretting hand. Looking is fine while you find a new note. But try this small challenge: once a finger is in place, look back at the screen and play the next note or two without looking down.</p>
<p>Your hand has a sense of position, just as you can touch your nose with your eyes closed. Each time you trust it for a moment, it gets better. Soon you will be able to read the highway and let your fingers find their own way.</p>
<p>If you miss, laugh, look down, fix it and carry on.</p>`,
        },
        {
          type: 'exercise',
          title: 'Morning Steps — learn it',
          instructions:
            'A small tune written for these three notes. It climbs up, comes back down, skips between E and G, and comes home to E. The game waits for each note. Use Listen first to hear how it goes.',
          chart: {
            id: 'l1-01-morning-steps-learn',
            title: 'Morning Steps (learn it)',
            bpm: 60,
            kind: 'notes',
            notes: [
              [1, 0, 1], [1, 1, 1], [1, 3, 1], [1, 3, 1],
              [1, 3, 1], [1, 1, 1], [1, 0, 2],
              [1, 0, 1], [1, 3, 1], [1, 0, 1], [1, 3, 1],
              [1, 1, 1], [1, 1, 1], [1, 0, 2],
            ],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Which note is string 1, fret 3?',
              options: ['E', 'F', 'G'],
              answer: 2,
              explain: 'Open is E, fret 1 is F and fret 3 is G.',
            },
            {
              q: 'Which finger plays F on string 1?',
              options: ['Finger 1 (index), because F is at fret 1', 'Finger 3 (ring)', 'Any finger you like'],
              answer: 0,
              explain: 'In first position the finger number matches the fret number: fret 1 is played with finger 1.',
            },
            {
              q: 'What comes after G in the musical alphabet?',
              options: ['H', 'A', 'It stops at G'],
              answer: 1,
              explain: 'There are only seven letters. After G the alphabet starts again at A.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Morning Steps — in time',
          instructions:
            'The same tune in Play mode at a gentle speed. Wait for the four-click count-in, then play each note as it reaches the line. If it feels quick, lower the speed. Smooth and slow is the goal.',
          chart: {
            id: 'l1-01-morning-steps',
            title: 'Morning Steps',
            bpm: 60,
            kind: 'notes',
            notes: [
              [1, 0, 1], [1, 1, 1], [1, 3, 1], [1, 3, 1],
              [1, 3, 1], [1, 1, 1], [1, 0, 2],
              [1, 0, 1], [1, 3, 1], [1, 0, 1], [1, 3, 1],
              [1, 1, 1], [1, 1, 1], [1, 0, 2],
            ],
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l1-02',
      title: 'The second string: B, C and D',
      summary: 'Three more notes with the same fingers on the next string, a five-note climb, and the tune "Mary Had a Little Lamb".',
      minutes: 15,
      goals: [
        'Play B, C and D on string 2',
        'Cross between strings 1 and 2 smoothly',
        'Play "Mary Had a Little Lamb" from memory of the highway',
      ],
      steps: [
        {
          type: 'text',
          title: 'Same fingers, next string',
          html: `
<p>Good news: string 2 uses exactly the same frets and fingers as string 1.</p>
<ul>
<li><strong>B</strong> — string 2 open</li>
<li><strong>C</strong> — string 2, fret 1, finger 1</li>
<li><strong>D</strong> — string 2, fret 3, finger 3</li>
</ul>
<p>There is one new thing to watch. String 1 lies right underneath your fingers now, and you want it free to ring. So your fingers must stand a little taller on their tips and curve over it, like a cat arching its back. If string 1 sounds dead when you play it open, a finger on string 2 is leaning on it.</p>`,
        },
        {
          type: 'figure',
          figure: 'fretboard',
          caption: 'Six notes on two strings. String 2: B, C, D. String 1: E, F, G. Same frets, same fingers.',
          markers: [
            { string: 2, fret: 0, label: 'B' },
            { string: 2, fret: 1, label: 'C' },
            { string: 2, fret: 3, label: 'D' },
            { string: 1, fret: 0, label: 'E' },
            { string: 1, fret: 1, label: 'F' },
            { string: 1, fret: 3, label: 'G' },
          ],
        },
        {
          type: 'exercise',
          title: 'B, C and D',
          instructions:
            'On string 2 (blue lane): open is B, fret 1 with finger 1 is C, fret 3 with finger 3 is D. Say the names as you play. The game waits for you.',
          chart: {
            id: 'l1-02-b-c-d',
            title: 'B, C and D',
            bpm: 60,
            kind: 'notes',
            notes: [
              [2, 0, 1], [2, 0, 1], [2, 1, 1], [2, 1, 1],
              [2, 3, 1], [2, 3, 1], [2, 1, 1], [2, 1, 1],
              [2, 0, 1], [2, 1, 1], [2, 3, 1], [2, 1, 1],
              [2, 0, 4],
            ],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'Five notes in a row: Sa Re Ga Ma Pa',
          html: `
<p>Put the two strings together and you can walk up five neighbouring notes: <strong>C, D, E, F, G</strong>.</p>
<p>If you call C "Sa", those five notes are <strong>Sa Re Ga Ma Pa</strong>. Sing them as you play if you like. Singing along, even very quietly, is one of the best habits a guitarist can have.</p>
<ul>
<li>C — string 2, fret 1 (finger 1)</li>
<li>D — string 2, fret 3 (finger 3)</li>
<li>E — string 1, open</li>
<li>F — string 1, fret 1 (finger 1)</li>
<li>G — string 1, fret 3 (finger 3)</li>
</ul>
<p>The tricky moment is the hop from D on string 2 to open E on string 1. Lift your fingers only a little, and let the pick make a small move to the next string.</p>`,
        },
        {
          type: 'exercise',
          title: 'Five-note climb',
          instructions:
            'Climb C, D, E, F, G and come back down G, F, E, D, C. Then once more. Keep your fingers arched so that the open E on string 1 rings clearly.',
          chart: {
            id: 'l1-02-five-note-climb',
            title: 'Five-note climb',
            bpm: 60,
            kind: 'notes',
            notes: [
              [2, 1, 1], [2, 3, 1], [1, 0, 1], [1, 1, 1], [1, 3, 2],
              [1, 3, 1], [1, 1, 1], [1, 0, 1], [2, 3, 1], [2, 1, 2],
              [2, 1, 1], [2, 3, 1], [1, 0, 1], [1, 1, 1], [1, 3, 2],
              [1, 3, 1], [1, 1, 1], [1, 0, 1], [2, 3, 1], [2, 1, 2],
            ],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'A tune you already know',
          html: `
<p>"Mary Had a Little Lamb" is a traditional children's song, and it is perfect for today because it uses only four of your notes: <strong>C, D, E and G</strong>.</p>
<p>It begins on E (string 1 open), steps down to D and C on string 2, and climbs back. Because you already know how it should sound, your ear will tell you at once if a note is wrong. That is your ear starting to work as a musician's ear.</p>
<p>Learn it in Wait mode first. There is no prize for speed.</p>`,
        },
        {
          type: 'exercise',
          title: 'Mary Had a Little Lamb — learn it',
          instructions:
            'Starts on open E (string 1). The first phrase is E, D, C, D, E, E, E. The game waits for every note, so take your time finding D (string 2, fret 3, finger 3) and C (string 2, fret 1, finger 1).',
          chart: {
            id: 'l1-02-mary-learn',
            title: 'Mary Had a Little Lamb (learn it)',
            bpm: 66,
            kind: 'notes',
            notes: MARY_HAD_A_LITTLE_LAMB,
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Which note is string 2, fret 1?',
              options: ['B', 'C', 'D'],
              answer: 1,
              explain: 'String 2 open is B, fret 1 is C and fret 3 is D.',
            },
            {
              q: 'While you hold C on string 2, the open string 1 sounds dead. Why?',
              options: ['String 1 is out of tune', 'The finger holding C is leaning on string 1', 'You picked too softly'],
              answer: 1,
              explain: 'A finger that lies too flat touches the string below it. Stand the finger up on its tip and curve it over string 1.',
            },
            {
              q: 'If C is "Sa", which note is "Pa"?',
              options: ['E', 'F', 'G'],
              answer: 2,
              explain: 'Sa Re Ga Ma Pa is C D E F G, so Pa is G: string 1, fret 3.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Mary Had a Little Lamb — in time',
          instructions:
            'Now with the beat. Listen to the count-in and keep going even if a note goes wrong. Carrying on through a slip is a real musical skill, and you are practising it right now.',
          chart: {
            id: 'l1-02-mary',
            title: 'Mary Had a Little Lamb',
            bpm: 66,
            kind: 'notes',
            notes: MARY_HAD_A_LITTLE_LAMB,
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l1-03',
      title: 'Counting: beats, bars and long and short notes',
      summary: 'Feel the beat, count 1-2-3-4 and play notes that last one, two and four beats. Then play Beethoven\'s "Ode to Joy" in time.',
      minutes: 15,
      goals: [
        'Tap and count a steady 1-2-3-4',
        'Play quarter notes, half notes and whole notes',
        'Understand "early" and "late" feedback from the app',
        'Play "Ode to Joy" with the beat',
      ],
      steps: [
        {
          type: 'text',
          title: 'The beat',
          html: `
<p>Put on any song you love and your foot starts to tap. What you are tapping is the <strong>beat</strong>, the steady pulse underneath the music. Playing the right notes is half of music. Playing them <strong>on the beat</strong> is the other half, and honestly it is the half that makes people nod along.</p>
<ul>
<li><strong>Tempo</strong> is the speed of the beat. It is measured in <strong>bpm</strong>, beats per minute. 60 bpm is one beat every second, like a clock. 120 bpm is twice as fast.</li>
<li>Beats come in small groups called <strong>bars</strong>. Most pop, rock and film songs have <strong>four beats in a bar</strong>. So we count: <strong>1, 2, 3, 4, 1, 2, 3, 4</strong>…</li>
<li>Beat 1 is the strong one. It feels like "home".</li>
</ul>
<p>Try it now without the guitar. Tap your foot slowly and evenly and count out loud: "ONE, two, three, four, ONE, two, three, four". Counting aloud feels silly for about a week. Then it becomes your secret weapon.</p>`,
        },
        {
          type: 'text',
          title: 'Long notes and short notes',
          html: `
<p>Notes can last for different numbers of beats. Three lengths cover almost everything for now:</p>
<ul>
<li><strong>Quarter note</strong> — lasts <strong>1 beat</strong>. Four of them fill a bar. Count "1, 2, 3, 4" and play on every number.</li>
<li><strong>Half note</strong> — lasts <strong>2 beats</strong>. Play on 1 and let it ring through 2. Play again on 3 and let it ring through 4.</li>
<li><strong>Whole note</strong> — lasts <strong>4 beats</strong>, a whole bar. Play on 1 and let it ring while you count "2, 3, 4".</li>
</ul>
<p>On the highway, the length of a note is shown by its <strong>tail</strong>. A long tail means "keep holding, let it ring". The rule for long notes: you keep counting, the note keeps singing, and you do not play again until the next note arrives.</p>
<p>A <strong>rest</strong> is a silence that also lasts a number of beats. You still count through it.</p>`,
        },
        {
          type: 'text',
          title: 'The click, the count-in and "early / late"',
          html: `
<p>In Play mode you hear a <strong>metronome</strong> click on every beat, with a higher click on beat 1. Before the music starts you get a <strong>count-in</strong> of one bar, "1, 2, 3, 4", so you can feel the speed before your first note.</p>
<p>After each note the app tells you how your timing was: <strong>perfect</strong>, <strong>good</strong>, <strong>early</strong> or <strong>late</strong>.</p>
<ul>
<li>Most beginners play <strong>early</strong>. We rush because we are nervous. The cure is to breathe, listen to the click, and let the note come to you.</li>
<li>If you play <strong>late</strong>, your fingers are probably still searching. Lower the speed, or go back to Wait mode for a moment.</li>
<li>If the app says "late" on almost every note even though you feel right on the click, your device may be adding a delay. Open <strong>Settings</strong> and run the <strong>Timing delay</strong> calibration once.</li>
</ul>`,
        },
        {
          type: 'exercise',
          title: 'Quarter notes: one per beat',
          instructions:
            'Open B string (string 2) on every beat for two bars, then open E string (string 1) for two bars. Count out loud "1, 2, 3, 4" with the click. Aim to land exactly with the click, not ahead of it.',
          chart: {
            id: 'l1-03-quarter-notes',
            title: 'Quarter notes',
            bpm: 60,
            kind: 'notes',
            notes: [
              [2, 0, 1], [2, 0, 1], [2, 0, 1], [2, 0, 1], [2, 0, 1], [2, 0, 1], [2, 0, 1], [2, 0, 1],
              [1, 0, 1], [1, 0, 1], [1, 0, 1], [1, 0, 1], [1, 0, 1], [1, 0, 1], [1, 0, 1], [1, 0, 1],
            ],
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'exercise',
          title: 'Half notes and whole notes',
          instructions:
            'Now the notes are longer. Two bars of half notes (play on 1 and 3), then two bars of whole notes (play on 1 only). Keep counting all four beats aloud and let every note ring for its full length. Waiting is the hard part.',
          chart: {
            id: 'l1-03-half-and-whole',
            title: 'Half notes and whole notes',
            bpm: 60,
            kind: 'notes',
            notes: [[3, 0, 2], [3, 0, 2], [2, 0, 2], [2, 0, 2], [3, 0, 4], [2, 0, 4]],
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'exercise',
          title: 'Mixed lengths, with a rest',
          instructions:
            'Quarter, half and whole notes mixed together on C, D and E, with one silent beat in bar 3. During the rest you play nothing, but keep counting. Watch the tails to see how long each note lasts.',
          chart: {
            id: 'l1-03-mixed-lengths',
            title: 'Mixed lengths',
            bpm: 60,
            kind: 'notes',
            notes: [
              [2, 1, 1], [2, 1, 1], [2, 3, 2],
              [1, 0, 1], [1, 0, 1], [2, 3, 2],
              [2, 1, 1], [2, 3, 1], [1, 0, 1], ['r', 1],
              [2, 1, 4],
            ],
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'How many beats does a half note last?',
              options: ['1 beat', '2 beats', '4 beats'],
              answer: 1,
              explain: 'A quarter note lasts 1 beat, a half note 2 beats, a whole note 4 beats.',
            },
            {
              q: 'The app keeps telling you that you are "early". What helps most?',
              options: ['Playing louder', 'Relaxing, listening to the click and waiting for the note to reach the line', 'Turning the metronome off'],
              answer: 1,
              explain: 'Playing early is rushing. Breathe out, lower the speed if needed, and let the beat lead you.',
            },
            {
              q: 'What does 60 bpm mean?',
              options: ['60 notes in the song', '60 beats every minute, one per second', 'The volume is 60 percent'],
              answer: 1,
              explain: 'bpm is beats per minute. 60 bpm ticks once every second, like a clock.',
            },
            {
              q: 'During a rest, what do you do?',
              options: ['Stop counting until the next note', 'Play nothing, but keep counting the beats', 'Repeat the previous note'],
              answer: 1,
              explain: 'A rest is silence that still takes up time. The count never stops.',
            },
          ],
        },
        {
          type: 'text',
          title: 'Ode to Joy',
          html: `
<p>Time for a famous melody: the "Ode to Joy" theme from Beethoven's Ninth Symphony, written two hundred years ago and loved all over the world. It uses five notes you know: <strong>C, D, E, F and G</strong>.</p>
<p>Almost every note is a quarter note, one per beat, so it is ideal for practising a steady pulse. The tune begins <strong>E, E, F, G, G, F, E, D</strong>. At the end of each line there is one half note where you hold for two beats.</p>
<p>We have made the rhythm at the end of each line slightly simpler than the original, so every note falls squarely on a beat.</p>`,
        },
        {
          type: 'exercise',
          title: 'Ode to Joy — learn it',
          instructions:
            'Find the notes with no time pressure. It starts on open E (string 1), climbs to F and G, comes back down through E to D and C on string 2, and climbs again. The second line is almost the same as the first.',
          chart: {
            id: 'l1-03-ode-to-joy-learn',
            title: 'Ode to Joy (learn it)',
            bpm: 66,
            kind: 'notes',
            notes: ODE_TO_JOY,
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'Ode to Joy — in time',
          instructions:
            'With the beat this time. Count "1, 2, 3, 4" in your head, one note per count, and hold the last note of each line for two. Start with the speed turned down if you wish, then bring it up over a few days.',
          chart: {
            id: 'l1-03-ode-to-joy',
            title: 'Ode to Joy',
            bpm: 66,
            kind: 'notes',
            notes: ODE_TO_JOY,
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l1-04',
      title: 'The third string, a lullaby and the sargam',
      summary: 'Add G and A on string 3, play "Twinkle, Twinkle, Little Star" and then a full Sa Re Ga Ma Pa Dha Ni Sa across three strings.',
      minutes: 15,
      goals: [
        'Play G and A on string 3',
        'Play "Twinkle, Twinkle, Little Star" across three strings',
        'Play a complete eight-note scale (sargam) up and down',
      ],
      steps: [
        {
          type: 'text',
          title: 'Two notes on string 3',
          html: `
<p>String 3 gives you two more notes, and you met both of them in "Hot Cross Buns":</p>
<ul>
<li><strong>G</strong> — string 3 open</li>
<li><strong>A</strong> — string 3, fret 2, with <strong>finger 2</strong> (middle)</li>
</ul>
<p>This is the first job for finger 2. Remember the rule of first position: fret 2 belongs to finger 2.</p>
<p>You now have eight notes in a row across three strings: <strong>G, A</strong> on string 3, <strong>B, C, D</strong> on string 2 and <strong>E, F, G</strong> on string 1. Notice that there are two different Gs: a lower one (string 3 open) and a higher one (string 1, fret 3). Same letter, same family, eight steps apart. Musicians call that distance an <strong>octave</strong>.</p>`,
        },
        {
          type: 'figure',
          figure: 'fretboard',
          caption: 'All eight notes so far. String 3: G, A. String 2: B, C, D. String 1: E, F, G.',
          markers: [
            { string: 3, fret: 0, label: 'G' },
            { string: 3, fret: 2, label: 'A' },
            { string: 2, fret: 0, label: 'B' },
            { string: 2, fret: 1, label: 'C' },
            { string: 2, fret: 3, label: 'D' },
            { string: 1, fret: 0, label: 'E' },
            { string: 1, fret: 1, label: 'F' },
            { string: 1, fret: 3, label: 'G' },
          ],
        },
        {
          type: 'exercise',
          title: 'G, A, B and back',
          instructions:
            'Walk from open G (string 3) to A (string 3, fret 2, finger 2) to open B (string 2) and back down. Then carry on up to C and D. The game waits for you.',
          chart: {
            id: 'l1-04-g-a-b',
            title: 'G, A, B and back',
            bpm: 60,
            kind: 'notes',
            notes: [
              [3, 0, 1], [3, 2, 1], [2, 0, 2],
              [2, 0, 1], [3, 2, 1], [3, 0, 2],
              [3, 0, 1], [3, 2, 1], [2, 0, 1], [2, 1, 1],
              [2, 3, 2], [2, 0, 1], [3, 2, 1],
              [3, 0, 4],
            ],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'Twinkle, Twinkle, Little Star',
          html: `
<p>This old French melody is known everywhere, and it travels across all three of your strings. It is longer than anything you have played so far, but it is built from just two short phrases that repeat:</p>
<ul>
<li><strong>Phrase A:</strong> G G D D E E D, then C C B B A A G</li>
<li><strong>Phrase B:</strong> D D C C B B A (played twice)</li>
<li>Then phrase A once more.</li>
</ul>
<p>The big jump is right at the start: from open G on string 3 to D on string 2 (fret 3, finger 3). Get finger 3 ready over its fret before you begin.</p>`,
        },
        {
          type: 'exercise',
          title: 'Twinkle, Twinkle — learn it',
          instructions:
            'Take it phrase by phrase in Wait mode. Each pair of notes is the same note played twice, which gives you time to think about where the next one lives.',
          chart: {
            id: 'l1-04-twinkle-learn',
            title: 'Twinkle, Twinkle, Little Star (learn it)',
            bpm: 66,
            kind: 'notes',
            notes: TWINKLE,
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'Twinkle, Twinkle — in time',
          instructions:
            'The whole lullaby with the beat. Every seventh note is a half note, held for two beats, which is your moment to breathe. Keep the pick movements small as you cross the strings.',
          chart: {
            id: 'l1-04-twinkle',
            title: 'Twinkle, Twinkle, Little Star',
            bpm: 70,
            kind: 'notes',
            notes: TWINKLE,
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'text',
          title: 'A full sargam: Sa Re Ga Ma Pa Dha Ni Sa',
          html: `
<p>Now for something every Indian music student knows: the complete <strong>sargam</strong>, eight notes from Sa up to the next Sa. In Western music it is called the <strong>major scale</strong>, the "do re mi" scale. Most happy-sounding melodies in both traditions are made from it.</p>
<p>We will start on the open G string, so <strong>G is our Sa</strong>:</p>
<ul>
<li><strong>Sa</strong> — G, string 3 open</li>
<li><strong>Re</strong> — A, string 3 fret 2 (finger 2)</li>
<li><strong>Ga</strong> — B, string 2 open</li>
<li><strong>Ma</strong> — C, string 2 fret 1 (finger 1)</li>
<li><strong>Pa</strong> — D, string 2 fret 3 (finger 3)</li>
<li><strong>Dha</strong> — E, string 1 open</li>
<li><strong>Ni</strong> — F sharp, string 1 <strong>fret 2</strong> (finger 2)</li>
<li><strong>Sa</strong> — G, string 1 fret 3 (finger 3)</li>
</ul>
<p>One note is new: <strong>F sharp</strong>, at fret 2 on string 1. "Sharp" simply means one fret higher than the plain letter. Starting from G, the scale only sounds right with F sharp. Try plain F (fret 1) afterwards and you will hear that it sounds slightly sad and "not quite home".</p>`,
        },
        {
          type: 'exercise',
          title: 'Sargam up and down — learn it',
          instructions:
            'Play Sa Re Ga Ma Pa Dha Ni Sa upwards, then straight back down. Sing the syllables if you can. Watch for the new note: Ni is fret 2 on string 1, played with finger 2.',
          chart: {
            id: 'l1-04-sargam-learn',
            title: 'Sargam in G (learn it)',
            bpm: 60,
            kind: 'notes',
            notes: SARGAM,
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Which finger plays A on string 3?',
              options: ['Finger 1', 'Finger 2', 'Finger 3'],
              answer: 1,
              explain: 'A is at fret 2, and in first position fret 2 belongs to finger 2, the middle finger.',
            },
            {
              q: 'What does "sharp" mean, as in F sharp?',
              options: ['Play the note louder', 'One fret higher than the plain note', 'Play it with a pick'],
              answer: 1,
              explain: 'F is fret 1 on string 1, so F sharp is one fret higher, at fret 2.',
            },
            {
              q: 'String 3 open and string 1 fret 3 are both called G. What is the distance between them called?',
              options: ['A bar', 'An octave', 'A chord'],
              answer: 1,
              explain: 'An octave is the distance from one note to the next note with the same name, eight scale steps higher: from Sa to the upper Sa.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Sargam up and down — in time',
          instructions:
            'One note per beat, up and down without stopping. This makes a lovely daily warm-up: it takes twenty seconds and visits three strings and all three fretting fingers. Keep the notes even, like footsteps.',
          chart: {
            id: 'l1-04-sargam',
            title: 'Sargam in G',
            bpm: 66,
            kind: 'notes',
            notes: SARGAM,
            repeat: 2,
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l1-05',
      title: 'Your first chord: E minor',
      summary: 'Play several strings at once. Start with a chord that needs no fingers at all, then build the full six-string E minor.',
      minutes: 15,
      goals: [
        'Understand what a chord is',
        'Strum downwards across several strings as one sound',
        'Play the full E minor chord with every string ringing',
      ],
      steps: [
        {
          type: 'text',
          title: 'From single notes to chords',
          html: `
<p>So far you have played one note at a time, which is called playing a <strong>melody</strong>. A <strong>chord</strong> is three or more notes played together. Chords are what you hear when someone strums a guitar and sings. Learn a handful and you can accompany thousands of songs.</p>
<p>A chord has a letter name, like a note. A small <strong>m</strong> after the letter means <strong>minor</strong>. So <strong>Em</strong> is read "E minor". Minor chords have a soft, thoughtful, slightly sad colour. Many romantic Hindi film songs and gentle pop ballads live in minor chords.</p>
<p>To play a chord you <strong>strum</strong>: the pick sweeps across several strings in one quick movement, so they sound together.</p>`,
        },
        {
          type: 'text',
          title: 'How to strum downwards',
          html: `
<ul>
<li>Hold the pick as before, perhaps a little more loosely. In strumming the pick should give slightly as it crosses the strings.</li>
<li>Start with the pick just above the first string you want to play.</li>
<li>Let your hand <strong>fall</strong> through the strings towards the floor in one smooth movement, as if brushing crumbs off your shirt. The motion comes from the forearm turning and the wrist staying loose.</li>
<li>Do not stop on each string. You want <strong>one sound</strong>, not a slow "plink, plink, plink".</li>
<li>Strum over the sound hole or just beside it.</li>
</ul>
<p>This is called a <strong>down-strum</strong>. On the screen it is shown as a downward arrow.</p>`,
        },
        {
          type: 'chord',
          chord: 'Em_easy',
          tips: [
            'This baby version of E minor needs no fretting fingers at all. Rest your fretting hand lightly on your knee or hold the neck loosely without touching the strings.',
            'Strum only the three thinnest strings: 3, 2 and 1. Start the pick just above string 3.',
            'Let the three strings ring together and listen. That gentle, open sound is E minor.',
            'Use the "check my chord" listener to see whether all three strings are heard.',
          ],
          commonMistakes: [
            'Starting the strum too high and hitting the thick strings. It will not sound terrible, but aim for just the thin three for now.',
            'Strumming so slowly that you hear three separate notes. Let the hand drop through in one movement.',
            'Gripping the pick so tightly that it clacks against the strings. Loosen your hold a little.',
          ],
        },
        {
          type: 'exercise',
          title: 'Easy Em: one strum per bar',
          instructions:
            'Strum the three thin strings once at the start of each bar and let them ring while you count "2, 3, 4". The game waits until it hears your chord, so there is no hurry.',
          chart: {
            id: 'l1-05-easy-em-whole',
            title: 'Easy Em, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['Em_easy', 'Em_easy', 'Em_easy', 'Em_easy'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'chord',
          chord: 'Em',
          tips: [
            'Now the real thing. Finger 2 (middle) goes on string 5 at fret 2. Finger 3 (ring) goes on string 4 at fret 2, right beside it.',
            'Both fingers sit in the same fret, so tuck them close together, with finger 3 as near to the metal fret as it can get.',
            'Stand both fingers up on their tips so that string 3, just underneath them, is free to ring.',
            'Strum all six strings, starting from the thick low E. This is one of the fullest, richest chords on the guitar.',
            'Many players use fingers 1 and 2 for this chord instead. Both ways are correct. We use 2 and 3 because it makes the next chords easier to reach.',
          ],
          commonMistakes: [
            'String 3 (G) sounds dead: finger 3 is lying flat and touching it. Arch the finger more and bring your wrist slightly forward.',
            'String 5 or 4 buzzes: slide the fingers closer to the fret and press a touch more firmly.',
            'The thumb creeps over the top of the neck and the palm hugs it. Bring the thumb back behind the neck so the fingers can arch.',
          ],
        },
        {
          type: 'text',
          title: 'The string-by-string check',
          html: `
<p>Here is a habit worth keeping for every new chord. Hold the chord, then pick the strings <strong>one at a time</strong>, slowly, from thick to thin. Each string should ring clearly.</p>
<ul>
<li>If a <strong>fretted</strong> string buzzes or thuds, that finger needs to move closer to the fret or press a little more.</li>
<li>If an <strong>open</strong> string is silent, a neighbouring finger is touching it. Find the culprit and arch it.</li>
</ul>
<p>Fix one string at a time. Do not expect all six to be perfect on day one. If four or five ring, that is a fine start, and the rest will come within days.</p>
<p>The next exercise does exactly this check with the app listening to each string.</p>`,
        },
        {
          type: 'exercise',
          title: 'Em, one string at a time',
          instructions:
            'Hold the full Em chord and keep it held throughout. Pick each string separately from string 6 down to string 1. The game waits for each clean note: open, 2, 2, open, open, open.',
          chart: {
            id: 'l1-05-em-string-check',
            title: 'Em string check',
            bpm: 60,
            kind: 'notes',
            notes: [[6, 0, 2], [5, 2, 2], [4, 2, 2], [3, 0, 2], [2, 0, 2], [1, 0, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'Full Em: one strum per bar',
          instructions:
            'Strum all six strings once per bar and let the chord ring. In the bars of silence between strums, keep your fingers pressed. The game waits for each strum.',
          chart: {
            id: 'l1-05-em-whole',
            title: 'Em, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['Em', 'Em', 'Em', 'Em'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'What is a chord?',
              options: ['One very loud note', 'Three or more notes played together', 'A fast melody'],
              answer: 1,
              explain: 'A chord is several notes sounding at once. Strumming is how guitarists play them.',
            },
            {
              q: 'In the full Em chord, which strings do you strum?',
              options: ['Only the three thin strings', 'All six strings', 'Only strings 5 and 4'],
              answer: 1,
              explain: 'Em uses every string: two are fretted and four ring open. That is why it sounds so full.',
            },
            {
              q: 'You hold Em and string 3 is silent. What is the likely cause?',
              options: ['The finger on string 4 is leaning on string 3', 'String 3 is not part of the chord', 'You need a thicker pick'],
              answer: 0,
              explain: 'A flat finger touches the string below it. Stand it up on its tip so the open string underneath can ring.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Em in time: two strums per bar',
          instructions:
            'Now with the beat. Strum Em on beat 1 and on beat 3 of every bar, counting "ONE, two, THREE, four". These are half-note strums. Stay relaxed and let the chord ring between strums.',
          chart: {
            id: 'l1-05-em-half',
            title: 'Em, two strums per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['Em', 'Em', 'Em', 'Em'],
            pattern: 'D-D-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l1-06',
      title: 'Your second chord: A minor',
      summary: 'A minor is the heart of countless gentle songs. Learn a two-finger version first, then the full chord.',
      minutes: 15,
      goals: [
        'Play an easy three-string A minor',
        'Play the full A minor chord with three fingers',
        'Start a strum from string 5, leaving string 6 out',
      ],
      steps: [
        {
          type: 'text',
          title: 'Meet A minor',
          html: `
<p><strong>Am</strong>, "A minor", is probably the most loved minor chord on the guitar. It has a warm, wistful sound. You will hear it in slow romantic film songs, in folk music and in half the pop ballads ever written.</p>
<p>It needs three fingers, which is a step up from Em. So we will build it in two stages: first a small version on three strings, then the full chord.</p>
<p>A new detail: in A minor the thickest string (string 6) is <strong>not played</strong>. On the chord box it has an <strong>x</strong> above it. The lowest note of the chord should be the open A string, string 5. That low A is called the <strong>root</strong> of the chord, the note the chord is named after.</p>`,
        },
        {
          type: 'chord',
          chord: 'Am_easy',
          tips: [
            'Finger 1 (index) presses string 2 at fret 1.',
            'Finger 2 (middle) presses string 3 at fret 2.',
            'String 1 stays open. Strum only the three thin strings.',
            'Keep finger 1 standing tall on its tip so the open string 1 underneath it can ring. That bright top note is what makes the chord sparkle.',
          ],
          commonMistakes: [
            'String 1 is silent: finger 1 is lying flat across it. Curl the finger more and press with the very tip.',
            'The fingers are far from their frets, so the notes buzz. Slide each fingertip up close to its metal fret.',
            'Strumming the thick strings by accident. Begin the strum just above string 3.',
          ],
        },
        {
          type: 'exercise',
          title: 'Easy Am: one strum per bar',
          instructions:
            'Hold the two-finger Am and strum the three thin strings once per bar. Let it ring for the whole bar. The game waits for each strum.',
          chart: {
            id: 'l1-06-easy-am-whole',
            title: 'Easy Am, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['Am_easy', 'Am_easy', 'Am_easy', 'Am_easy'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'chord',
          chord: 'Am',
          tips: [
            'Finger 1 stays where it was: string 2, fret 1.',
            'Finger 2 moves up one string, to string 4 at fret 2.',
            'Finger 3 (ring) takes over string 3 at fret 2, tucked in just below finger 2.',
            'Fingers 2 and 3 sit side by side in fret 2. This is the very same pair you used for Em, just one string closer to the floor.',
            'Strum five strings, starting from the open string 5. Leave the thick string 6 out.',
          ],
          commonMistakes: [
            'String 1 is muted by the underside of finger 1. Curl it more and keep your palm away from the neck.',
            'Finger 3 gets pushed away from the fret by finger 2, so string 3 buzzes. Angle your hand slightly so both fingertips fit.',
            'Hitting string 6 on every strum. Aim the pick at string 5 as your starting point. An occasional accident is not a disaster.',
            'Squeezing hard with the thumb. The thumb only rests behind the neck. The fingers do the pressing.',
          ],
        },
        {
          type: 'text',
          title: 'Leaving out the thick string',
          html: `
<p>Starting a strum from string 5 takes a little aim. Here are two ways to make it easier:</p>
<ul>
<li><strong>Aim with your eyes first.</strong> For a few strums, look at your picking hand and place the pick on string 5 before you strum. Then try it without looking.</li>
<li><strong>Use your thumb as a silencer.</strong> Let the tip of your fretting-hand thumb peek over the top of the neck and lightly touch string 6. Now, even if the pick hits it, the string stays quiet. Only do this if it is comfortable for your hand.</li>
</ul>
<p>And do not worry too much. The open low E actually belongs to the A minor family of notes, so when you hit it by mistake the chord just sounds a bit heavier and muddier, not wrong.</p>`,
        },
        {
          type: 'exercise',
          title: 'Am, one string at a time',
          instructions:
            'Hold the full Am chord and pick each string from string 5 down to string 1, then string 5 again: open, 2, 2, 1, open. The game waits for each clean note. If one will not ring, find which finger is in its way.',
          chart: {
            id: 'l1-06-am-string-check',
            title: 'Am string check',
            bpm: 60,
            kind: 'notes',
            notes: [[5, 0, 2], [4, 2, 2], [3, 2, 2], [2, 1, 2], [1, 0, 2], [5, 0, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'Full Am: one strum per bar',
          instructions:
            'Strum the full Am from string 5 once per bar, with the game waiting for you. Between strums, lift your fingers off completely, shake your hand, and put the chord back on. Taking a chord off and on again is how the shape gets into your hand.',
          chart: {
            id: 'l1-06-am-whole',
            title: 'Am, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['Am', 'Am', 'Am', 'Am'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Which string is left out of the A minor chord?',
              options: ['String 1, the thin e', 'String 6, the thick low E', 'String 3'],
              answer: 1,
              explain: 'The chord box shows an x over string 6. The strum starts from the open A string, string 5.',
            },
            {
              q: 'What is the "root" of a chord?',
              options: ['The note the chord is named after', 'The highest note in the chord', 'The finger that presses hardest'],
              answer: 0,
              explain: 'The root of A minor is A. In this chord shape it is the open string 5, the lowest note you strum.',
            },
            {
              q: 'How are the fingers of Em and Am related?',
              options: [
                'They have nothing in common',
                'Fingers 2 and 3 make the same side-by-side pair, one string closer to the floor in Am, and finger 1 is added',
                'Am uses the little finger instead',
              ],
              answer: 1,
              explain: 'In Em fingers 2 and 3 sit on strings 5 and 4. In Am the same pair sits on strings 4 and 3, with finger 1 added on string 2. This will make changing between them much easier.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Am in time: two strums per bar',
          instructions:
            'With the beat: strum Am on beats 1 and 3, "ONE, two, THREE, four". Keep your shoulders down and your fretting thumb soft. If your fingertips are tender, this is a good place to stop for today.',
          chart: {
            id: 'l1-06-am-half',
            title: 'Am, two strums per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['Am', 'Am', 'Am', 'Am'],
            pattern: 'D-D-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l1-07',
      title: 'Strumming in time',
      summary: 'Turn your strumming arm into a steady pendulum and play one, two and four down-strums in a bar with the beat.',
      minutes: 12,
      goals: [
        'Strum from a relaxed arm, not a stiff wrist',
        'Play whole-note, half-note and quarter-note strums in time',
        'Count aloud while strumming',
      ],
      steps: [
        {
          type: 'text',
          title: 'Rhythm is the boss',
          html: `
<p>Here is something that surprises most beginners: when you accompany a song, <strong>a steady rhythm matters more than perfect chords</strong>. Listeners forgive a buzzing string. They notice at once when the beat stumbles.</p>
<p>So today is all about the strumming hand. The chords stay simple: Em and Am, one at a time, with no changes yet.</p>`,
        },
        {
          type: 'figure',
          figure: 'strumming-hand',
          caption: 'The strumming arm swings from the elbow like a pendulum, with the wrist loose and the forearm resting on the edge of the guitar.',
        },
        {
          type: 'text',
          title: 'Your arm is a pendulum',
          html: `
<ul>
<li><strong>The elbow is the hinge.</strong> Your forearm swings down and up from the elbow, and the wrist follows loosely, the way your hand moves when you shake a thermometer or flick water from your fingers.</li>
<li><strong>Tilt the pick.</strong> On a down-strum let the tip of the pick point slightly upwards, so it slides over the strings instead of digging in.</li>
<li><strong>Brush, do not hit.</strong> You only need to skim the tops of the strings. A big dramatic swing is not needed.</li>
<li><strong>Keep moving.</strong> After each down-strum your hand has to come back up. Let it rise in a relaxed arc, missing the strings, ready to fall again on the next beat.</li>
</ul>
<p>That last point is important. A hand that keeps swinging steadily, down on the beat and up in between, is the foundation of all strumming. Later, the up-swing will also touch the strings, and that is all an "up-strum" is.</p>`,
        },
        {
          type: 'strum',
          pattern: 'D---',
          beatsPerBar: 4,
          bpm: 60,
          tips: [
            'One strum on beat 1, then let the chord ring for the whole bar.',
            'Count aloud: "ONE, two, three, four". Strum only on "ONE".',
            'While the chord rings, let your hand float gently down and up with the beat. It is practising for what comes next.',
          ],
        },
        {
          type: 'strum',
          pattern: 'D-D-',
          beatsPerBar: 4,
          bpm: 60,
          tips: [
            'Two strums per bar, on beats 1 and 3.',
            'Count "ONE, two, THREE, four" and strum on the numbers in capitals.',
            'Make the two strums equally loud and equally long.',
          ],
        },
        {
          type: 'strum',
          pattern: 'DDDD',
          beatsPerBar: 4,
          bpm: 66,
          tips: [
            'Four strums per bar, one on every beat. This is the steady heartbeat of rhythm guitar.',
            'Count "1, 2, 3, 4" out loud, one strum on each number.',
            'Give beat 1 a slightly stronger strum than the others. This small accent makes the rhythm feel alive.',
            'Keep the strums short and light. If your arm tires, you are swinging too far or gripping too hard.',
          ],
        },
        {
          type: 'exercise',
          title: 'Em: from one strum to four',
          instructions:
            'Hold Em the whole way through. Two bars with one strum, two bars with two strums, then four bars with a strum on every beat. Count aloud all the way. The speed of the beat never changes; only the number of strums does.',
          chart: {
            id: 'l1-07-em-one-two-four',
            title: 'Em: one, two, four strums',
            bpm: 60,
            kind: 'chords',
            bars: [
              { chord: 'Em', pattern: 'D---' },
              { chord: 'Em', pattern: 'D---' },
              { chord: 'Em', pattern: 'D-D-' },
              { chord: 'Em', pattern: 'D-D-' },
              'Em', 'Em', 'Em', 'Em',
            ],
            pattern: 'DDDD',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'text',
          title: 'If the rhythm wobbles',
          html: `
<ul>
<li><strong>You speed up.</strong> Nearly everyone does. Listen for the click and aim to land exactly with it, as if your strum were making the click's sound.</li>
<li><strong>Some strums are much louder than others.</strong> Your swing is uneven. Make the movement smaller and think "brush".</li>
<li><strong>The pick catches in the strings.</strong> Hold it a little more loosely, show less of the tip and tilt it slightly.</li>
<li><strong>Your fretting hand tires.</strong> Take the chord off for a few seconds between tries. Short rests are part of practising.</li>
</ul>
<p>The app listens for <strong>when</strong> your strum lands. It cannot hear whether your hand moved down or up, so it trusts you to follow the arrows.</p>`,
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'When accompanying a song, what matters most?',
              options: ['A steady rhythm', 'Playing as loudly as possible', 'Never making a buzzing sound'],
              answer: 0,
              explain: 'A steady beat keeps the song alive. Small flaws in the chords are easily forgiven.',
            },
            {
              q: 'Where does the strumming movement mainly come from?',
              options: ['The fingers holding the pick', 'The forearm swinging from the elbow, with a loose wrist', 'The shoulder'],
              answer: 1,
              explain: 'The forearm swings like a pendulum from the elbow and the wrist follows loosely. The shoulder stays relaxed.',
            },
            {
              q: 'In the pattern with four down-strums per bar, what does your hand do between the strums?',
              options: ['It freezes in the air', 'It swings back up without touching the strings', 'It strums a different chord'],
              answer: 1,
              explain: 'The hand keeps moving like a pendulum: down on each beat and silently back up in between.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Am: steady quarter-note strums',
          instructions:
            'Hold Am and strum on every beat for eight bars, starting each strum from string 5. Count "1, 2, 3, 4" aloud and lean a little on beat 1. If your fingers get tired halfway, keep the strumming hand going anyway. Rhythm first.',
          chart: {
            id: 'l1-07-am-quarters',
            title: 'Am: steady quarter-note strums',
            bpm: 66,
            kind: 'chords',
            bars: ['Am', 'Am', 'Am', 'Am', 'Am', 'Am', 'Am', { chord: 'Am', pattern: 'D---' }],
            pattern: 'DDDD',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l1-08',
      title: 'Your first chord change: Em to Am',
      summary: 'Changing chords in time is the big beginner hurdle. Learn the smart way to practise it, and clear it.',
      minutes: 18,
      goals: [
        'Move fingers 2 and 3 together as one shape',
        'Change between Em and Am without stopping the beat',
        'Use the one-minute changes drill and record a first score',
      ],
      steps: [
        {
          type: 'text',
          title: 'The honest truth about chord changes',
          html: `
<p>You can play Em. You can play Am. Getting from one to the other <strong>in time</strong> is a separate skill, and it is the one every beginner finds hard. If your first changes are slow and clumsy, you are completely normal.</p>
<p>The good news is that changing chords is pure repetition. There is no trick you might be missing and no talent involved. Your fingers need to make the journey a few hundred times, and then they simply know it. This lesson shows you how to make those repetitions count.</p>`,
        },
        {
          type: 'text',
          title: 'Move the pair as one shape',
          html: `
<p>Look at the two chords side by side. Fingers 2 and 3 make the same little pair in both:</p>
<ul>
<li><strong>Em:</strong> finger 2 on string 5, finger 3 on string 4, both at fret 2.</li>
<li><strong>Am:</strong> finger 2 on string 4, finger 3 on string 3, both at fret 2. Plus finger 1 on string 2 at fret 1.</li>
</ul>
<p>So from Em to Am, the pair <strong>moves one string towards the floor, staying together</strong>, and finger 1 drops onto string 2. From Am back to Em, the pair moves one string back up and finger 1 lifts off.</p>
<p>The key idea is to <strong>move the fingers together, as a shape</strong>, and land them at the same time. Beginners tend to place one finger, then the next, then the next. That is three movements. One movement is three times faster.</p>
<ul>
<li>Lift the fingers only a few millimetres off the strings. No flying.</li>
<li>Keep finger 1 hovering just above string 2 while you hold Em, so that it is already close to home.</li>
</ul>`,
        },
        {
          type: 'chord',
          chord: 'Em',
          tips: [
            'A quick reminder of the shape: fingers 2 and 3 on strings 5 and 4, fret 2.',
            'While you hold it, hover finger 1 over string 2, fret 1. It is waiting for A minor.',
            'Strum it once and check that it rings before moving on.',
          ],
          commonMistakes: [
            'Finger 1 curled far away from the fretboard, so it has a long trip to make for Am.',
            'Pressing so hard that the fingers are slow to let go.',
          ],
        },
        {
          type: 'chord',
          chord: 'Am',
          tips: [
            'From Em: shift the pair of fingers 2 and 3 one string towards the floor, and drop finger 1 onto string 2.',
            'Try to land all three fingers at once, even if it is slow.',
            'Strum from string 5 and check that it rings.',
          ],
          commonMistakes: [
            'Placing the fingers one after another. Slow down until all three can arrive together.',
            'Taking the whole hand away from the neck during the change. The thumb can stay resting where it is.',
          ],
        },
        {
          type: 'text',
          title: 'Three stages of practice',
          html: `
<p><strong>Stage 1: silent changes.</strong> No strumming at all. Look at your fingers and move slowly from Em to Am and back, ten times. Think "lift, shift, land". This is where the learning happens.</p>
<p><strong>Stage 2: one strum, then move.</strong> Strum the chord once on beat 1 and use beats 2, 3 and 4 to travel to the next chord. You have lots of time.</p>
<p><strong>Stage 3: less and less travel time.</strong> Two strums per bar, then three. Leave the last beat of the bar free for the change.</p>
<p>And the golden rule of rhythm guitar: <strong>the strumming hand never waits for the fretting hand.</strong> If the new chord is not ready when beat 1 arrives, strum anyway. A slightly messy chord on time sounds far better than a perfect chord that arrives late. The exercises below are slow enough that you will not have to choose very often.</p>`,
        },
        {
          type: 'exercise',
          title: 'Change with all the time in the world',
          instructions:
            'One strum on Em, then move to Am, one strum, and back. The game waits until it hears each chord, so there is no clock at all. Concentrate on moving fingers 2 and 3 together as a pair.',
          chart: {
            id: 'l1-08-change-wait',
            title: 'Em to Am, no clock',
            bpm: 60,
            kind: 'chords',
            bars: ['Em', 'Am', 'Em', 'Am', 'Em', 'Am', 'Em', 'Am'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'The one-minute changes drill',
          html: `
<p>This is the most effective chord-change exercise there is, and guitar teachers everywhere use it.</p>
<ul>
<li>Set a timer for <strong>one minute</strong>.</li>
<li>Change back and forth between two chords, strumming each chord <strong>once</strong>.</li>
<li>Count how many changes you make before the minute ends.</li>
</ul>
<p>The next page does all of this for you: it runs the timer, listens to your strums, counts the changes and saves your best score. Do not worry about a perfect sound here. Go for smooth, relaxed movement.</p>
<p>A first score of 8 to 12 is typical. Do this drill for one minute a day and watch the number climb. When a pair of chords reaches about 30 changes a minute, you can use it comfortably in songs. You can come back to this drill any time from <strong>Tools</strong>.</p>`,
        },
        { type: 'drill', drill: 'chord-change', chords: ['Em', 'Am'], seconds: 60, target: 12 },
        {
          type: 'exercise',
          title: 'One strum per bar, with the beat',
          instructions:
            'Now the clock runs, slowly. Strum on beat 1 and travel to the next chord during beats 2, 3 and 4. Count aloud. If the new chord is not quite ready, strum on beat 1 anyway.',
          chart: {
            id: 'l1-08-change-whole',
            title: 'Em and Am, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['Em', 'Am', 'Em', 'Am', 'Em', 'Am', 'Em', 'Em'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'exercise',
          title: 'Two strums per bar',
          instructions:
            'Strum on beats 1 and 3. Each chord lasts two bars, so you make four strums before you change, and you move during beat 4 of the second bar. Keep your strumming arm swinging gently through the gaps.',
          chart: {
            id: 'l1-08-change-half',
            title: 'Em and Am, two strums per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Am', 'Am'],
            pattern: 'D-D-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'What is the fastest way to move between two chord shapes?',
              options: ['Place one finger at a time, carefully', 'Move the fingers together as one shape and land them at once', 'Take the hand off the neck and start again'],
              answer: 1,
              explain: 'One movement beats three. Go slowly enough that the fingers can travel and land together.',
            },
            {
              q: 'The beat arrives and your new chord is not ready. What should the strumming hand do?',
              options: ['Wait until the chord is perfect', 'Strum on the beat anyway', 'Stop the song'],
              answer: 1,
              explain: 'The rhythm never waits. A slightly unclear chord on the beat sounds better than a clean chord that comes late.',
            },
            {
              q: 'What do you count in the one-minute changes drill?',
              options: ['How many changes you make in one minute', 'How many mistakes you make', 'How loudly you strum'],
              answer: 0,
              explain: 'You count changes per minute, one strum per chord. The app counts for you and keeps your best score.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Three strums, then move',
          instructions:
            'The last step: strum on beats 1, 2 and 3 and use beat 4 to change. The chord changes every bar now. Say it aloud: "strum, strum, strum, move". This is exactly how your first song will work.',
          chart: {
            id: 'l1-08-change-three',
            title: 'Em and Am: three strums and move',
            bpm: 60,
            kind: 'chords',
            bars: ['Em', 'Am', 'Em', 'Am', 'Em', 'Am', 'Em', { chord: 'Em', pattern: 'D---' }],
            pattern: 'DDD-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l1-09',
      title: 'Your first song: "Monsoon Evening"',
      summary: 'Put Em, Am, steady strumming and your new chord change together in a complete song with two parts.',
      minutes: 18,
      goals: [
        'Follow a song map with two sections',
        'Play a 16-bar song from start to finish without stopping',
        'Keep going through small mistakes',
      ],
      steps: [
        {
          type: 'text',
          title: 'A song of your own',
          html: `
<p>Everything you have learned in this level comes together now. "Monsoon Evening" is an original piece written for this course. Picture rain on the window, a cup of chai and a slow, tender melody from an old Hindi film. That is the mood: gentle, a little wistful, never in a hurry.</p>
<p>It uses only <strong>Em</strong> and <strong>Am</strong>, and the rhythm you practised in the last lesson: three strums and a beat to move.</p>
<p>The app plays the chords with you. You are the rhythm guitarist. If you feel like humming a tune over the top, wonderful. That is how songwriters work.</p>`,
        },
        {
          type: 'text',
          title: 'The song map',
          html: `
<p>Songs are built from sections. This one has two, and each is eight bars long. One chord name means one bar of four beats.</p>
<p><strong>Part A</strong> (the verse, calm):</p>
<ul>
<li>Em | Em | Am | Am</li>
<li>Em | Em | Am | Em</li>
</ul>
<p><strong>Part B</strong> (the chorus, a little more feeling):</p>
<ul>
<li>Am | Am | Em | Em</li>
<li>Am | Am | Em | Em</li>
</ul>
<p>Notice that most chords last <strong>two bars</strong>, so you only change every eight beats. There is one quicker spot at the end of Part A, where Am lasts a single bar before going home to Em.</p>
<p>The highway shows the name of the next chord before it arrives. Get used to glancing at it. Knowing what is coming is half of a good chord change.</p>`,
        },
        {
          type: 'exercise',
          title: 'Part A',
          instructions:
            'The verse: Em, Em, Am, Am, then Em, Em, Am, Em. Three strums per bar, with beat 4 free. In the bars where the chord stays the same, simply rest on beat 4. Play it softly.',
          chart: {
            id: 'l1-09-monsoon-part-a',
            title: 'Monsoon Evening — Part A',
            bpm: 63,
            kind: 'chords',
            bars: ['Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Am', 'Em'],
            pattern: 'DDD-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'exercise',
          title: 'Part B',
          instructions:
            'The chorus starts on Am: Am, Am, Em, Em, twice. Strum a little more firmly here than in the verse, so the song lifts. Playing some parts softer and some stronger is called dynamics, and it is what makes music breathe.',
          chart: {
            id: 'l1-09-monsoon-part-b',
            title: 'Monsoon Evening — Part B',
            bpm: 63,
            kind: 'chords',
            bars: ['Am', 'Am', 'Em', 'Em', 'Am', 'Am', 'Em', 'Em'],
            pattern: 'DDD-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'text',
          title: 'How to get through a whole song',
          html: `
<ul>
<li><strong>Never stop to fix a mistake.</strong> If a change goes wrong, let that bar go and join in again at the next one. The song is a moving train, and you can always hop back on.</li>
<li><strong>Keep the strumming hand swinging.</strong> Even if the fretting hand is lost, a moving strumming hand keeps you in time.</li>
<li><strong>Look ahead.</strong> During the third strum of a bar, think of the next chord's name.</li>
<li><strong>Tender fingers?</strong> Play the song once, rest, and come back later. Two good run-throughs are worth more than ten tired ones.</li>
</ul>
<p>When the full song passes, you have done something real: you have played a piece of music from beginning to end on the guitar. Play it for someone at home, or record it on your phone. Listening back in a month will show you how far you have come.</p>`,
        },
        {
          type: 'exercise',
          title: 'Monsoon Evening — the whole song',
          instructions:
            'Part A, Part B, then Part A again, ending on one long Em that rings out. Three strums and a beat to move, all the way. Soft in Part A, a little stronger in Part B. Enjoy it.',
          chart: {
            id: 'l1-09-monsoon-evening',
            title: 'Monsoon Evening',
            bpm: 63,
            kind: 'chords',
            bars: [
              'Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Am', 'Em',
              'Am', 'Am', 'Em', 'Em', 'Am', 'Am', 'Em', 'Em',
              'Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Am', { chord: 'Em', pattern: 'D---' },
            ],
            pattern: 'DDD-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'You fumble a chord change in the middle of the song. What is the best thing to do?',
              options: ['Stop and start the song again', 'Keep the strumming hand going and rejoin at the next bar', 'Play faster to catch up'],
              answer: 1,
              explain: 'Keep the beat and hop back on at the next bar. Every musician does this, on every stage.',
            },
            {
              q: 'What does "dynamics" mean?',
              options: ['How fast the song is', 'Playing some parts softer and some parts louder', 'Which chords are used'],
              answer: 1,
              explain: 'Dynamics is the loud and soft of music. A quiet verse and a stronger chorus make even two chords sound like a real song.',
            },
          ],
        },
        {
          type: 'text',
          title: 'Level 1 complete',
          html: `
<p>Look at what you can do now that you could not do a short while ago:</p>
<ul>
<li>name and play eight notes on three strings, plus F sharp,</li>
<li>play four well-known melodies and a full sargam,</li>
<li>count beats and bars and play long and short notes in time,</li>
<li>play Em and Am, strum them steadily and change between them,</li>
<li>play a complete song.</li>
</ul>
<p>In Level 2 you will learn the five big "open" chords: E, A, D, G and C. With those in your hands, a huge number of real songs opens up. Before you go on, there is one last version of your song, with a strum on every beat and no free beat to move. Try it. If it is too quick today, lower the speed, and come back to it during the next level.</p>`,
        },
        {
          type: 'exercise',
          title: 'Monsoon Evening — four strums per bar',
          instructions:
            'The performance version: a strum on every beat, so the changes must happen in the tiny gap after beat 4. Start moving your fingers as you make the fourth strum. Use the speed control freely. This is a stretch goal and a perfect piece to return to.',
          chart: {
            id: 'l1-09-monsoon-evening-full',
            title: 'Monsoon Evening (four strums per bar)',
            bpm: 66,
            kind: 'chords',
            bars: [
              'Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Am', 'Em',
              'Am', 'Am', 'Em', 'Em', 'Am', 'Am', 'Em', 'Em',
              'Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Am', { chord: 'Em', pattern: 'D---' },
            ],
            pattern: 'DDDD',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },
  ],
};
