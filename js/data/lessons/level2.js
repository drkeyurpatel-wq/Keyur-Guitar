// data/lessons/level2.js — Level 2 "Open chords": E, A, D, G and C, the techniques that make chord
// changes quick (anchor, guide and pivot fingers, moving as a shape, one-minute changes), bass-strum,
// and three- and four-chord songs.
// Schema: docs/ARCHITECTURE.md → Content. Validated by tests/data.test.js.
// Conventions: string 6 = low E (thickest) … string 1 = high e. Notes are [string, fret, beats].

// Where the root (name note) of each open chord lives: [string, fret].
const ROOT = {
  E: [6, 0], Em: [6, 0],
  A: [5, 0], Am: [5, 0],
  D: [4, 0],
  G: [6, 3],
  C: [5, 3],
};

/**
 * Bass-strum bars in 4/4: the root note alone on beat 1, then down-strums on beats 2, 3 and 4.
 * `chords` has one chord name per bar. The last bar is a root note and one long strum, to finish.
 */
function bassStrum(chords) {
  const events = [];
  chords.forEach((chord, bar) => {
    const t = bar * 4;
    const [string, fret] = ROOT[chord];
    events.push({ t, dur: 1, type: 'note', string, fret });
    if (bar === chords.length - 1) {
      events.push({ t: t + 1, dur: 3, type: 'strum', chord, dir: 'D' });
    } else {
      for (let beat = 1; beat < 4; beat++) events.push({ t: t + beat, dur: 1, type: 'strum', chord, dir: 'D' });
    }
  });
  return events;
}

export default {
  level: 2,
  title: 'Open chords',
  description: 'Learn the five big open chords (E, A, D, G and C), change between them smoothly and play real three- and four-chord songs.',
  lessons: [
    // ------------------------------------------------------------------------------------------
    {
      id: 'l2-01',
      title: 'E major: from soft to bright',
      summary: 'Add one finger to E minor and hear a minor chord turn into a major one. Then discover that E and A minor are the same shape.',
      minutes: 14,
      goals: [
        'Hear the difference between major and minor',
        'Play the E major chord cleanly',
        'Move between E and Am by shifting one shape across the strings',
      ],
      steps: [
        {
          type: 'text',
          title: 'Welcome to the open chords',
          html: `
<p>This level gives you the five chords that guitarists call the <strong>big open chords</strong>: <strong>E, A, D, G and C</strong>. "Open" means that some strings ring without being pressed, which gives these chords their full, shimmering sound. Together with the Em and Am you already know, they unlock an enormous number of songs.</p>
<p>First, a little vocabulary. Chords come in two main colours:</p>
<ul>
<li><strong>Major</strong> chords sound bright, open and confident. They are written with just a letter: <strong>E</strong>, <strong>A</strong>, <strong>D</strong>.</li>
<li><strong>Minor</strong> chords sound softer and more wistful. They have a small m: <strong>Em</strong>, <strong>Am</strong>.</li>
</ul>
<p>The difference between E minor and E major is a single note, one fret apart. You are about to hear what a big change that small step makes.</p>`,
        },
        {
          type: 'chord',
          chord: 'E',
          tips: [
            'Start from E minor: finger 2 on string 5 at fret 2, finger 3 on string 4 at fret 2.',
            'Now add finger 1 (index) on string 3 at fret 1. That one finger turns minor into major.',
            'Strum all six strings. E major is big, bright and bold.',
            'Stand all three fingers on their tips so the two thin open strings underneath can ring.',
          ],
          commonMistakes: [
            'String 2 (B) is silent: finger 1 is leaning on it. Curl finger 1 more so only its tip touches string 3.',
            'String 3 buzzes: finger 1 is too far from the fret. With three fingers the hand is crowded, so let your wrist come forward a little.',
            'The hand collapses and the palm touches the thin strings. Keep a pocket of air between your palm and the neck.',
          ],
        },
        {
          type: 'exercise',
          title: 'E major, one string at a time',
          instructions:
            'Hold E major and pick each string from string 6 to string 1: open, 2, 2, 1, open, open. The game waits for each clean note. Pay special attention to string 3 (your new finger) and the open string 2 right below it.',
          chart: {
            id: 'l2-01-e-string-check',
            title: 'E major string check',
            bpm: 60,
            kind: 'notes',
            notes: [[6, 0, 2], [5, 2, 2], [4, 2, 2], [3, 1, 2], [2, 0, 2], [1, 0, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'Minor, major, minor, major',
          instructions:
            'Strum Em, then lower finger 1 to make E, then lift it again for Em. Fingers 2 and 3 never move. Listen closely to how the mood changes from soft to bright with one finger. The game waits for each chord.',
          chart: {
            id: 'l2-01-em-e-toggle',
            title: 'Em and E',
            bpm: 60,
            kind: 'chords',
            bars: ['Em', 'E', 'Em', 'E', 'Em', 'E', 'Em', 'E'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'A secret: E and Am are the same shape',
          html: `
<p>Hold E major and look at your fingers. Now think about A minor. They are <strong>exactly the same shape</strong>. The only difference is which strings the shape sits on:</p>
<ul>
<li><strong>E:</strong> fingers 2 and 3 on strings 5 and 4, finger 1 on string 3.</li>
<li><strong>Am:</strong> fingers 2 and 3 on strings 4 and 3, finger 1 on string 2.</li>
</ul>
<p>So to go from E to Am, you lift the whole shape a few millimetres, move it <strong>one string towards the floor</strong>, and set it down again. Nothing inside the shape changes.</p>
<p>This is your first chord-change tool: <strong>move as a shape</strong>. Freeze your fingers in position as they lift, like a rubber stamp, and stamp them down one string over. Remember that the strum changes too: six strings for E, five strings (from string 5) for Am.</p>`,
        },
        {
          type: 'exercise',
          title: 'Stamp the shape: E and Am',
          instructions:
            'One strum per bar with the beat. During beats 2, 3 and 4, lift the shape, shift it one string and land all three fingers together. E uses all six strings. Am starts from string 5.',
          chart: {
            id: 'l2-01-e-am-whole',
            title: 'E and Am, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['E', 'Am', 'E', 'Am', 'E', 'Am', 'E', 'E'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        { type: 'drill', drill: 'chord-change', chords: ['E', 'Am'], seconds: 60, target: 14 },
        {
          type: 'quiz',
          questions: [
            {
              q: 'What is the difference between the fingering of Em and E?',
              options: ['E adds finger 1 on string 3 at fret 1', 'E uses completely different fingers', 'E leaves out string 6'],
              answer: 0,
              explain: 'Fingers 2 and 3 stay where they are for both chords. Adding finger 1 on string 3, fret 1, turns E minor into E major.',
            },
            {
              q: 'How would you describe the sound of a major chord compared with a minor chord?',
              options: ['Major is brighter, minor is softer and more wistful', 'Major is louder, minor is quieter', 'There is no difference in sound'],
              answer: 0,
              explain: 'Major chords sound bright and open. Minor chords sound softer and a little sad. It has nothing to do with volume.',
            },
            {
              q: 'How do you get from E to Am?',
              options: [
                'Take all fingers off and build Am one finger at a time',
                'Move the same three-finger shape one string towards the floor',
                'Slide the whole hand up two frets',
              ],
              answer: 1,
              explain: 'E and Am are the same shape on neighbouring sets of strings. Lift, shift one string, land.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Spanish Steps',
          instructions:
            'A short original piece with a hint of Spanish guitar: E, E, Am, Am, then E, E, Am, E. Three strums per bar and a free beat for moving. Play the E bars boldly and the Am bars more gently.',
          chart: {
            id: 'l2-01-spanish-steps',
            title: 'Spanish Steps',
            bpm: 63,
            kind: 'chords',
            bars: ['E', 'E', 'Am', 'Am', 'E', 'E', 'Am', { chord: 'E', pattern: 'D---' }],
            pattern: 'DDD-',
            repeat: 2,
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l2-02',
      title: 'A major: three fingers in a row',
      summary: 'Fit three fingers into one fret for the A chord, then practise the change between A and E.',
      minutes: 14,
      goals: [
        'Play A major with the high e string ringing',
        'Change between A and E',
        'Play a short two-chord groove with A and E',
      ],
      steps: [
        {
          type: 'text',
          title: 'A crowded little chord',
          html: `
<p><strong>A major</strong> is a cheerful, ringing chord and one of the most used chords in pop and rock. Its three fingers all sit in the <strong>same fret</strong>, fret 2, on three neighbouring strings. It is a bit like three people sharing a small bench, so the fingers have to line up neatly.</p>
<p>Like A minor, it leaves out the thick string 6. The strum starts from the open string 5, which is the root note A.</p>`,
        },
        {
          type: 'chord',
          chord: 'A',
          tips: [
            'Finger 1 on string 4, finger 2 on string 3 and finger 3 on string 2, all at fret 2.',
            'The fingers cannot all be right next to the fret. Let finger 3 sit closest to it and finger 1 a little further back, in a slight diagonal line.',
            'Turn your hand slightly, as if looking at your palm, so that the three fingertips line up along the fret.',
            'Strum five strings, from the open string 5. The open string 1 at the bottom must ring: it gives A its sparkle.',
          ],
          commonMistakes: [
            'String 1 is silent: finger 3 is lying against it. Arch finger 3 and press with the very tip.',
            'String 4 buzzes because finger 1 has been pushed far back from the fret. Squeeze the three fingers closer together and press finger 1 a little more firmly.',
            'Strumming the thick string 6. Aim for string 5, or let your thumb tip rest lightly against string 6 to keep it quiet.',
          ],
        },
        {
          type: 'text',
          title: 'If your fingers will not fit',
          html: `
<p>Hands are different, and A is the chord where that shows first. The chord box shows the classic fingering, <strong>1-2-3</strong>. If your fingers are broad and it feels impossible, try one of these. All of them are correct and all are used by professional players:</p>
<ul>
<li><strong>2-1-3:</strong> finger 2 on string 4, finger 1 on string 3 (tucked slightly behind the others) and finger 3 on string 2.</li>
<li><strong>2-3-4:</strong> middle, ring and little finger on strings 4, 3 and 2. This leaves the index finger free.</li>
</ul>
<p>Pick the version that gives you the cleanest sound and stay with it for now. Switching about every day slows your hands down. The instructions in this course describe the 1-2-3 fingering shown in the chord box.</p>`,
        },
        {
          type: 'exercise',
          title: 'A major, one string at a time',
          instructions:
            'Hold A and pick strings 5, 4, 3, 2, 1 and then 5 again: open, 2, 2, 2, open, open. The game waits for each clean note. The open string 1 is the one to listen for.',
          chart: {
            id: 'l2-02-a-string-check',
            title: 'A major string check',
            bpm: 60,
            kind: 'notes',
            notes: [[5, 0, 2], [4, 2, 2], [3, 2, 2], [2, 2, 2], [1, 0, 2], [5, 0, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'A major: on, off, on',
          instructions:
            'One strum of A per bar, with the game waiting for you. After every strum, take your fingers right off, relax the hand, and build the chord again. Try to land all three fingers at the same moment.',
          chart: {
            id: 'l2-02-a-whole',
            title: 'A, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['A', 'A', 'A', 'A'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'Changing between A and E',
          html: `
<p>A and E belong together. You will find them side by side in countless songs. No finger stays in place for this change, so we use the "shape" idea again, in two parts:</p>
<ul>
<li><strong>Fingers 2 and 3 travel as a pair.</strong> In A they sit on strings 3 and 2. In E they sit on strings 5 and 4. They stay side by side in fret 2 and move two strings towards the ceiling together.</li>
<li><strong>Finger 1 steps over them.</strong> In A it is on string 4, fret 2. In E it is on string 3, fret 1.</li>
</ul>
<p>Practise it silently a few times, watching your fingers. Then close your eyes and do it by feel. Do not forget the strumming hand: five strings for A, all six for E.</p>`,
        },
        {
          type: 'exercise',
          title: 'A and E with the beat',
          instructions:
            'One strum per bar. Use the three quiet beats to make the change, and try to have the new chord ready a little before beat 1 so that you are waiting for the beat rather than chasing it.',
          chart: {
            id: 'l2-02-a-e-whole',
            title: 'A and E, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['A', 'E', 'A', 'E', 'A', 'E', 'A', 'A'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        { type: 'drill', drill: 'chord-change', chords: ['A', 'E'], seconds: 60, target: 12 },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Where do the three fingers of the A chord go?',
              options: ['All in fret 2, on strings 4, 3 and 2', 'In frets 1, 2 and 3 on string 5', 'All in fret 1'],
              answer: 0,
              explain: 'A major is three fingers in a row in fret 2, on strings 4, 3 and 2, with strings 5 and 1 ringing open.',
            },
            {
              q: 'Which strings do you strum for A major?',
              options: ['All six', 'Five strings, starting from string 5', 'Only the three thin strings'],
              answer: 1,
              explain: 'The low E string is left out. The open string 5 is the root note A and the lowest note of the chord.',
            },
            {
              q: 'The classic A fingering feels too cramped for your hand. What should you do?',
              options: ['Give up on the A chord', 'Try one of the other correct fingerings and stick with the one that sounds cleanest', 'Press much harder'],
              answer: 1,
              explain: 'There are several correct ways to finger A. Choose the one that fits your hand and keep using it so it becomes automatic.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Open Road',
          instructions:
            'An original two-chord groove with a classic rock-and-roll feel: A, A, E, E, then A, A, E, A. Three strums per bar and a beat to move. Lean on beat 1 of each bar.',
          chart: {
            id: 'l2-02-open-road',
            title: 'Open Road',
            bpm: 66,
            kind: 'chords',
            bars: ['A', 'A', 'E', 'E', 'A', 'A', 'E', { chord: 'A', pattern: 'D---' }],
            pattern: 'DDD-',
            repeat: 2,
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l2-03',
      title: 'D major and the guide finger',
      summary: 'Learn the bright little triangle of D major, and a new trick: a finger that slides along its string to guide the whole hand.',
      minutes: 15,
      goals: [
        'Play D major, strumming only four strings',
        'Use finger 3 as a guide finger between A and D',
        'Play A, D and E in one loop',
      ],
      steps: [
        {
          type: 'text',
          title: 'A small, bright chord',
          html: `
<p><strong>D major</strong> is a compact triangle of three fingers on the three thin strings. It has a sweet, sunny sound, and it completes a very famous team: <strong>A, D and E</strong> are used together in thousands of songs.</p>
<p>D is strummed on only <strong>four strings</strong>. Strings 6 and 5 are left out, and the open string 4 is the root note D. Aiming your strum this precisely takes a little practice, so be patient with yourself.</p>`,
        },
        {
          type: 'chord',
          chord: 'D',
          tips: [
            'Finger 1 on string 3 at fret 2. Finger 2 on string 1 at fret 2. These two sit in the same fret with a string between them.',
            'Finger 3 on string 2 at fret 3, forming the point of the triangle.',
            'Strum only the four thin strings, starting from the open string 4.',
            'Keep the fingers standing tall. On these thin strings even a light touch from a neighbouring finger will mute a note.',
          ],
          commonMistakes: [
            'String 1 sounds dead: finger 3 is leaning on it. Arch finger 3 so that it comes straight down onto string 2.',
            'String 2 buzzes: finger 3 is too far back. Stretch it up close to the third fret.',
            'Strumming all six strings. The low E does not belong in this chord and makes it sound muddy. Place the pick on string 4 before you strum, until your hand knows the distance.',
          ],
        },
        {
          type: 'exercise',
          title: 'D major, one string at a time',
          instructions:
            'Hold D and pick strings 4, 3, 2 and 1: open, 2, 3, 2. Then finish on a long open string 4. The game waits for each clean note.',
          chart: {
            id: 'l2-03-d-string-check',
            title: 'D major string check',
            bpm: 60,
            kind: 'notes',
            notes: [[4, 0, 2], [3, 2, 2], [2, 3, 2], [1, 2, 2], [4, 0, 4]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'D major: four strings only',
          instructions:
            'One strum of D per bar, with the game waiting. Before each strum, rest the pick on string 4, then sweep down through the four thin strings. Take the chord off and rebuild it between strums.',
          chart: {
            id: 'l2-03-d-whole',
            title: 'D, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['D', 'D', 'D', 'D'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'The guide finger: A to D',
          html: `
<p>Here is your second chord-change tool, and it feels a little like magic. Compare A and D:</p>
<ul>
<li>In <strong>A</strong>, finger 3 is on <strong>string 2 at fret 2</strong>.</li>
<li>In <strong>D</strong>, finger 3 is on <strong>string 2 at fret 3</strong>.</li>
</ul>
<p>Same finger, same string, one fret apart. So finger 3 never needs to leave the string. Relax its pressure and <strong>slide it</strong> one fret up for D, or one fret back for A. It is called a <strong>guide finger</strong>, because it guides the whole hand to the new chord. The other two fingers simply arrange themselves around it:</p>
<ul>
<li>Finger 1 moves from string 4 to string 3, staying in fret 2.</li>
<li>Finger 2 moves from string 3 to string 1, staying in fret 2.</li>
</ul>
<p>Try it slowly: hold A, loosen your grip, slide finger 3 up one fret while the other two fingers hop across, and press. Your hand always knows where it is, because one finger never let go.</p>`,
        },
        {
          type: 'exercise',
          title: 'Slide the guide: A and D',
          instructions:
            'One strum per bar, with the game waiting for each chord. Keep finger 3 touching string 2 the whole time and let it slide between fret 2 (A) and fret 3 (D). Strum five strings for A and four for D.',
          chart: {
            id: 'l2-03-a-d-wait',
            title: 'A and D, no clock',
            bpm: 60,
            kind: 'chords',
            bars: ['A', 'D', 'A', 'D', 'A', 'D', 'A', 'D'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        { type: 'drill', drill: 'chord-change', chords: ['A', 'D'], seconds: 60, target: 14 },
        {
          type: 'text',
          title: 'Another guide: E to D',
          html: `
<p>The same trick works between E and D, with a different finger:</p>
<ul>
<li>In <strong>E</strong>, finger 1 is on <strong>string 3 at fret 1</strong>.</li>
<li>In <strong>D</strong>, finger 1 is on <strong>string 3 at fret 2</strong>.</li>
</ul>
<p>So between E and D, finger 1 stays on string 3 and slides one fret. Fingers 2 and 3 jump from the thick strings to the thin ones.</p>
<p>From now on, whenever you learn a new change, ask one question first: <strong>is there a finger that can stay on its string?</strong> Surprisingly often, there is.</p>`,
        },
        {
          type: 'exercise',
          title: 'A, D, E and home again',
          instructions:
            'The three chords in a loop, one strum per bar: A, D, E, A. Guide finger 3 from A to D, guide finger 1 from D to E, then the shape move from E back to A. Count aloud and use all three quiet beats to travel.',
          chart: {
            id: 'l2-03-a-d-e-whole',
            title: 'A, D, E, A — one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['A', 'D', 'E', 'A', 'A', 'D', 'E', 'A'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'How many strings do you strum for D major?',
              options: ['Six', 'Five', 'Four'],
              answer: 2,
              explain: 'D is strummed from the open string 4 downwards: four strings. Strings 6 and 5 are left out.',
            },
            {
              q: 'What is a guide finger?',
              options: [
                'A finger that stays on the same string and slides to its new fret, leading the hand to the next chord',
                'The finger that presses hardest',
                'A finger that points at the chord box',
              ],
              answer: 0,
              explain: 'A guide finger keeps contact with its string during the change, so your hand never loses its place.',
            },
            {
              q: 'Which finger is the guide between A and D?',
              options: ['Finger 1 on string 4', 'Finger 3 on string 2', 'There is none'],
              answer: 1,
              explain: 'Finger 3 is on string 2 in both chords: fret 2 for A and fret 3 for D. It slides one fret.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Three-Chord Loop',
          instructions:
            'Now with more strumming: A, D, E, A, each for one bar, three strums and a beat to move. This loop is the backbone of a great many rock-and-roll, folk and film songs. Go round it until it feels easy.',
          chart: {
            id: 'l2-03-three-chord-loop',
            title: 'Three-Chord Loop',
            bpm: 63,
            kind: 'chords',
            bars: ['A', 'D', 'E', 'A', 'A', 'D', 'E', { chord: 'A', pattern: 'D---' }],
            pattern: 'DDD-',
            repeat: 2,
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l2-04',
      title: 'Three chords, real songs',
      summary: 'Use A, D and E to play two traditional songs people have sung for generations, and learn how to work on any new song.',
      minutes: 18,
      goals: [
        'Understand why three chords are enough for so many songs',
        'Learn a new song in sensible stages',
        'Play "Skip to My Lou" and "Oh! Susanna" from start to finish',
      ],
      steps: [
        {
          type: 'text',
          title: 'The three-chord trick',
          html: `
<p>An astonishing number of songs need only three chords: folk songs, rock-and-roll, devotional songs, nursery rhymes and plenty of film hits. The three chords are always a little family that belongs together. <strong>A, D and E</strong> are one such family. Musicians say these songs are "in the key of A", because A is the chord that feels like home.</p>
<p>Listen for these roles as you play:</p>
<ul>
<li><strong>A</strong> is <strong>home</strong>. Songs usually start and finish here.</li>
<li><strong>D</strong> is a step <strong>away</strong>. It feels like going for a walk.</li>
<li><strong>E</strong> creates <strong>tension</strong>. It wants to pull you back home to A.</li>
</ul>
<p>Later in the course you will learn the names and theory behind this. For now, just feel it.</p>`,
        },
        {
          type: 'text',
          title: 'How to learn any song',
          html: `
<ul>
<li><strong>1. Listen first.</strong> Use Listen mode and follow the chord names with your eyes. Where does the chord change?</li>
<li><strong>2. Read the map.</strong> How many different chords are there? How long does each last? Is there a part that repeats?</li>
<li><strong>3. Find the hardest change</strong> and practise only that, silently and then with one strum, for a minute.</li>
<li><strong>4. Play it slowly</strong> from start to finish without stopping. Lower the speed as far as you need.</li>
<li><strong>5. Bring the speed up</strong> a little at a time, over several days.</li>
</ul>
<p>Most people skip step 3 and play the whole song again and again, stumbling in the same place each time. One minute on the difficult change saves you twenty minutes of frustration.</p>`,
        },
        {
          type: 'text',
          title: 'Song 1: Skip to My Lou',
          html: `
<p>A traditional American dance song with only <strong>two chords, D and A</strong>. Each line of the song lasts two bars:</p>
<ul>
<li><strong>D | D</strong> — "Lou, Lou, skip to my Lou"</li>
<li><strong>A | A</strong> — "Lou, Lou, skip to my Lou"</li>
<li><strong>D | D</strong> — "Lou, Lou, skip to my Lou"</li>
<li><strong>A | D</strong> — "Skip to my Lou, my darling"</li>
</ul>
<p>The change is the one you practised with the guide finger: finger 3 stays on string 2 and slides between fret 3 (D) and fret 2 (A). Sing or hum along if you can. Singing while playing is a skill of its own, and simple songs like this are where it starts.</p>`,
        },
        {
          type: 'exercise',
          title: 'Skip to My Lou',
          instructions:
            'Twice through the song. Three strums per bar with a beat to move, and one long strum on the very last D. Remember: four strings for D, five for A, and let finger 3 guide you.',
          chart: {
            id: 'l2-04-skip-to-my-lou',
            title: 'Skip to My Lou',
            bpm: 72,
            kind: 'chords',
            bars: [
              'D', 'D', 'A', 'A', 'D', 'D', 'A', 'D',
              'D', 'D', 'A', 'A', 'D', 'D', 'A', { chord: 'D', pattern: 'D---' },
            ],
            pattern: 'DDD-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'text',
          title: 'Song 2: Oh! Susanna',
          html: `
<p>Written by Stephen Foster in 1848 and sung around the world ever since. It uses all three chords. The song has a verse and a chorus, each eight bars long:</p>
<p><strong>Verse</strong></p>
<ul>
<li><strong>A | A | A | E</strong> — "I come from Alabama with my banjo on my knee,"</li>
<li><strong>A | A | A E | A</strong> — "I'm going to Louisiana, my true love for to see."</li>
</ul>
<p><strong>Chorus</strong></p>
<ul>
<li><strong>D | D | A | E</strong> — "Oh! Susanna, oh don't you cry for me,"</li>
<li><strong>A | A | A E | A</strong> — "I come from Alabama with my banjo on my knee."</li>
</ul>
<p>Look at the bar marked <strong>A E</strong>. Two chords share that bar: A for beats 1 and 2, E for beats 3 and 4. This is called a <strong>split bar</strong>, and it is the hardest moment in the song. We will practise it on its own first, which is step 3 of our method.</p>`,
        },
        {
          type: 'exercise',
          title: 'The split bar',
          instructions:
            'Just the tricky corner, round and round: one bar of A, then a bar shared between A and E, then a bar of A to land on. In the split bar you strum A on beat 1 and E on beat 3. Move the pair of fingers 2 and 3 together and let finger 1 step over.',
          chart: {
            id: 'l2-04-split-bar',
            title: 'The split bar',
            bpm: 66,
            kind: 'chords',
            bars: [
              'A', { chords: ['A', 'E'], pattern: 'D-D-' }, 'A', { chord: 'A', pattern: 'D---' },
              'A', { chords: ['A', 'E'], pattern: 'D-D-' }, 'A', { chord: 'A', pattern: 'D---' },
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
              q: 'In a song that uses A, D and E, which chord feels like "home"?',
              options: ['A', 'D', 'E'],
              answer: 0,
              explain: 'These songs are in the key of A. A is where the song starts and where it comes to rest.',
            },
            {
              q: 'One spot in a new song keeps tripping you up. What is the smartest thing to do?',
              options: ['Play the whole song from the top again and again', 'Practise just that one change on its own for a minute', 'Skip that bar every time'],
              answer: 1,
              explain: 'Take the difficult change out, repeat it slowly, then put it back into the song. It saves a great deal of time.',
            },
            {
              q: 'What is a split bar?',
              options: ['A bar with no strumming', 'A bar shared by two chords', 'A bar played twice as fast'],
              answer: 1,
              explain: 'In a split bar two chords share the four beats, usually two beats each.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Oh! Susanna',
          instructions:
            'The verse and then the chorus. Three strums per bar with a beat to move, except in the split bars where you strum A on beat 1 and E on beat 3. Finish with one long A. Sing along if you know it. If a change goes wrong, keep strumming and catch the next bar.',
          chart: {
            id: 'l2-04-oh-susanna',
            title: 'Oh! Susanna',
            bpm: 76,
            kind: 'chords',
            bars: [
              'A', 'A', 'A', 'E',
              'A', 'A', { chords: ['A', 'E'], pattern: 'D-D-' }, 'A',
              'D', 'D', 'A', 'E',
              'A', 'A', { chords: ['A', 'E'], pattern: 'D-D-' }, { chord: 'A', pattern: 'D---' },
            ],
            pattern: 'DDD-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l2-05',
      title: 'G major: the big stretch',
      summary: 'G is the widest chord so far and one of the most beautiful. Build it in two stages, then connect it to D and Em.',
      minutes: 16,
      goals: [
        'Play a one-finger G, then the full six-string G',
        'Use finger 3 as a pivot between G and D',
        'Keep an anchor finger down between G and Em',
      ],
      steps: [
        {
          type: 'text',
          title: 'The chord that sounds like sunshine',
          html: `
<p><strong>G major</strong> uses all six strings and stretches right across the fretboard, with fingers on the two thickest strings and on the thinnest. It rings for a long time and sounds wonderfully full. It is also the chord that makes beginners say "my hand does not do that". It will. Give it a few days.</p>
<p>We start with a one-finger version, so your ears know the sound and you have something that works straight away.</p>`,
        },
        {
          type: 'chord',
          chord: 'G_easy',
          tips: [
            'Finger 3 (ring) presses string 1 at fret 3. That is all.',
            'Strum the four thin strings, starting from the open string 4.',
            'You already know this note: it is the high G from your melodies.',
            'This small G is a real chord. Use it in any song whenever the full G feels too hard.',
          ],
          commonMistakes: [
            'Strumming the two thick strings as well. Start the strum from string 4.',
            'The underside of finger 3 touches string 2 and mutes it. Come down onto string 1 from above, with a curved finger.',
          ],
        },
        {
          type: 'chord',
          chord: 'G',
          tips: [
            'Finger 2 (middle) on string 6 at fret 3. Finger 1 (index) on string 5 at fret 2. Finger 3 (ring) on string 1 at fret 3.',
            'Build it from the thick strings: place fingers 2 and 1 first, then reach finger 3 across to the thin string.',
            'Let your wrist drop and come forward, and let the thumb sit a little lower on the back of the neck. That opens the hand for the stretch.',
            'Strum all six strings and let it ring.',
            'You may see other fingerings for G elsewhere, using the little finger. They are all fine. This version is the friendliest for a first G.',
          ],
          commonMistakes: [
            'String 5 is muted by finger 2 lying across it. Arch finger 2 so that only its tip touches string 6.',
            'The open string 4 is muted by finger 1. Stand finger 1 up on its tip.',
            'String 1 does not ring because finger 3 is flat or too far from the fret. Bring the elbow in a little towards your body to help it reach.',
            'The palm presses against the bottom of the neck and mutes string 1. Keep a gap of air under the neck.',
          ],
        },
        {
          type: 'exercise',
          title: 'G major, one string at a time',
          instructions:
            'Hold the full G and pick each string from 6 to 1: fret 3, fret 2, open, open, open, fret 3. The game waits for each clean note. This chord has the most places for a finger to mute a neighbour, so fix one string at a time.',
          chart: {
            id: 'l2-05-g-string-check',
            title: 'G major string check',
            bpm: 60,
            kind: 'notes',
            notes: [[6, 3, 2], [5, 2, 2], [4, 0, 2], [3, 0, 2], [2, 0, 2], [1, 3, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'G major: on, off, on',
          instructions:
            'One strum of the full G per bar, with the game waiting. Take your hand off between strums and rebuild the chord from the thick strings. Each rebuild will be a little quicker than the last.',
          chart: {
            id: 'l2-05-g-whole',
            title: 'G, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['G', 'G', 'G', 'G'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'The pivot finger: G to D',
          html: `
<p>G and D are close friends in many songs, and there is a helpful link between them. Look at finger 3:</p>
<ul>
<li>In <strong>G</strong>, finger 3 is on <strong>string 1 at fret 3</strong>.</li>
<li>In <strong>D</strong>, finger 3 is on <strong>string 2 at fret 3</strong>.</li>
</ul>
<p>It stays in the same fret and hops to the neighbouring string. Think of finger 3 as a <strong>pivot</strong>: let it lead, and the rest of the hand turns around it. For D, fingers 1 and 2 curl in to make the little triangle. For G, they stretch out to the two thick strings.</p>
<p>Do not forget the strumming hand. G is six strings, D is four.</p>`,
        },
        {
          type: 'exercise',
          title: 'G and D, no clock',
          instructions:
            'One strum on each chord with the game waiting for you. Lead with finger 3 each time: string 1 for G, string 2 for D, always in fret 3.',
          chart: {
            id: 'l2-05-g-d-wait',
            title: 'G and D, no clock',
            bpm: 60,
            kind: 'chords',
            bars: ['G', 'D', 'G', 'D', 'G', 'D', 'G', 'D'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        { type: 'drill', drill: 'chord-change', chords: ['G', 'D'], seconds: 60, target: 12 },
        {
          type: 'text',
          title: 'The anchor finger: G to Em',
          html: `
<p>Now your third chord-change tool, the best one of all: a finger that <strong>does not move at all</strong>. It is called an <strong>anchor finger</strong>.</p>
<p>In G, finger 1 is on string 5 at fret 2. E minor has a note in exactly that place. Back in Level 1 you learned Em with fingers 2 and 3, and we mentioned that Em can also be played with <strong>fingers 1 and 2</strong>. Here is where that version shines:</p>
<ul>
<li>Hold G.</li>
<li><strong>Keep finger 1 pressed down</strong> on string 5.</li>
<li>Move finger 2 from string 6 down to string 4 at fret 2, right next to finger 1.</li>
<li>Lift finger 3 off.</li>
</ul>
<p>That is E minor, and one finger never left the fretboard. Going back, finger 1 stays again while fingers 2 and 3 stretch out to the outer strings. Use this Em fingering whenever the chord before or after it is G. Good players choose whichever fingering makes the next change easiest.</p>`,
        },
        {
          type: 'exercise',
          title: 'G and Em with an anchor',
          instructions:
            'One strum per bar with the beat. Keep finger 1 pressed on string 5 the whole time. Both chords use all six strings, so the strumming hand has an easy job.',
          chart: {
            id: 'l2-05-g-em-whole',
            title: 'G and Em, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['G', 'Em', 'G', 'Em', 'G', 'Em', 'G', 'G'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'In what order is it best to place the fingers of the full G chord?',
              options: ['Thin string first', 'The two thick-string fingers first, then finger 3 on string 1', 'It makes no difference'],
              answer: 1,
              explain: 'Your strum reaches the thick strings first, so those fingers should land first. Finger 3 can arrive a split second later.',
            },
            {
              q: 'What is an anchor finger?',
              options: ['A finger that stays pressed in the same place in both chords', 'A finger that slides along a string', 'The thumb behind the neck'],
              answer: 0,
              explain: 'An anchor finger does not move during the change, which keeps your hand steady and makes the change much quicker.',
            },
            {
              q: 'Between G and D, what does finger 3 do?',
              options: ['It lifts far away from the fretboard', 'It stays in fret 3 and hops between string 1 and string 2', 'It slides up to fret 5'],
              answer: 1,
              explain: 'Finger 3 is in fret 3 for both chords: on string 1 for G and on string 2 for D. Let it lead the change.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Hillside',
          instructions:
            'An original piece for your three chords: G, G, Em, Em, then G, G, D, D. The second time round the ending is quicker: G, D, G and a long G. Three strums and a beat to move. Anchor finger from G to Em, pivot finger from G to D.',
          chart: {
            id: 'l2-05-hillside',
            title: 'Hillside',
            bpm: 63,
            kind: 'chords',
            bars: [
              'G', 'G', 'Em', 'Em', 'G', 'G', 'D', 'D',
              'G', 'G', 'Em', 'Em', 'G', 'D', 'G', { chord: 'G', pattern: 'D---' },
            ],
            pattern: 'DDD-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l2-06',
      title: 'C major: the last of the big five',
      summary: 'Learn C major, use two anchor fingers between C and A minor, and face the famous change between C and G.',
      minutes: 16,
      goals: [
        'Play a one-finger C, then the full C major',
        'Change between C and Am by moving only one finger',
        'Change between C and G with a clear method',
      ],
      steps: [
        {
          type: 'text',
          title: 'A staircase of fingers',
          html: `
<p><strong>C major</strong> is the fifth and last of the big open chords. Its three fingers form a diagonal line, like a little staircase, across three frets. It has a warm, settled, friendly sound. Many people's favourite chord is C.</p>
<p>Like A and Am, C leaves out the thick string 6. Its root note is on string 5 at fret 3, held by finger 3.</p>`,
        },
        {
          type: 'chord',
          chord: 'C_easy',
          tips: [
            'Finger 1 (index) presses string 2 at fret 1. That is the whole chord.',
            'Strum only the three thin strings.',
            'Listen to the sound. This is the top of the full C chord, and it works by itself in any song while your hand learns the stretch.',
          ],
          commonMistakes: [
            'Finger 1 leans on string 1 and mutes it. Stand it up on its tip.',
            'Strumming more than three strings. Start the strum from string 3.',
          ],
        },
        {
          type: 'chord',
          chord: 'C',
          tips: [
            'Finger 1 on string 2 at fret 1. Finger 2 on string 4 at fret 2. Finger 3 on string 5 at fret 3.',
            'The fingers make a diagonal staircase: fret 1, fret 2, fret 3.',
            'Two open strings ring inside the chord: string 3 and string 1. Every finger has to arch so that the open string beneath it stays free.',
            'Strum five strings, from string 5. If the very tip of finger 3 lightly touches string 6, that string stays silent even when the pick catches it.',
            'Let the wrist come forward under the neck. That gives finger 3 room to reach the third fret.',
          ],
          commonMistakes: [
            'The open string 3 is dead: finger 2 is lying on it. Arch finger 2 more.',
            'The open string 1 is dead: the underside of finger 1 is touching it. Curl finger 1 and keep the palm away from the neck.',
            'String 5 buzzes: finger 3 has not reached far enough. Stretch it closer to the third fret and drop the wrist a little.',
            'Strumming string 6. Aim for string 5, or mute string 6 with the tip of finger 3.',
          ],
        },
        {
          type: 'exercise',
          title: 'C major, one string at a time',
          instructions:
            'Hold C and pick strings 5, 4, 3, 2, 1 and then 5 again: fret 3, fret 2, open, fret 1, open, fret 3. The game waits for each clean note. The two open strings are where most of the repair work is needed.',
          chart: {
            id: 'l2-06-c-string-check',
            title: 'C major string check',
            bpm: 60,
            kind: 'notes',
            notes: [[5, 3, 2], [4, 2, 2], [3, 0, 2], [2, 1, 2], [1, 0, 2], [5, 3, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'Two anchors: C and A minor',
          html: `
<p>C and A minor are the closest relatives among all your chords. Compare them:</p>
<ul>
<li><strong>Finger 1</strong> is on string 2, fret 1, in <strong>both</strong> chords.</li>
<li><strong>Finger 2</strong> is on string 4, fret 2, in <strong>both</strong> chords.</li>
<li>Only <strong>finger 3</strong> moves: string 5 at fret 3 for C, string 3 at fret 2 for Am.</li>
</ul>
<p>Two anchor fingers and one traveller. This makes C to Am one of the easiest changes on the guitar, and songwriters love it for its gentle, bittersweet sound. Keep fingers 1 and 2 pressed and let only finger 3 step between its two homes.</p>`,
        },
        {
          type: 'exercise',
          title: 'C and Am: one finger moves',
          instructions:
            'One strum per bar with the beat. Fingers 1 and 2 stay pressed for the whole exercise. Only finger 3 moves. Both chords are strummed from string 5.',
          chart: {
            id: 'l2-06-c-am-whole',
            title: 'C and Am, one strum per bar',
            bpm: 60,
            kind: 'chords',
            bars: ['C', 'Am', 'C', 'Am', 'C', 'Am', 'C', 'C'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        { type: 'drill', drill: 'chord-change', chords: ['C', 'Am'], seconds: 60, target: 16 },
        {
          type: 'text',
          title: 'The famous one: C and G',
          html: `
<p>C to G is the change that every beginner remembers struggling with. No finger stays put and nothing slides. All three fingers move to new strings. It is still very learnable. It simply needs a method:</p>
<ul>
<li><strong>Lead with the bass.</strong> Your strum always reaches the thick strings first. So for G, land fingers 2 and 1 on strings 6 and 5 first, and let finger 3 arrive on string 1 a split second later. For C, land finger 3 on string 5 first.</li>
<li><strong>Make the shape in the air.</strong> As your fingers lift off one chord, start forming the next shape before they touch the strings. Practise very slowly, watching your hand: lift, form the shape in the air, land.</li>
<li><strong>Stay close.</strong> Lift the fingers only just clear of the strings.</li>
<li><strong>Use the easy versions when you need them.</strong> The one-finger G and C from this level are always allowed. A small chord on the beat is better than a big chord that arrives late.</li>
</ul>
<p>Expect this change to take a couple of weeks of short daily drills before it feels natural. That is the normal timescale for everybody.</p>`,
        },
        {
          type: 'exercise',
          title: 'C and G, no clock',
          instructions:
            'One strum on each chord, with the game waiting. Say the steps to yourself: "lift, shape, land". For G, the two thick-string fingers land first. For C, finger 3 on string 5 lands first.',
          chart: {
            id: 'l2-06-c-g-wait',
            title: 'C and G, no clock',
            bpm: 60,
            kind: 'chords',
            bars: ['C', 'G', 'C', 'G', 'C', 'G', 'C', 'G'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        { type: 'drill', drill: 'chord-change', chords: ['C', 'G'], seconds: 60, target: 10 },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Between C and Am, how many fingers have to move?',
              options: ['All three', 'Two', 'Only one: finger 3'],
              answer: 2,
              explain: 'Fingers 1 and 2 are anchors, in the same places in both chords. Only finger 3 travels.',
            },
            {
              q: 'Your C chord has a dead open string 3. Which finger is the likely culprit?',
              options: ['Finger 2, on string 4, lying too flat', 'Finger 3, on string 5', 'The thumb'],
              answer: 0,
              explain: 'The finger on the string just above is usually the one touching. Arch finger 2 so the open string 3 can ring.',
            },
            {
              q: 'When changing to G, which fingers should land first?',
              options: ['The finger on the thin string 1', 'The two fingers on the thick strings 6 and 5', 'All fingers must land at exactly the same instant or it does not count'],
              answer: 1,
              explain: 'The strum hits the thick strings first, so those fingers lead. Finger 3 has a moment longer to get to string 1.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Homeward',
          instructions:
            'An original piece using both of today\'s changes: C, Am, C, G, then C, Am, G and a long C. The whole thing is played twice. One strum on beat 1 and one on beat 3, so you have beat 4 to move. C to Am is the easy change. G back to C is the big one. Keep the beat going whatever happens.',
          chart: {
            id: 'l2-06-homeward',
            title: 'Homeward',
            bpm: 60,
            kind: 'chords',
            bars: ['C', 'Am', 'C', 'G', 'C', 'Am', 'G', { chord: 'C', pattern: 'D---' }],
            pattern: 'D-D-',
            repeat: 2,
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l2-07',
      title: 'The chord-change workshop',
      summary: 'Gather all your chord-change tools in one place, build a daily one-minute-changes routine, and learn to change without breaking the beat.',
      minutes: 18,
      goals: [
        'Choose the right tool for any chord change',
        'Run a daily one-minute changes routine',
        'Change chords on the beat by starting the move early',
      ],
      steps: [
        {
          type: 'text',
          title: 'Seven chords, five tools',
          html: `
<p>You now know seven chords: <strong>Em, Am, E, A, D, G and C</strong>. That is enough for thousands of songs. What decides how good those songs sound is how smoothly you move between the chords. So this lesson is a workshop on changing.</p>
<p>You have met five tools. Before any change, ask which of them you can use:</p>
<ul>
<li><strong>Anchor finger</strong> — a finger that stays pressed in the same place. <em>C and Am</em> (fingers 1 and 2), <em>G and Em</em> (finger 1, with the 1-and-2 fingering of Em).</li>
<li><strong>Guide finger</strong> — a finger that stays on its string and slides. <em>A and D</em> (finger 3 on string 2), <em>E and D</em> (finger 1 on string 3).</li>
<li><strong>Pivot finger</strong> — a finger that stays in its fret and hops to the next string. <em>G and D</em> (finger 3 in fret 3).</li>
<li><strong>Move as a shape</strong> — the fingers keep their pattern and shift together. <em>Em and Am</em>, <em>E and Am</em>, <em>A and E</em> (fingers 2 and 3 as a pair).</li>
<li><strong>Shape in the air, bass first</strong> — for changes with nothing in common. <em>C and G</em>, <em>C and D</em>, <em>G and A</em>.</li>
</ul>`,
        },
        {
          type: 'figure',
          figure: 'fretting-hand',
          caption: 'In every change the same habits help: fingers curved, lifted only just clear of the strings, thumb resting lightly, and the next shape forming before the fingers land.',
        },
        {
          type: 'text',
          title: 'Your daily one-minute changes routine',
          html: `
<p>Five minutes a day on this will do more for your playing than anything else at this stage.</p>
<ul>
<li>Pick <strong>three pairs</strong> of chords. Choose the ones in the song you are learning, or simply your slowest pairs.</li>
<li>Do the <strong>one-minute changes drill</strong> on each pair. The app counts and stores your best score.</li>
<li>Rest your hand for half a minute between pairs.</li>
</ul>
<p>How to read your scores:</p>
<ul>
<li><strong>Under 15 a minute:</strong> the change is still new. Use it in songs with one strum per bar.</li>
<li><strong>15 to 30:</strong> coming along well. Songs with a free beat before each change will work.</li>
<li><strong>30 or more:</strong> the change is ready for normal strumming. Keep it oiled once a week.</li>
</ul>
<p>Aim for relaxed and tidy, not frantic. Scores rise because the fingers learn the route, not because you tense up and race. The drill is always available under <strong>Tools</strong>, with any pair of chords you like.</p>`,
        },
        { type: 'drill', drill: 'chord-change', chords: ['G', 'Em'], seconds: 60, target: 16 },
        { type: 'drill', drill: 'chord-change', chords: ['C', 'D'], seconds: 60, target: 10 },
        {
          type: 'text',
          title: 'Changing on the beat: leave early',
          html: `
<p>Here is a secret that surprises most learners. Experienced guitarists do not change chords in the gap between two beats. There is no gap. Instead, they <strong>leave the old chord early</strong>.</p>
<ul>
<li>On the <strong>last strum of the bar</strong>, the fretting fingers are already lifting off and moving.</li>
<li>That last strum therefore catches mostly <strong>open strings</strong>. It sounds slightly loose and airy, and that is completely fine. It is on almost every record you have ever heard.</li>
<li>The fingers land on the new chord exactly <strong>on beat 1</strong>.</li>
</ul>
<p>So the rule is: <strong>beat 1 of the new chord is sacred, and the last beat of the old chord is allowed to be sloppy.</strong> Most beginners do the opposite. They hold the old chord faithfully to the very end and then arrive late.</p>
<p>Two more habits: <strong>look ahead</strong> to the next chord name while you are still strumming the current one, and <strong>never stop the strumming hand</strong>.</p>`,
        },
        {
          type: 'exercise',
          title: 'A tour of all seven chords',
          instructions:
            'One strum per bar with the game waiting for you: Em, Am, C, G, D, A, E and back to Em. Before each change, name the tool you will use: shape move, anchors, shape in the air, pivot, guide, shape, and one finger lifting off.',
          chart: {
            id: 'l2-07-seven-chord-tour',
            title: 'A tour of all seven chords',
            bpm: 60,
            kind: 'chords',
            bars: ['Em', 'Am', 'C', 'G', 'D', 'A', 'E', 'Em'],
            pattern: 'D---',
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'Leave early: G, Em, C, D',
          instructions:
            'Four strums in every bar and a new chord each bar: G, Em, C, D. There is no free beat now, so use the leave-early trick: let your fingers start moving during the fourth strum and land on beat 1. Lower the speed as much as you like. This famous four-chord loop is worth getting comfortable with.',
          chart: {
            id: 'l2-07-leave-early',
            title: 'Leave early: G, Em, C, D',
            bpm: 60,
            kind: 'chords',
            bars: ['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'D', 'G', 'Em', 'C', { chord: 'G', pattern: 'D---' }],
            pattern: 'DDDD',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Which tool helps with the change between A and D?',
              options: ['A guide finger: finger 3 slides along string 2', 'Two anchor fingers', 'Nothing helps, it is pure luck'],
              answer: 0,
              explain: 'Finger 3 is on string 2 in both chords, at fret 2 for A and fret 3 for D. It slides and guides the hand.',
            },
            {
              q: 'When should your fingers start leaving the old chord?',
              options: ['Only after the last strum has completely finished', 'During the last strum of the bar', 'One whole bar early'],
              answer: 1,
              explain: 'Leave during the last strum. A few open strings on the last beat sound fine. Arriving late on beat 1 does not.',
            },
            {
              q: 'Your one-minute score for C and G is 11. What does that tell you?',
              options: ['You are not suited to the guitar', 'The change is still new: use it with one strum per bar for now and keep drilling daily', 'You should stop using the C chord'],
              answer: 1,
              explain: 'Around ten is a normal early score for C and G. A minute a day will take it past 30 within a few weeks.',
            },
          ],
        },
        { type: 'drill', drill: 'chord-change', chords: ['G', 'C'], seconds: 60, target: 12 },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l2-08',
      title: 'Bass-strum: sound like two guitarists',
      summary: 'Pick the low root note of the chord alone, then strum the rest. This simple pattern makes even two chords sound like a full band.',
      minutes: 15,
      goals: [
        'Find the root note of each of your seven chords',
        'Play the bass-strum pattern: bass note, strum, strum, strum',
        'Keep the pattern going through chord changes',
      ],
      steps: [
        {
          type: 'text',
          title: 'Boom, chick, chick, chick',
          html: `
<p>So far every beat has been a full strum. Now we split the chord into two parts and let them answer each other:</p>
<ul>
<li>On <strong>beat 1</strong> you pick <strong>one low note</strong> by itself: the "boom".</li>
<li>On <strong>beats 2, 3 and 4</strong> you strum the thinner strings of the chord: the "chick, chick, chick".</li>
</ul>
<p>It sounds as if a bass player and a guitarist were playing together. This <strong>bass-strum</strong> style is everywhere: in folk and country music, in old film songs, in campfire sing-alongs. It also teaches your pick to find single strings while you hold a chord, which you will need for fingerpicking later on.</p>`,
        },
        {
          type: 'text',
          title: 'Which bass note? The root',
          html: `
<p>The bass note is the <strong>root</strong>, the note that gives the chord its name. In all of your open chords it is simply the <strong>lowest string the chord uses</strong>:</p>
<ul>
<li><strong>E and Em</strong> — string 6, open</li>
<li><strong>A and Am</strong> — string 5, open</li>
<li><strong>D</strong> — string 4, open</li>
<li><strong>G</strong> — string 6, fret 3 (already held by finger 2)</li>
<li><strong>C</strong> — string 5, fret 3 (already held by finger 3)</li>
</ul>
<p>You do not have to press anything extra. Hold the chord as usual, and your fingers are already on the right note.</p>`,
        },
        {
          type: 'figure',
          figure: 'fretboard',
          caption: 'The root notes of your chords: open strings 6, 5 and 4 for E, A and D, fret 3 on string 6 for G and fret 3 on string 5 for C.',
          markers: [
            { string: 6, fret: 0, label: 'E' },
            { string: 5, fret: 0, label: 'A' },
            { string: 4, fret: 0, label: 'D' },
            { string: 6, fret: 3, label: 'G' },
            { string: 5, fret: 3, label: 'C' },
          ],
        },
        {
          type: 'exercise',
          title: 'Find the roots',
          instructions:
            'Hold each chord in turn and pick only its root note: Em (string 6), Am (string 5), D (string 4), G (string 6, fret 3), C (string 5, fret 3), A (string 5) and a long E (string 6). The game waits for each note.',
          chart: {
            id: 'l2-08-find-the-roots',
            title: 'Find the roots',
            bpm: 60,
            kind: 'notes',
            notes: [[6, 0, 2], [5, 0, 2], [4, 0, 2], [6, 3, 2], [5, 3, 2], [5, 0, 2], [6, 0, 4]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'How to play it',
          html: `
<ul>
<li><strong>The bass note:</strong> a small, firm downstroke on one string only. Let the pick come to rest against the next string so that it does not carry on into a strum.</li>
<li><strong>The strums:</strong> lighter and shorter than usual, across just the three or four thinnest strings. You do not need to hit the bass strings again.</li>
<li><strong>Balance:</strong> the bass note should be clear and round, the strums soft and crisp. Think of a deep drum and a light shaker.</li>
<li><strong>Count:</strong> "BASS, strum, strum, strum" or "ONE, two, three, four".</li>
</ul>
<p>On the screen you will see a single note in its string lane on beat 1, followed by three wide bars across all the lanes, each showing a down arrow and the chord name. A bar means "strum". At first your pick may hit the wrong bass string. Slow down, look at your picking hand for a few bars, and it will soon find its own way.</p>`,
        },
        {
          type: 'exercise',
          title: 'Bass-strum on E minor',
          instructions:
            'Hold Em. Beat 1: pick the open string 6 alone. Beats 2, 3 and 4: strum the thin strings lightly. Four bars, with a long strum to finish. Start in Wait mode if you like, then try it with the beat.',
          chart: {
            id: 'l2-08-bass-strum-em',
            title: 'Bass-strum on Em',
            bpm: 60,
            kind: 'events',
            events: bassStrum(['Em', 'Em', 'Em', 'Em']),
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'exercise',
          title: 'Bass-strum: Em and Am',
          instructions:
            'Two bars of Em, two bars of Am, and again. The bass note changes with the chord: string 6 for Em, string 5 for Am. Change chords first and pick the bass note second. The bass note actually gives your other fingers a moment to settle.',
          chart: {
            id: 'l2-08-bass-strum-em-am',
            title: 'Bass-strum: Em and Am',
            bpm: 60,
            kind: 'events',
            events: bassStrum(['Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Am', 'Em']),
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'In the bass-strum pattern, what do you play on beat 1?',
              options: ['A full strum of all the strings', 'The root note of the chord, alone', 'Nothing at all'],
              answer: 1,
              explain: 'Beat 1 is the single bass note. Beats 2, 3 and 4 are light strums on the thinner strings.',
            },
            {
              q: 'Where is the root note of the C chord?',
              options: ['String 6, open', 'String 5, fret 3', 'String 1, open'],
              answer: 1,
              explain: 'The root of C is on string 5 at fret 3, where finger 3 already is. It is the lowest note of the chord.',
            },
            {
              q: 'Which string is the bass note for D?',
              options: ['String 6', 'String 5', 'String 4'],
              answer: 2,
              explain: 'The open string 4 is the note D, and it is the lowest string used in the D chord.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Bass-strum: A, D and E',
          instructions:
            'The three-chord family with three different bass strings: A (string 5), D (string 4), E (string 6). Two bars each, then home to A. Use your guide fingers for the changes, and keep the strums small.',
          chart: {
            id: 'l2-08-bass-strum-a-d-e',
            title: 'Bass-strum: A, D and E',
            bpm: 63,
            kind: 'events',
            events: bassStrum(['A', 'A', 'D', 'D', 'E', 'E', 'A', 'A']),
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'exercise',
          title: 'Village Road',
          instructions:
            'An original folk-style tune in bass-strum, with fretted bass notes for G and C: G, G, C, G, then G, G, D, G. The bass strings are 6 for G, 5 for C and 4 for D. Imagine walking along a quiet road at an easy pace.',
          chart: {
            id: 'l2-08-village-road',
            title: 'Village Road',
            bpm: 63,
            kind: 'events',
            events: bassStrum(['G', 'G', 'C', 'G', 'G', 'G', 'D', 'G', 'G', 'G', 'C', 'G', 'G', 'D', 'G', 'G']),
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l2-09',
      title: 'Three- and four-chord songs',
      summary: 'Play a traditional favourite with G, C and D, then two original songs built on the four chords behind countless pop and film hits.',
      minutes: 20,
      goals: [
        'Play a 16-bar traditional song with G, C and D',
        'Play the four-chord loop G, Em, C, D with a strum on every beat',
        'Perform a song with a verse and a chorus from start to finish',
      ],
      steps: [
        {
          type: 'text',
          title: 'A second chord family',
          html: `
<p>In lesson 4 you met the family of A, D and E. With G and C in your hands you now have a second family: <strong>G, C and D</strong>, the "key of G". The roles are the same as before:</p>
<ul>
<li><strong>G</strong> is home.</li>
<li><strong>C</strong> is the step away.</li>
<li><strong>D</strong> is the tension that pulls back home.</li>
</ul>
<p>This family has a fourth member, <strong>E minor</strong>, the gentle, thoughtful cousin of G. Add it and you have the four chords <strong>G, Em, C and D</strong>. A huge share of pop songs, rock ballads and modern film songs are built from exactly these four, in one order or another. Once you can loop them comfortably, you will start to recognise them all over the music you listen to.</p>`,
        },
        {
          type: 'text',
          title: 'Song 1: When the Saints Go Marching In',
          html: `
<p>A traditional spiritual from New Orleans, played by every jazz band and football crowd in the world. Sixteen bars, three chords:</p>
<ul>
<li><strong>G | G | G | G</strong> — "Oh, when the saints go marching in,"</li>
<li><strong>G | G | D | D</strong> — "Oh, when the saints go marching in,"</li>
<li><strong>G | G | C | C</strong> — "Oh Lord, I want to be in that number,"</li>
<li><strong>G | D | G | G</strong> — "When the saints go marching in."</li>
</ul>
<p>The chords last a long time at the beginning, which gives you time to settle. The busy part is the last line, where G, D and G follow each other bar by bar. Remember your pivot finger: finger 3 stays in fret 3 between G and D.</p>`,
        },
        {
          type: 'exercise',
          title: 'When the Saints Go Marching In',
          instructions:
            'Three strums per bar and a beat to move. Sing it if you can. The change from G to C in the third line is the one to prepare for: lead with finger 3 landing on string 5. Finish with a long G.',
          chart: {
            id: 'l2-09-when-the-saints',
            title: 'When the Saints Go Marching In',
            bpm: 76,
            kind: 'chords',
            bars: [
              'G', 'G', 'G', 'G',
              'G', 'G', 'D', 'D',
              'G', 'G', 'C', 'C',
              'G', 'D', 'G', { chord: 'G', pattern: 'D---' },
            ],
            pattern: 'DDD-',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'text',
          title: 'Song 2: Chai at Sunrise',
          html: `
<p>An original song for this course, built on the four-chord loop <strong>G, Em, C, D</strong>. It has the easy, hopeful feel of a morning song from a feel-good film: the day is new and the tea is hot.</p>
<p><strong>Verse</strong> (twice round the loop):</p>
<ul>
<li>G | Em | C | D</li>
<li>G | Em | C | D</li>
</ul>
<p><strong>Chorus</strong>:</p>
<ul>
<li>C | D | G | Em</li>
<li>C | D | G | G</li>
</ul>
<p>The chord changes every bar, and this time there is a strum on <strong>every beat</strong>. Use the leave-early trick from the workshop: let the fingers start moving during the fourth strum. From G to Em keep your anchor finger down. If a bar goes wrong, the one-finger G and C are your safety net.</p>`,
        },
        {
          type: 'exercise',
          title: 'The four-chord loop, slowly',
          instructions:
            'Just the loop: G, Em, C, D, four times, with two strums per bar, on beats 1 and 3. This gives you beat 4 to travel. Notice the feeling of each chord: home, thoughtful, away, and the pull back home.',
          chart: {
            id: 'l2-09-four-chord-loop',
            title: 'The four-chord loop',
            bpm: 66,
            kind: 'chords',
            bars: ['G', 'Em', 'C', 'D'],
            pattern: 'D-D-',
            repeat: 4,
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'exercise',
          title: 'Chai at Sunrise',
          instructions:
            'The full song: verse, chorus, verse, chorus, with four strums in every bar and a long G at the very end. Play the verses lightly and give the choruses more energy. Lower the speed for your first attempts. There is no shame in 60 percent.',
          chart: {
            id: 'l2-09-chai-at-sunrise',
            title: 'Chai at Sunrise',
            bpm: 69,
            kind: 'chords',
            bars: [
              'G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'D',
              'C', 'D', 'G', 'Em', 'C', 'D', 'G', 'G',
              'G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'D',
              'C', 'D', 'G', 'Em', 'C', 'D', 'G', { chord: 'G', pattern: 'D---' },
            ],
            pattern: 'DDDD',
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'In the family G, C and D, which chord is "home"?',
              options: ['G', 'C', 'D'],
              answer: 0,
              explain: 'These chords belong to the key of G. G is where songs in this key start and come to rest.',
            },
            {
              q: 'Which four chords sit behind a huge number of pop and film songs in the key of G?',
              options: ['G, Em, C and D', 'E, A, D and Am', 'C, C, C and C'],
              answer: 0,
              explain: 'G, Em, C and D, in various orders. Listen for them in the music you love.',
            },
            {
              q: 'The full G chord is not ready in time during a fast song. What can you do?',
              options: ['Stop playing until you can do it', 'Use the one-finger G for now and keep the rhythm going', 'Skip every bar with a G in it'],
              answer: 1,
              explain: 'The small versions of G and C are real chords. Keeping the beat matters more than playing the biggest shape.',
            },
          ],
        },
        {
          type: 'text',
          title: 'Level 2 complete — you are a guitarist',
          html: `
<p>Stop for a moment and take this in. You can now:</p>
<ul>
<li>play seven chords: Em, Am, E, A, D, G and C,</li>
<li>change between them using anchors, guides, pivots and shape moves,</li>
<li>measure and improve your changes with the one-minute drill,</li>
<li>play bass-strum,</li>
<li>play complete songs with two, three and four chords.</li>
</ul>
<p>From here on you are no longer "learning to start". You are a guitarist who is getting better. The <strong>Songs</strong> section has more pieces at this level, and it is a lovely place to spend a practice session.</p>
<p>In Level 3 your strumming hand comes alive: up-strums, the famous "down, down-up, up-down-up" pattern, songs in three-four time and a new batch of colourful chords.</p>
<p>One more song to finish the level. "Marine Drive at Night" is an original with the feel of a slow, romantic Hindi film ballad. Its verse starts on E minor, which gives it that bittersweet colour, and the chorus opens out into C and G like city lights across the water.</p>
<ul>
<li><strong>Verse:</strong> Em | C | G | D (twice)</li>
<li><strong>Chorus:</strong> C | D | Em | Em, then C | D | G | G</li>
</ul>`,
        },
        {
          type: 'exercise',
          title: 'Marine Drive at Night',
          instructions:
            'Verse, chorus, verse, chorus, ending on a long E minor. Four gentle strums per bar. Play it softly and without hurry, as if you were accompanying a singer. This is your Level 2 graduation piece. Take a bow when you get to the end.',
          chart: {
            id: 'l2-09-marine-drive-at-night',
            title: 'Marine Drive at Night',
            bpm: 66,
            kind: 'chords',
            bars: [
              'Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D',
              'C', 'D', 'Em', 'Em', 'C', 'D', 'G', 'G',
              'Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D',
              'C', 'D', 'Em', 'Em', 'C', 'D', 'G', 'G',
              { chord: 'Em', pattern: 'D---' },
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
