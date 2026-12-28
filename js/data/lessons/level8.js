// data/lessons/level8.js — Level 8: Theory you'll actually use & playing by ear.
// Schema: docs/ARCHITECTURE.md → Content. Validated by tests/data.test.js.

// The strumming patterns used in this level.
const EIGHTHS = "D-DU-UDU"; // 1 . 2 & . & 4 &
const STEADY = "D-D-D-D-"; // four even down-strums, hand still moving in eighths
// Sixteenth-note patterns: 16 slots = 1 e & a 2 e & a 3 e & a 4 e & a. Downs on numbers and &s, ups on e and a.
const SIXTEENTHS = "DUDUDUDUDUDUDUDU";
const GALLOP = "D-DUD-DUD-DUD-DU";
const DOUBLE_TIME = "D-DU-UDUD-DU-UDU";
const BACKBEAT = "D-DUx-DUD-DUx-DU";

const withPattern = (pattern, chords) => chords.map((chord) => ({ chord, pattern }));

export default {
  level: 8,
  title: "Theory you'll use & playing by ear",
  description: "How keys and chord families work, chords by number, finding a song's key and chords by ear, sixteenth-note strumming, charting your own songs, guitar care and a practice routine for life.",
  lessons: [
    // ------------------------------------------------------------------------------------------------
    {
      id: "l8-01",
      title: "Keys and chord families",
      summary: "Why do certain chords always turn up together? Because they are a family, built from one scale. Learn the family for every common guitar key.",
      minutes: 15,
      goals: [
        "Understand what it means for a song to be “in a key”",
        "Know the six everyday chords in the keys of C and G",
        "Recognise the major-minor-minor-major-major-minor pattern that every key shares",
      ],
      steps: [
        {
          type: "text",
          title: "Theory is a map, not a rulebook",
          html: `<p>You can already play dozens of chords. You may have noticed that songs do not use them at random: G, C, D and Em keep appearing together, and so do C, F, G and Am. This level explains why, and that knowledge has one very practical pay-off: <strong>you will be able to work out songs yourself</strong>, without looking anything up.</p>
<p>That is the only kind of music theory in this course: the kind you use with a guitar in your hands. No exams, no notation. Just a map of how songs are put together.</p>`,
        },
        {
          type: "text",
          title: "What is a key?",
          html: `<p>In the last level you played the <strong>C major scale</strong>: C D E F G A B. When a song's melody and chords are made from those seven notes, and C feels like “home”, we say the song is <strong>in the key of C</strong>.</p>
<p>A key is simply a home note plus the scale built on it. Change the home note to G and you get the key of G, with the G major scale (which, as you saw, has an F sharp).</p>
<p>Now the clever part. If you build a chord on <em>each</em> note of the scale, using only notes from that same scale, you get seven chords. These are the key's <strong>chord family</strong>. Nearly every chord in a simple song comes from its key's family.</p>`,
        },
        {
          type: "text",
          title: "The family in C",
          html: `<p>Build a chord on each note of C major and this is what comes out:</p>
<ul>
<li>1: <strong>C</strong> (major)</li>
<li>2: <strong>Dm</strong> (minor)</li>
<li>3: <strong>Em</strong> (minor)</li>
<li>4: <strong>F</strong> (major)</li>
<li>5: <strong>G</strong> (major)</li>
<li>6: <strong>Am</strong> (minor)</li>
<li>7: B diminished (a tense, rarely used chord; you can ignore it for now)</li>
</ul>
<p>Look at the pattern of major and minor: <strong>major, minor, minor, major, major, minor</strong>. This pattern is the same in every major key. Memorise it like a little chant: “major, minor, minor, major, major, minor”.</p>
<p>So the everyday family has six chords: three majors (1, 4, 5) and three minors (2, 3, 6). The three majors are the pillars. Thousands of songs use nothing else.</p>`,
        },
        {
          type: "exercise",
          title: "Climb the C family",
          instructions: "Strum up the family and back home: C, Dm, Em, F, G, Am, G, C. One bar each, four steady down-strums. Listen to how every chord sounds like it belongs with the others.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l8-01-c-family",
            title: "The C family",
            bpm: 72,
            beatsPerBar: 4,
            kind: "chords",
            pattern: STEADY,
            bars: ["C", "Dm", "Em", "F", "G", "Am", "G", "C"],
          },
        },
        {
          type: "text",
          title: "The family in G, and in every guitar key",
          html: `<p>Apply the same chant to the G major scale (G A B C D E F#) and you get the key of G:</p>
<p><strong>G</strong> – Am – Bm – <strong>C</strong> – <strong>D</strong> – Em</p>
<p>Here are the families for the five keys guitarists use most. The three pillar chords (1, 4 and 5) are in bold:</p>
<ul>
<li>Key of <strong>C</strong>: <strong>C</strong>, Dm, Em, <strong>F</strong>, <strong>G</strong>, Am</li>
<li>Key of <strong>G</strong>: <strong>G</strong>, Am, Bm, <strong>C</strong>, <strong>D</strong>, Em</li>
<li>Key of <strong>D</strong>: <strong>D</strong>, Em, F#m, <strong>G</strong>, <strong>A</strong>, Bm</li>
<li>Key of <strong>A</strong>: <strong>A</strong>, Bm, C#m, <strong>D</strong>, <strong>E</strong>, F#m</li>
<li>Key of <strong>E</strong>: <strong>E</strong>, F#m, G#m, <strong>A</strong>, <strong>B</strong>, C#m</li>
</ul>
<p>Notice how the families overlap. G, C, D and Em appear again and again, which is why those were among the first chords you learned.</p>
<p>You do not need to memorise this table today. Come back to this page whenever you need it. What matters is the idea: <strong>know the key, and you know which six chords to expect</strong>.</p>`,
        },
        {
          type: "chord",
          chord: "Bm",
          tips: [
            "Bm is the iii chord of G and the vi chord of D, so it turns up constantly. It is worth making friends with.",
            "Barre fret 2 from string 5 to string 1 with finger 1, then add the Am shape in front of it with fingers 2, 3 and 4.",
            "Roll the barre finger slightly onto its bony edge and keep your thumb low behind the neck.",
            "Still a struggle? Play just the top four strings (leave out string 5) while your barre gets stronger.",
          ],
          commonMistakes: [
            "The barre finger lying flat on its soft pad, so strings 1 or 5 buzz",
            "Strumming the open 6th string, which does not belong to the chord",
          ],
        },
        {
          type: "exercise",
          title: "Climb the G family",
          instructions: "G, Am, Bm, C, D, Em, D, G with the D-DU-UDU strum. Bm is the A-shape barre from Level 5. If it is still stiff, slow the speed down in the player rather than skipping it.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l8-01-g-family",
            title: "The G family",
            bpm: 76,
            beatsPerBar: 4,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["G", "Am", "Bm", "C", "D", "Em", "D", "G"],
          },
        },
        {
          type: "exercise",
          title: "Three pillars",
          instructions: "A whole tune from just chords 1, 4 and 5 of G: that is G, C and D. Countless folk songs, bhajans, campfire songs and rock-and-roll tunes are built exactly like this.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-01-three-pillars",
            title: "Three pillars",
            bpm: 84,
            beatsPerBar: 4,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["G", "G", "C", "G", "G", "G", "D", "D", "G", "G", "C", "G", "G", "D", "G", "G"],
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "Which of these chords does NOT belong to the key of G?",
              options: ["Em", "C", "F", "Am"],
              answer: 2,
              explain: "The G family is G, Am, Bm, C, D, Em. The G major scale has F sharp, not F, so a plain F chord is an outsider.",
            },
            {
              q: "In any major key, what is the pattern of the first six chords?",
              options: [
                "major, major, major, minor, minor, minor",
                "major, minor, minor, major, major, minor",
                "minor, major, minor, major, minor, major",
                "all major",
              ],
              answer: 1,
              explain: "Chords 1, 4 and 5 are major; chords 2, 3 and 6 are minor. It is the same in every major key.",
            },
            {
              q: "What are the three “pillar” chords (1, 4 and 5) in the key of D?",
              options: ["D, G and A", "D, E and F#", "D, Em and Bm", "D, C and G"],
              answer: 0,
              explain: "Count up the D major scale: D is 1, G is 4, A is 5.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l8-02",
      title: "Chords by number",
      summary: "Musicians describe songs with numbers instead of chord names: “one, five, six, four”. Learn the system and you can play any progression in any key.",
      minutes: 15,
      goals: [
        "Read Roman-numeral chord numbers such as I, IV, V and vi",
        "Play the I–V–vi–IV progression in three different keys",
        "Use a capo to move a numbered progression to a new key",
      ],
      steps: [
        {
          type: "text",
          title: "Why numbers?",
          html: `<p>In the last lesson the chords in each family had positions: 1, 2, 3, 4, 5, 6. Musicians use those positions as names, usually written in <strong>Roman numerals</strong>:</p>
<ul>
<li>Capital letters for <strong>major</strong> chords: <strong>I</strong>, <strong>IV</strong>, <strong>V</strong> (one, four, five)</li>
<li>Small letters for <strong>minor</strong> chords: <strong>ii</strong>, <strong>iii</strong>, <strong>vi</strong> (two, three, six)</li>
</ul>
<p>So in the key of G: I = G, ii = Am, iii = Bm, IV = C, V = D, vi = Em.</p>
<p>Session musicians in Nashville made this system famous by writing whole songs as plain numbers (“1, 5, 6 minor, 4”), so you will also hear it called the <strong>Nashville number system</strong>.</p>
<p>Why bother? Because a song is really a pattern of <em>relationships</em>, not of particular chords. The same song can be sung in G by one person and in C by another. The chord names change; the numbers stay the same. Learn a progression as numbers and you own it in every key at once.</p>`,
        },
        {
          type: "text",
          title: "The most famous four chords: I – V – vi – IV",
          html: `<p>If you learn only one numbered progression, make it this one. <strong>I – V – vi – IV</strong> is behind an astonishing number of pop, rock and film songs of the last fifty years.</p>
<ul>
<li>In <strong>G</strong>: G – D – Em – C</li>
<li>In <strong>C</strong>: C – G – Am – F</li>
<li>In <strong>D</strong>: D – A – Bm – G</li>
</ul>
<p>Play them one after another and your ear will tell you they are “the same thing”, only higher or lower. That feeling of sameness is what the numbers capture.</p>`,
        },
        {
          type: "exercise",
          title: "I – V – vi – IV in G",
          instructions: "G, D, Em, C, twice round. As each chord arrives, say its number aloud: “one, five, six, four”.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-02-1564-g",
            title: "I–V–vi–IV in G",
            bpm: 84,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["G", "D", "Em", "C"],
          },
        },
        {
          type: "exercise",
          title: "I – V – vi – IV in C",
          instructions: "The same numbers in the key of C: C, G, Am, F. Different chords, same story. Keep saying the numbers.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-02-1564-c",
            title: "I–V–vi–IV in C",
            bpm: 84,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["C", "G", "Am", "F"],
          },
        },
        {
          type: "exercise",
          title: "I – V – vi – IV in D",
          instructions: "And in D: D, A, Bm, G. The vi chord here is the Bm barre.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l8-02-1564-d",
            title: "I–V–vi–IV in D",
            bpm: 80,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["D", "A", "Bm", "G"],
          },
        },
        {
          type: "text",
          title: "A small collection of classic progressions",
          html: `<p>The same six chords, shuffled, give you the other great standards. Try each of these in G when you have a spare minute:</p>
<ul>
<li><strong>I – IV – V – I</strong> (G C D G): folk, devotional songs, early rock and roll</li>
<li><strong>I – vi – IV – V</strong> (G Em C D): the sweet, old-fashioned “fifties” sound</li>
<li><strong>vi – IV – I – V</strong> (Em C G D): the same four chords as the famous one, started from the minor chord, which makes it sound more emotional</li>
<li><strong>I – V – vi – iii – IV</strong> (G D Em Bm C): a stately, descending feel</li>
<li><strong>ii – V – I</strong> (Am D G): the classic “coming home” ending</li>
</ul>
<p>When you later work out songs by ear, you will not be guessing among hundreds of possibilities. Most of the time you will be recognising one of these.</p>`,
        },
        {
          type: "exercise",
          title: "I – vi – IV – V in G",
          instructions: "G, Em, C, D. The fifties progression. Notice how the V chord (D) at the end pulls you back to the start.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-02-1645-g",
            title: "I–vi–IV–V in G",
            bpm: 88,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["G", "Em", "C", "D"],
          },
        },
        {
          type: "text",
          title: "The capo is a key-change machine",
          html: `<p>Numbers also explain the capo. A capo moves <em>everything</em> up together, so the relationships between your chords stay the same and only the key changes.</p>
<p>Play G – D – Em – C shapes with a capo on fret 2 and you are still playing I – V – vi – IV, but now in the key of <strong>A</strong>, one whole step higher. Your fingers do nothing new.</p>
<p>This is how guitarists play in “difficult” keys with easy shapes, and how you fit a song to your own singing voice: if it is too low, move the capo up a fret or two until it is comfortable. The <strong>Capo</strong> tool in Tools works out which real key you are in.</p>`,
        },
        {
          type: "exercise",
          title: "Same shapes, new key",
          instructions: "Put a capo on fret 2 and play the G, D, Em, C shapes again. It sounds brighter and higher: you are now in the key of A. The chart shows the shapes you finger, not the notes that sound.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-02-capo-2",
            title: "I–V–vi–IV with capo 2",
            bpm: 84,
            beatsPerBar: 4,
            capo: 2,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["G", "D", "Em", "C"],
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "In the key of C, which chord is the IV?",
              options: ["G", "F", "Am", "Dm"],
              answer: 1,
              explain: "Count up the C scale: C (1), D (2), E (3), F (4). The IV chord is F major.",
            },
            {
              q: "What does a small-letter numeral such as “vi” tell you?",
              options: ["Play it quietly", "It is a minor chord", "It is optional", "It is a seventh chord"],
              answer: 1,
              explain: "Capitals are major chords, small letters are minor chords. vi in G is Em.",
            },
            {
              q: "You play G – D – Em – C shapes with a capo on fret 2. What progression is that, in numbers?",
              options: ["Still I – V – vi – IV", "II – VI – vii – V", "It has no numbers any more", "IV – I – ii – V"],
              answer: 0,
              explain: "The capo changes the key (to A) but not the relationships, so the numbers are unchanged.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l8-03",
      title: "Minor keys: the sound of longing",
      summary: "So many Hindi film songs and rock ballads live in minor keys. Meet the minor chord family, the special major V chord, and four progressions you will hear everywhere.",
      minutes: 15,
      goals: [
        "Know the chord family of A minor and of E minor",
        "Understand why E major (or E7) appears in the key of A minor",
        "Play four classic minor-key progressions",
      ],
      steps: [
        {
          type: "text",
          title: "Same family, different home",
          html: `<p>Play C – F – G – C and then Am – Dm – E – Am. The first is sunny and settled. The second is wistful, dramatic, romantic. That second mood is a <strong>minor key</strong>, and if you love Hindi film music you already love minor keys: a huge share of the great melodies live there.</p>
<p>You do not need a new set of chords. In Level 7 you met the idea of a <strong>relative minor</strong>: A minor shares all its notes with C major. So the key of <strong>A minor uses the C family</strong>, with one difference: the home chord is now <strong>Am</strong>.</p>
<p>Renumbered from Am, the family looks like this (small letters are minor chords):</p>
<ul>
<li><strong>i</strong>: Am (home)</li>
<li><strong>III</strong>: C</li>
<li><strong>iv</strong>: Dm</li>
<li><strong>v</strong>: Em</li>
<li><strong>VI</strong>: F</li>
<li><strong>VII</strong>: G</li>
</ul>
<p>And for the other favourite guitar minor key, <strong>E minor</strong> (relative of G major): Em (home), G, Am, Bm, C, D.</p>`,
        },
        {
          type: "exercise",
          title: "i – VII – VI – VII in A minor",
          instructions: "Am, G, F, G. Rocking down two steps and back up, the backbone of countless rock songs and film title tracks. Listen for how Am clearly feels like home even though every chord is from the C family.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-03-am-g-f-g",
            title: "i–VII–VI–VII in A minor",
            bpm: 84,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["Am", "G", "F", "G"],
          },
        },
        {
          type: "text",
          title: "The borrowed chord: a major V",
          html: `<p>By the family rules, chord five in A minor should be <strong>Em</strong>. But songwriters very often swap it for <strong>E major</strong> or <strong>E7</strong>. Why?</p>
<p>E major contains one note that is <em>not</em> in the scale: G sharp. That note sits just one fret below A and leans towards it with all its weight. The result is a strong, dramatic pull back to the home chord, exactly the ache you hear at the end of a line in an old film song or a Spanish-flavoured tune.</p>
<p>So in a minor key, expect either version of chord five:</p>
<ul>
<li><strong>v</strong> (Em in A minor, Bm in E minor): soft, floating, modern</li>
<li><strong>V</strong> (E or E7 in A minor, B7 in E minor): strong, classic, dramatic</li>
</ul>
<p>When you are working out a minor-key song and one chord will not fit the family, try the major V first. Nine times out of ten that is your answer.</p>`,
        },
        {
          type: "drill",
          drill: "chord-change",
          chords: ["Am", "E"],
          seconds: 60,
          target: 40,
        },
        {
          type: "exercise",
          title: "i – iv – V – i in A minor",
          instructions: "Am, Dm, E, Am. Three chords that are the minor-key version of the three pillars. Feel the E chord lean hard towards Am.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-03-am-dm-e",
            title: "i–iv–V–i in A minor",
            bpm: 80,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["Am", "Dm", "E", "Am"],
          },
        },
        {
          type: "exercise",
          title: "The descending staircase",
          instructions: "Am, G, F, E. Each chord one step lower, ending on the major V, which throws you back to the top. One of the oldest and most dramatic progressions in music.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-03-staircase",
            title: "The descending staircase",
            bpm: 80,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["Am", "G", "F", "E"],
          },
        },
        {
          type: "exercise",
          title: "i – VI – III – VII in E minor",
          instructions: "Em, C, G, D. Emotional and wide open, a favourite of modern ballads. You know all four shapes in your sleep, so put some feeling into it: softer on Em, bigger on G.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-03-em-c-g-d",
            title: "i–VI–III–VII in E minor",
            bpm: 88,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["Em", "C", "G", "D"],
          },
        },
        {
          type: "text",
          title: "Major or minor? Ask where home is",
          html: `<p>The keys of G major and E minor contain the same chords, so how do you know which one a song is in? Ask a single question: <strong>which chord feels like home?</strong></p>
<ul>
<li>Where does the song come to rest at the very end?</li>
<li>Which chord do the verses keep returning to?</li>
<li>Is the overall mood bright (probably the major chord is home) or yearning (probably the minor one)?</li>
</ul>
<p>Em – C – G – D and G – D – Em – C use identical chords. The first leans on Em and feels minor. The second leans on G and feels major. The next lesson turns this into a step-by-step method for finding the key of any song.</p>`,
        },
        {
          type: "quiz",
          questions: [
            {
              q: "Which major key shares all its chords with A minor?",
              options: ["A major", "C major", "G major", "E major"],
              answer: 1,
              explain: "A minor is the relative minor of C major. Same notes, same chords, different home.",
            },
            {
              q: "In a song in A minor, a chord appears that is not in the family. Which one is the most likely?",
              options: ["E or E7", "F#m", "B", "C#m"],
              answer: 0,
              explain: "The major V chord (E or E7) is borrowed in minor keys all the time, because its G sharp pulls strongly back to Am.",
            },
            {
              q: "Em – C – G – D and G – D – Em – C use the same chords. What decides whether the key is E minor or G major?",
              options: [
                "The strumming pattern",
                "The tempo",
                "Which chord feels like home",
                "Whether a capo is used",
              ],
              answer: 2,
              explain: "The key is named after the chord the music rests on. Lean on Em and it is E minor; lean on G and it is G major.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l8-04",
      title: "Finding the key of a song",
      summary: "A simple, repeatable method for finding the key of any song with just your voice and one finger on the guitar.",
      minutes: 15,
      goals: [
        "Hear the “home” note of a song and find it on the guitar",
        "Decide whether the key is major or minor",
        "Use a capo to turn an awkward key into friendly shapes",
      ],
      steps: [
        {
          type: "text",
          title: "Every song has a home note",
          html: `<p>Put on a song you know well. Somewhere in it, usually at the very end or at the end of the chorus, the music comes to rest. Everything feels finished. The note you could hum at that moment, the one that feels like sitting down in your own chair, is the <strong>home note</strong>. Indian musicians call it <strong>sa</strong>. Western musicians call it the <strong>tonic</strong>. It is the name of the key.</p>
<p>You do not need training to hear it. If I stop a tune one note before the end, you feel the itch. The note that scratches the itch is home.</p>
<p>First, feel it with chords you know.</p>`,
        },
        {
          type: "exercise",
          title: "Away and home",
          instructions: "Line one goes G, C, D, D and stops on D: unfinished, hanging in the air. Line two goes G, C, D, G: home. Play it and notice exactly how the last chord of each line feels.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-04-away-home",
            title: "Away and home",
            bpm: 80,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["G", "C", "D", "D", "G", "C", "D", { chord: "G", pattern: "D-------" }],
          },
        },
        {
          type: "text",
          title: "The method, step by step",
          html: `<p><strong>Step 1: Hum home.</strong> Play the song (or sing it). At the end of a chorus, hum the note that feels like the final resting place. Hold it.</p>
<p><strong>Step 2: Find it on one string.</strong> Still humming, play the open 6th string, then fret 1, fret 2, fret 3 and so on, one fret at a time, until the guitar matches your voice. If you reach fret 12 without a match, you passed it; go again more slowly. When they match, it feels like two voices melting into one.</p>
<p><strong>Step 3: Name it.</strong> The notes on string 6 are: open E, 1 F, 2 F#, 3 G, 4 G#, 5 A, 6 A#, 7 B, 8 C, 9 C#, 10 D, 11 D#, 12 E. That is the name of the key.</p>
<p><strong>Step 4: Major or minor?</strong> Strum the major chord on that note, then the minor chord, while the song plays or while you sing the tune. One will fit like a glove. The other will sound sour.</p>
<p><strong>Step 5: Check.</strong> Play the home chord along with the end of the chorus. If it feels like landing, you have the key.</p>
<p>The whole thing takes under a minute with practice. It is a skill, so expect to be slow and unsure the first few times.</p>`,
        },
        {
          type: "figure",
          figure: "fretboard",
          caption: "The natural notes on string 6. Slide one finger up until the guitar matches the note you are humming, then read off its name. The frets in between are the sharps: fret 2 is F#, fret 4 is G#, and so on.",
          markers: [
            { string: 6, fret: 0, label: "E" },
            { string: 6, fret: 1, label: "F" },
            { string: 6, fret: 3, label: "G" },
            { string: 6, fret: 5, label: "A" },
            { string: 6, fret: 7, label: "B" },
            { string: 6, fret: 8, label: "C" },
            { string: 6, fret: 10, label: "D" },
            { string: 6, fret: 12, label: "E" },
          ],
        },
        {
          type: "text",
          title: "Practise on a tune everybody knows",
          html: `<p>Try the method on the old nursery tune <strong>Twinkle, Twinkle, Little Star</strong> (a traditional French melody from the 1700s). The next exercise plays it in one particular key.</p>
<p>Before you look at the notes:</p>
<ul>
<li>Switch the player to <strong>Listen</strong> and close your eyes.</li>
<li>Hum along, and keep humming the very last note.</li>
<li>Find that note on string 5 or 6 by sliding one finger up.</li>
</ul>
<p>Then play the exercise and see whether the last note matches what you found.</p>`,
        },
        {
          type: "exercise",
          title: "Twinkle, Twinkle: where is home?",
          instructions: "Listen first and hunt for the home note. Then play it. The tune starts and ends on the same note, which is the key of the song. (Answer: it is C, string 5 fret 3.)",
          passAccuracy: 0.75,
          startMode: "wait",
          chart: {
            id: "l8-04-twinkle-c",
            title: "Twinkle, Twinkle in C",
            bpm: 80,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [5, 3, 1], [5, 3, 1], [3, 0, 1], [3, 0, 1],
              [3, 2, 1], [3, 2, 1], [3, 0, 2],
              [4, 3, 1], [4, 3, 1], [4, 2, 1], [4, 2, 1],
              [4, 0, 1], [4, 0, 1], [5, 3, 2],
            ],
          },
        },
        {
          type: "exercise",
          title: "The same tune in a new key",
          instructions: "Here is the same tune starting from a different home note. Listen first and find home yourself before looking. (It starts on the open 3rd string, so the key is G.) Hear how it is the same melody, just higher.",
          passAccuracy: 0.75,
          startMode: "wait",
          chart: {
            id: "l8-04-twinkle-g",
            title: "Twinkle, Twinkle in G",
            bpm: 80,
            beatsPerBar: 4,
            kind: "notes",
            notes: [
              [3, 0, 1], [3, 0, 1], [2, 3, 1], [2, 3, 1],
              [1, 0, 1], [1, 0, 1], [2, 3, 2],
              [2, 1, 1], [2, 1, 1], [2, 0, 1], [2, 0, 1],
              [3, 2, 1], [3, 2, 1], [3, 0, 2],
            ],
          },
        },
        {
          type: "drill",
          drill: "ear",
          mode: "home",
          questions: 8,
          pass: 6,
          id: "l8-04-home",
          title: "Ear check: which chord is home?",
          intro: "Now with real chords. Each question plays four chords from one key. Hum the note the music wants to settle on, then choose the chord that feels like home. That chord names the key.",
        },
        {
          type: "text",
          title: "When the key is awkward, reach for the capo",
          html: `<p>Sooner or later the home note will be something unfriendly, like A# (also called B flat) or F#. Those keys are full of barre chords. Singers choose keys that suit their voice, not your fingers.</p>
<p>The capo fixes it. Think: “which easy key is just below this one?”</p>
<ul>
<li>Key of <strong>B flat</strong>: capo on fret 1 and play A-family shapes, or capo 3 and play G-family shapes</li>
<li>Key of <strong>B</strong>: capo 2 with A shapes, or capo 4 with G shapes</li>
<li>Key of <strong>F</strong>: capo 1 with E shapes, or capo 3 with D shapes</li>
<li>Key of <strong>F#</strong>: capo 2 with E shapes, or capo 4 with D shapes</li>
<li>Key of <strong>E flat</strong>: capo 1 with D shapes, or capo 3 with C shapes</li>
</ul>
<p>The rule: each fret of capo raises the key by one step along that list of notes on string 6. The <strong>Capo</strong> tool in Tools does this arithmetic for you.</p>
<p>For minor keys do the same with Am or Em shapes: G minor is Em shapes with a capo on fret 3; B minor is Am shapes with a capo on fret 2.</p>`,
        },
        {
          type: "quiz",
          questions: [
            {
              q: "Where in a song is the home note easiest to hear?",
              options: [
                "In the first second of the intro",
                "At the end of the chorus or the very end of the song, where the music comes to rest",
                "During the fastest part",
                "It cannot be heard; you have to look it up",
              ],
              answer: 1,
              explain: "Songs nearly always come to rest on the home note and home chord. That feeling of arrival is your clue.",
            },
            {
              q: "You hum the home note and it matches string 6 at fret 5. What is the key note?",
              options: ["G", "A", "B", "C"],
              answer: 1,
              explain: "String 6 fret 5 is A. Next, test A major against A minor to see which fits the song.",
            },
            {
              q: "A song is in B flat. Which is an easy way to play it?",
              options: [
                "Capo on fret 1 and play A-family shapes",
                "Tune every string down",
                "Capo on fret 5 and play C shapes",
                "It cannot be played on an acoustic guitar",
              ],
              answer: 0,
              explain: "B flat is one fret above A, so A shapes with a capo on fret 1 give you B flat.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l8-05",
      title: "Working out chords by ear",
      summary: "The skill that sets you free: listening to a song and finding its chords yourself, using the key, the family, the bass line and a bit of trial and error.",
      minutes: 18,
      goals: [
        "Hear the difference between major and minor chords",
        "Recognise the character of the I, IV, V and vi chords",
        "Follow a step-by-step method for finding a song's chords",
      ],
      steps: [
        {
          type: "text",
          title: "It is a puzzle with six pieces",
          html: `<p>Working out a song by ear sounds like a superpower. Really it is a small puzzle, and after the last four lessons you hold most of the answer before you start:</p>
<ul>
<li>You can find the <strong>key</strong>.</li>
<li>The key gives you a <strong>family of six chords</strong>.</li>
<li>Most songs use three or four of them, in one of a handful of <strong>well-worn orders</strong>.</li>
</ul>
<p>So you are never searching among hundreds of chords. You are choosing among six, and usually among three. Your ear only has to answer simple questions: did the chord change? Is it home? Is it major or minor?</p>
<p>This lesson trains those answers. Then the <strong>Ear training</strong> tool will sharpen them a few minutes at a time.</p>`,
        },
        {
          type: "exercise",
          title: "Major or minor?",
          instructions: "A then Am, E then Em, D then Dm. Only one note changes in each pair, yet the mood flips from bright to sad. Strum slowly and really listen: this is the most important distinction your ear will ever make.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-05-major-minor",
            title: "Major or minor?",
            bpm: 70,
            beatsPerBar: 4,
            kind: "chords",
            pattern: STEADY,
            bars: ["A", "Am", "A", "Am", "E", "Em", "E", "Em", "D", "Dm", "D", "Dm"],
          },
        },
        {
          type: "text",
          title: "Each chord has a personality",
          html: `<p>Within a key, each number has its own feeling. Learn the feelings and you can often name a chord before you touch the guitar.</p>
<ul>
<li><strong>I (home):</strong> rest. Nothing needs to happen next.</li>
<li><strong>IV (away):</strong> a gentle lift, like stepping out of the front door. Open and hopeful.</li>
<li><strong>V (tension):</strong> wants to go home. A phrase that stops here feels unfinished.</li>
<li><strong>vi (the sad cousin):</strong> sounds related to home but with a shadow over it. When a happy song suddenly turns thoughtful, it has usually gone to vi.</li>
<li><strong>ii:</strong> a softer, minor version of “away”. Very often followed by V.</li>
</ul>
<p>The next exercise spells these out in G so you can attach each feeling to a sound.</p>`,
        },
        {
          type: "exercise",
          title: "Home, away, tension, home",
          instructions: "Two bars each of G (home), C (away), D (tension) and G (home again). Then G, Em (the sad cousin), C, D. Name each feeling as the chord arrives.",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-05-personalities",
            title: "Home, away, tension, home",
            bpm: 80,
            beatsPerBar: 4,
            kind: "chords",
            pattern: EIGHTHS,
            bars: ["G", "G", "C", "C", "D", "D", "G", "G", "G", "G", "Em", "Em", "C", "C", "D", "D"],
          },
        },
        {
          type: "text",
          title: "Follow the bass",
          html: `<p>Here is the professional's shortcut. In a recording, the lowest instrument (bass guitar, the left hand of the keyboard, the low drone) nearly always plays the <strong>root note of the chord</strong>. So if you can follow the bass, you have the chord names.</p>
<ul>
<li>Listen low. Ignore the singer and hum along with the deepest notes you can hear.</li>
<li>Find each bass note on string 6 or string 5, exactly as you found the home note.</li>
<li>Each bass note is probably a chord root. Check it against the family: is that chord major or minor in this key?</li>
</ul>
<p>Example in the key of G: you hear the bass go G… E… C… D. From the family, G is major, E is minor (Em), C is major, D is major. Result: G – Em – C – D.</p>
<p>The next exercise makes you the bass player.</p>`,
        },
        {
          type: "exercise",
          title: "Be the bass player",
          instructions: "Play only the root notes of G, Em, C and D, one bar each as two long notes: string 6 fret 3, open string 6, string 5 fret 3, open string 4. Hum each note as you play it. This is what you listen for in a recording.",
          passAccuracy: 0.75,
          startMode: "tempo",
          chart: {
            id: "l8-05-bass-roots",
            title: "Be the bass player",
            bpm: 80,
            beatsPerBar: 4,
            repeat: 2,
            kind: "notes",
            notes: [
              [6, 3, 2], [6, 3, 2],
              [6, 0, 2], [6, 0, 2],
              [5, 3, 2], [5, 3, 2],
              [4, 0, 2], [4, 0, 2],
            ],
          },
        },
        {
          type: "text",
          title: "The complete method",
          html: `<p>Pick a simple, slow song you know very well. Then:</p>
<ul>
<li><strong>1. Find the key</strong> (the previous lesson) and write down its six-chord family. Use a capo if the key is awkward.</li>
<li><strong>2. Count the beat</strong> and notice the time: 4/4, or the swaying 6/8 or 3/4?</li>
<li><strong>3. Mark the changes.</strong> Listen to one section and tap your foot. Chords nearly always change on beat 1 of a bar. Note where you feel the ground shift.</li>
<li><strong>4. Start with home.</strong> Most songs begin or end a section on the I chord (or the i in a minor key).</li>
<li><strong>5. Fill in the rest.</strong> At each change, follow the bass or simply try the pillars first: IV, then V. If neither fits, try vi, then ii, then iii.</li>
<li><strong>6. One chord will not fit?</strong> In a minor key try the major V. In a major key try a seventh version (such as D7 for D) or the chord one whole step below home (F in the key of G).</li>
<li><strong>7. Play along</strong> with the recording, quietly, and trust your ear. A wrong chord sounds obviously sour; a right one disappears into the song.</li>
</ul>
<p>Work on one section at a time: verse first, then chorus. Songs repeat, so once you have one verse you usually have them all.</p>
<p>Your first song may take an evening. Your tenth will take ten minutes. This is the most rewarding skill in the whole course, so be patient with it.</p>`,
        },
        {
          type: "text",
          title: "Train your ear a few minutes at a time",
          html: `<p>The next three pages are ear checks, and this time the app hides the answer:</p>
<ul>
<li><strong>Major or minor:</strong> exactly what you did above, by ear alone.</li>
<li><strong>Which chord?</strong> One chord out of G, C, D and Em. This is working out a song in miniature.</li>
<li><strong>Which progression?</strong> Four chords in a row. Follow the bass note from chord to chord, as in the method.</li>
</ul>
<p>The full <a href="#/tools/ear">ear trainer</a> in Tools has the same games with more chords, plus "higher or lower" and intervals. Three minutes a day is far better than half an hour once a week. Ears learn by frequent, short exposure, like learning a language; your daily practice plan brings it round regularly.</p>
<p>And keep singing. Humming a note before you look for it on the guitar is not a beginner's crutch. It is how every good musician's ear works.</p>`,
        },
        {
          type: "drill",
          drill: "ear",
          mode: "major-minor",
          questions: 10,
          pass: 8,
          id: "l8-05-major-minor",
          title: "Ear check: major or minor?",
          intro: "One chord at a time. Bright and settled is major; darker and sadder is minor.",
        },
        {
          type: "drill",
          drill: "ear",
          mode: "chord-id",
          chords: ["G", "C", "D", "Em"],
          questions: 10,
          pass: 7,
          id: "l8-05-chord-id",
          title: "Ear check: G, C, D or E minor?",
          intro: "The four chords of the key of G. Listen for the lowest note of each chord, and for the one minor chord among them. Strum the chords on your own guitar to compare whenever you like.",
        },
        {
          type: "drill",
          drill: "ear",
          mode: "progression",
          questions: 8,
          pass: 5,
          id: "l8-05-progression",
          title: "Ear check: which progression?",
          intro: "Four chords in a row, as in a real song. Does it go straight to the tense V chord? Does it dip to the minor vi? Does it start on the minor chord? This one is hard; five out of eight passes.",
        },
        {
          type: "quiz",
          questions: [
            {
              q: "You know a song is in G major. Which chords should you try first when hunting for its chords?",
              options: ["G, C and D", "F, Bb and Eb", "Any barre chords", "E, A and B"],
              answer: 0,
              explain: "Start with the three pillars of the key: I, IV and V. In G those are G, C and D. Then try Em (vi) and Am (ii).",
            },
            {
              q: "In a recording, what does the bass usually play?",
              options: ["The melody", "The root note of each chord", "Random low notes", "Only the home note"],
              answer: 1,
              explain: "The bass mostly plays chord roots, so following it gives you the chord names.",
            },
            {
              q: "A phrase ends on a chord that feels unfinished and wants to return home. Which number is it most likely to be?",
              options: ["I", "IV", "V", "vi"],
              answer: 2,
              explain: "The V chord is the tension chord. It pulls strongly back to I.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l8-06",
      title: "Sixteenth-note strumming",
      summary: "Double the speed of your strumming hand and unlock the busy, driving grooves of acoustic pop and upbeat film songs.",
      minutes: 16,
      goals: [
        "Count sixteenth notes: 1 e and a",
        "Keep the hand moving down-up in sixteenths while leaving strums out",
        "Play three sixteenth-note patterns, including one with a muted backbeat",
      ],
      steps: [
        {
          type: "text",
          title: "Four strums per beat",
          html: `<p>With eighth notes your hand goes down and up once per beat. With <strong>sixteenth notes</strong> it goes down-up <em>twice</em> per beat: four strums for every click.</p>
<p>The counting adds two new syllables:</p>
<p><strong>1 e and a 2 e and a 3 e and a 4 e and a</strong> (say “one-ee-and-uh”)</p>
<p>The golden rule from Level 3 still holds, just twice as fast:</p>
<ul>
<li><strong>Down</strong> on every number and every “and”</li>
<li><strong>Up</strong> on every “e” and every “a”</li>
</ul>
<p>Your hand keeps swinging like a pendulum the whole time. To make a pattern you simply <strong>miss the strings</strong> on some swings. The hand never stops and never changes direction to suit the pattern. That constant motion is the entire secret.</p>
<p>Because everything is twice as fast, the tempo numbers in this lesson look low. Do not be fooled: 60 beats per minute in sixteenths is a busy hand.</p>`,
        },
        {
          type: "strum",
          pattern: SIXTEENTHS,
          beatsPerBar: 4,
          bpm: 56,
          tips: [
            "Say “1 e and a” aloud and strum every syllable.",
            "Make the movement small and loose, mostly from the wrist. Big arm swings cannot keep up.",
            "Hold the pick a little more lightly than usual so it gives against the strings.",
            "Up-strums only need to catch the top two or three strings.",
          ],
        },
        {
          type: "exercise",
          title: "All sixteen",
          instructions: "Every sixteenth note, down-up-down-up, on Em and then G. Keep it light and even. Count aloud: 1 e and a, 2 e and a…",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l8-06-all-sixteen",
            title: "All sixteen",
            bpm: 56,
            beatsPerBar: 4,
            kind: "chords",
            pattern: SIXTEENTHS,
            bars: ["Em", "Em", "G", "G"],
          },
        },
        {
          type: "text",
          title: "Pattern 1: the gallop",
          html: `<p>Leave out every “e” and you get a galloping rhythm:</p>
<p><strong>1</strong> (e) <strong>and a 2</strong> (e) <strong>and a</strong> … strummed <strong>down</strong>, miss, <strong>down, up</strong>.</p>
<p>It sounds like a horse: DUM, da-da DUM, da-da. Your hand still makes the up-swing on “e”. It just passes the strings without touching them.</p>`,
        },
        {
          type: "strum",
          pattern: GALLOP,
          beatsPerBar: 4,
          bpm: 60,
          tips: [
            "Count “1 … and a, 2 … and a”. The gap is a silent up-swing.",
            "Accent the down-strum on each number slightly to give it drive.",
          ],
        },
        {
          type: "exercise",
          title: "The gallop",
          instructions: "Em, C, G, D with the gallop, twice round. If your hand locks up, go back to strumming all sixteen for a bar and then start dropping the “e” again.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l8-06-gallop",
            title: "The gallop",
            bpm: 60,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: GALLOP,
            bars: ["Em", "C", "G", "D"],
          },
        },
        {
          type: "text",
          title: "Pattern 2: your old friend at double speed",
          html: `<p>Remember D-DU-UDU, the pattern from Level 3 that fits everything? Squeeze it into <strong>two beats</strong> instead of four, play it twice per bar, and it becomes one of the most useful sixteenth-note grooves there is:</p>
<p><strong>1</strong> (e) <strong>and a</strong> (2) <strong>e and a</strong>, and the same again for beats 3 and 4.</p>
<p>Strums: down, miss, down, up, miss, up, down, up. Your hand already knows this shape. It only has to learn to do it faster and smaller.</p>
<p>This groove is the engine of countless acoustic pop songs and upbeat, feel-good film numbers.</p>`,
        },
        {
          type: "strum",
          pattern: DOUBLE_TIME,
          beatsPerBar: 4,
          bpm: 60,
          tips: [
            "First play ordinary D-DU-UDU at 120, then think of that same motion as “two beats long” at 60. Nothing changes except how you count.",
            "The silent down-swing on beats 2 and 4 is the tricky spot. Keep the hand moving through it.",
          ],
        },
        {
          type: "exercise",
          title: "Double-time groove",
          instructions: "G, D, Em, C: the I–V–vi–IV progression with the double-time pattern, twice round. Chord changes come up quickly, so move your fretting hand during the last up-strum of each bar.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l8-06-double-time",
            title: "Double-time groove",
            bpm: 63,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: DOUBLE_TIME,
            bars: ["G", "D", "Em", "C"],
          },
        },
        {
          type: "text",
          title: "Pattern 3: add the backbeat slap",
          html: `<p>In Level 3 you learned the <strong>muted strum</strong>: a percussive “chk” made by relaxing the fretting hand or by landing the edge of the picking hand on the strings as you strum. Put one on beats <strong>2</strong> and <strong>4</strong> of the gallop and your guitar becomes a drum kit:</p>
<p><strong>1</strong> … <strong>and a CHK</strong> … <strong>and a 3</strong> … <strong>and a CHK</strong> … <strong>and a</strong></p>
<p>Beats 2 and 4 are where a drummer hits the snare, the <strong>backbeat</strong>. Putting your slap there makes people nod their heads. It is the sound of unplugged pop.</p>
<p>The app listens for the timing of the slap, not its tone, so focus on landing it exactly on the beat.</p>`,
        },
        {
          type: "strum",
          pattern: BACKBEAT,
          beatsPerBar: 4,
          bpm: 60,
          tips: [
            "The slap replaces the down-strum on beats 2 and 4. It is still a down movement.",
            "Let the chord ring again immediately on the “and” after the slap.",
            "If the slap is hard to do, start by simply strumming beats 2 and 4 louder. The feel is the same.",
          ],
        },
        {
          type: "exercise",
          title: "Unplugged groove",
          instructions: "Am, F, C, G with the backbeat pattern, twice round. Slap on 2 and 4. Stay relaxed: a tense arm cannot play sixteenths for long.",
          passAccuracy: 0.6,
          startMode: "tempo",
          chart: {
            id: "l8-06-unplugged",
            title: "Unplugged groove",
            bpm: 63,
            beatsPerBar: 4,
            repeat: 2,
            kind: "chords",
            pattern: BACKBEAT,
            bars: ["Am", "F", "C", "G"],
          },
        },
        {
          type: "quiz",
          questions: [
            {
              q: "In sixteenth-note strumming, which syllables are up-strums?",
              options: ["The numbers", "The “ands”", "The “e” and the “a”", "All of them"],
              answer: 2,
              explain: "Down on the numbers and the “ands”; up on “e” and “a”. The hand alternates on every sixteenth.",
            },
            {
              q: "A pattern leaves out a strum. What does your hand do at that moment?",
              options: [
                "Stops and waits",
                "Keeps swinging but misses the strings",
                "Changes direction early",
                "Rests on the strings",
              ],
              answer: 1,
              explain: "Constant motion is the secret of good rhythm. The hand keeps its down-up swing and simply does not touch the strings.",
            },
            {
              q: "Where does the backbeat slap go?",
              options: ["On beats 1 and 3", "On beats 2 and 4", "On every “and”", "Only on beat 4"],
              answer: 1,
              explain: "Beats 2 and 4 are where the snare drum hits in most pop and rock. Your muted strum imitates it.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l8-07",
      title: "Chart any song you love",
      summary: "Turn a song you have worked out into a playable chart in My Songs, so the app can scroll it, accompany you and listen to you, just like the built-in songs.",
      minutes: 15,
      goals: [
        "Understand how a song is laid out in sections and bars",
        "Know the steps for entering a song in My Songs",
        "Play through a complete verse-and-chorus chart",
      ],
      steps: [
        {
          type: "text",
          title: "Your own song library",
          html: `<p>The songs built into this app are traditional tunes and original pieces. The songs you actually dream of playing, the film songs you grew up with, the pop hits on your playlist, are yours to add.</p>
<p><strong>My Songs</strong> is a simple editor where you enter a song's chords bar by bar. The result is a chart that works exactly like a built-in one: the highway scrolls, the chord diagrams appear, the guide guitar strums along, and the microphone listens to you.</p>
<p>You now have every skill needed to fill it in: finding the key, working out the chords, choosing a strum. A chart you make for your own practice is a private notebook, just like writing chords above lyrics on paper.</p>`,
        },
        {
          type: "text",
          title: "How songs are built",
          html: `<p>Before charting, listen to the song once with a pen in your hand and write down its <strong>form</strong>: the order of its sections. You met these in Level 4:</p>
<ul>
<li><strong>Intro:</strong> a few bars before the singing starts, often the verse or chorus chords</li>
<li><strong>Verse:</strong> the story part; same chords each time, different words</li>
<li><strong>Chorus:</strong> the big, repeated, memorable part. In Hindi film songs this is the <em>mukhda</em>, and it often comes first</li>
<li><strong>Bridge or interlude:</strong> something different in the middle. Film songs usually have an instrumental interlude between the <em>antara</em> (verse) sections</li>
</ul>
<p>Then count the <strong>bars</strong> in each section: tap your foot and count “<strong>1</strong>-2-3-4, <strong>2</strong>-2-3-4, <strong>3</strong>-2-3-4…”. Sections are nearly always 4, 8 or 16 bars long. If you count 7, you probably missed one.</p>
<p>A whole song often boils down to something tiny, for example: “Verse: G Em C D, twice. Chorus: C G D Em, C G D D.” That is all you need to chart.</p>`,
        },
        {
          type: "text",
          title: "Entering it in My Songs",
          html: `<p>Open <a href="#/mysongs">My Songs</a> and create a new song. The quickest way in is <strong>Paste a chord sheet</strong>: type the song as you would on paper, chord names on a line above the words, with headings like Verse and Chorus, and the app turns it into sections and bars with the words kept. Or build it by hand:</p>
<ul>
<li><strong>Title:</strong> whatever helps you find it again.</li>
<li><strong>Time signature:</strong> 4/4 for most songs; 3/4 or 6/8 if it sways in threes.</li>
<li><strong>Tempo:</strong> open the <strong>Metronome</strong> tool, tap along with the recording using <strong>tap tempo</strong>, and copy the number. Then set your chart a little slower while you learn it.</li>
<li><strong>Capo:</strong> set it if you are using one. Enter the chord <em>shapes</em> you finger, just as in the built-in songs.</li>
<li><strong>Sections:</strong> add one for each part of the song (verse, chorus, bridge) and say how many times it is played. A section can have its own strum: a quiet verse and a busier chorus.</li>
<li><strong>Bars:</strong> add chords one bar at a time from the chord palette. If two chords share a bar, put both in that bar. Any chord name works, including ones outside the chord library: type it in the search box and the app builds a shape for it.</li>
<li><strong>Words:</strong> select a bar and type the words sung in it. They move along under the highway while you play.</li>
<li><strong>Strum pattern:</strong> pick one that matches the feel. When unsure, D-DU-UDU fits almost any 4/4 song, and plain down-strums always work for a first run.</li>
</ul>
<p>Put the sections in the order the song plays them: intro, verse, chorus, verse, chorus. If the song is in the wrong key for your voice, the editor can <strong>transpose</strong> it, or simply move your capo.</p>
<p>Finally, press play. Use <strong>Listen</strong> mode first to check it against your memory of the song, fix any bar that sounds wrong, then play along at 70% speed before going to full tempo.</p>`,
        },
        {
          type: "drill",
          drill: "chord-change",
          chords: ["G", "Em", "C", "D"],
          seconds: 60,
          target: 30,
        },
        {
          type: "exercise",
          title: "A finished chart: Monsoon Road",
          instructions: "This is what a charted song looks like: an 8-bar verse (G Em C D, twice) and an 8-bar chorus (C G D Em, C G D D), played verse, chorus. Follow the form in your head as you play: where does the chorus start?",
          passAccuracy: 0.7,
          startMode: "tempo",
          chart: {
            id: "l8-07-monsoon-road",
            title: "Monsoon Road",
            bpm: 88,
            beatsPerBar: 4,
            kind: "chords",
            pattern: EIGHTHS,
            bars: [
              "G", "Em", "C", "D", "G", "Em", "C", "D",
              "C", "G", "D", "Em", "C", "G", "D", { chord: "D", pattern: "D-D-D-DU" },
            ],
          },
        },
        {
          type: "text",
          title: "Tips from experience",
          html: `<ul>
<li><strong>Start with slow songs</strong> that have three or four chords. A ballad you love is the ideal first project.</li>
<li><strong>Simplify without guilt.</strong> If the recording uses a fancy chord you cannot find, use the plain major or minor from the family. It will sound right enough, and you can refine it later.</li>
<li><strong>The recording is your teacher.</strong> Play along with it quietly. When your chord disappears into the song, it is correct.</li>
<li><strong>Loop the hard part.</strong> If one change keeps tripping you, make a tiny two-bar chart of just that change and repeat it.</li>
<li><strong>Back up your work.</strong> My Songs can export your charts as text, and Settings can export all your data. Do it now and then, so a lost phone does not mean lost songs.</li>
</ul>
<p>Aim to chart one new song a month. In a year you will have a dozen songs that are truly yours, worked out by your own ears.</p>`,
        },
        {
          type: "quiz",
          questions: [
            {
              q: "You are charting a song and count 7 bars in the verse. What is the most likely explanation?",
              options: [
                "The song is unusual",
                "You miscounted; sections are nearly always 4, 8 or 16 bars",
                "The tempo is wrong",
                "It needs a capo",
              ],
              answer: 1,
              explain: "Odd-length sections exist but are rare. Count again, tapping your foot, and you will usually find the eighth bar.",
            },
            {
              q: "You play with a capo on fret 2 using G shapes. What should you enter in the chart?",
              options: [
                "The real sounding chords (A, E, F#m…) with capo 0",
                "The shapes you finger (G, D, Em…) with capo set to 2",
                "Nothing; capo songs cannot be charted",
                "Only the bass notes",
              ],
              answer: 1,
              explain: "Charts show the shapes your hand makes, with the capo position set separately, exactly like the built-in songs.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l8-08",
      title: "Looking after your guitar",
      summary: "Fresh strings and a little care make any guitar sound and feel better. Learn when and how to change steel strings, and how to protect the guitar from heat and humidity.",
      minutes: 15,
      goals: [
        "Know when strings need changing and which strings to buy",
        "Change a steel string correctly, bridge pin and all",
        "Protect the guitar from humidity, heat and knocks",
      ],
      steps: [
        {
          type: "text",
          title: "When to change strings",
          html: `<p>Strings wear out slowly, so you do not notice your guitar getting duller week by week. Then you fit a new set and it sounds like a different instrument: bright, loud, alive. Change them when:</p>
<ul>
<li>The sound has gone dull and “thuddy”</li>
<li>The guitar will not stay in tune, or sounds out of tune higher up the neck even when the open strings are right</li>
<li>The strings look dark or discoloured over the frets, or feel rough under your fingers</li>
<li>A string breaks (change the whole set, not just one)</li>
</ul>
<p>For a hobby player practising most days, that means roughly <strong>every two to three months</strong>. In a hot, humid climate, or if your hands sweat, sooner.</p>
<p><strong>What to buy:</strong> ask for <strong>acoustic steel strings</strong> (phosphor bronze or 80/20 bronze) in <strong>light</strong> gauge, often labelled 12–53. If fretting still feels like hard work, <strong>extra light</strong> (11–52 or 10–47) is noticeably kinder to the fingers, with a slightly thinner sound. Never fit steel strings to a classical (nylon-string) guitar, or nylon to yours.</p>
<p>Useful extras: a <strong>string winder</strong> (most have a notch for pulling bridge pins and some have a cutter built in) and a soft cloth.</p>`,
        },
        {
          type: "figure",
          figure: "restring",
          caption: "Fitting a new string: the ball end is held under the bridge by its pin, the string goes through the post with a hand's width of slack, it leaves the post on the inside of the headstock, and the wraps go downwards.",
        },
        {
          type: "text",
          title: "Changing a string, step by step",
          html: `<p>Change <strong>one string at a time</strong> the first few times. The neck stays under tension, and the neighbouring strings show you how the new one should look.</p>
<p><strong>Take the old string off</strong></p>
<ul>
<li>Turn the tuning peg to slacken the string until it is completely floppy. Never cut a string at full tension.</li>
<li>Unwind it from the post at the headstock.</li>
<li>At the bridge, push the slack string a little <em>down</em> into its hole. This frees the ball end from the pin. Then lift the <strong>bridge pin</strong> out with the notch on your winder, or lever it gently with a coin wrapped in cloth. Pull the string out.</li>
</ul>
<p><strong>Put the new string on</strong></p>
<ul>
<li>Drop the ball end about three centimetres into the hole. Put the pin back with its <strong>groove facing the soundhole</strong> so the string sits in the groove.</li>
<li>Now the important part: <strong>pull up gently on the string while pushing the pin down</strong>. You will feel the ball end slide up and lock against the underside of the bridge. If you skip this, the pin can fly out when you tune up.</li>
<li>Lay the string in its slot in the nut and thread the end through the hole in the tuning post. Pull it through, then give back about a hand's width of slack so there is enough to wind.</li>
<li>Wind so that the string runs <strong>up the middle of the headstock</strong> and wraps <strong>downwards</strong> on the post, each turn below the one before. On most acoustics (three pegs a side) that means the three bass strings wind anticlockwise and the three treble strings clockwise. Copy the neighbouring string if in doubt.</li>
<li>Aim for two or three neat turns on the thick strings and four or five on the thin ones.</li>
</ul>
<p><strong>Settle it in</strong></p>
<ul>
<li>Tune the string up to pitch with the tuner. Tune <em>up</em> to the note slowly; thin strings snap if you overshoot by a long way.</li>
<li><strong>Stretch it:</strong> hook a finger under the string around fret 12 and lift it gently two or three centimetres, moving along its length. It will go flat. Retune and repeat two or three times.</li>
<li>Clip the spare end close to the post and bend the stub down. Cut ends are sharp, so mind your fingers and your eyes.</li>
</ul>
<p>New strings keep stretching for a day or two, so expect to retune often at first. That is normal, not a fault.</p>`,
        },
        {
          type: "text",
          title: "Heat, humidity and everyday care",
          html: `<p>An acoustic guitar is thin wood under about 70 kilograms of string tension. It is tougher than it looks, but it has three enemies:</p>
<ul>
<li><strong>Heat.</strong> Never leave it in a parked car, in direct sun by a window, or next to a heater. Glue softens, and bridges have lifted clean off in a hot car.</li>
<li><strong>Humidity swings.</strong> Wood swells in damp air and shrinks in dry air. In the monsoon the top can swell and raise the strings; in a dry winter or a heavily air-conditioned room, wood can shrink until fret ends poke out or the top cracks. The guitar is happiest in the same comfort range you are: roughly 40 to 60 percent humidity.</li>
<li><strong>Knocks.</strong> Most damage happens when a guitar leaning on a wall falls over.</li>
</ul>
<p><strong>Simple habits that cover all three:</strong></p>
<ul>
<li>Keep the guitar in its <strong>case or gig bag</strong> when you are not playing for a few days, or on a proper <strong>stand</strong> away from windows, heaters and the direct blast of the air conditioner.</li>
<li>In the wet season, keep a couple of <strong>silica gel sachets</strong> in the case and swap them when they are saturated. In very dry conditions use a soundhole humidifier instead.</li>
<li><strong>Wipe the strings</strong> with a dry cloth after playing, pinching each one and running along its length. It takes ten seconds and can double their life.</li>
<li>Wash your hands before you play.</li>
<li>When you change strings, wipe the bare fretboard with a barely damp cloth and dry it. That is all the cleaning it needs.</li>
</ul>`,
        },
        {
          type: "text",
          title: "When the guitar is fighting you",
          html: `<p>If chords need a lot of force even though your technique is sound, the guitar itself may need adjusting. Check the <strong>action</strong>: the height of the strings above the frets. At fret 12, the gap under the thick E string should be roughly the thickness of two stacked coins (about 2.5 mm). Much more than that, and every barre chord is harder than it should be.</p>
<p>A <strong>setup</strong> by a guitar technician (lowering the action at the nut and saddle and adjusting the neck) costs about the same as a few sets of strings, and it can transform an inexpensive guitar. For a beginner who is struggling with barre chords, it is the best money you can spend. Do not attempt to adjust the metal rod inside the neck yourself until you have seen it done.</p>
<p>See a technician too if you notice: buzzing on particular frets, the bridge lifting at its back edge, a bulge in the top behind the bridge, or sharp fret ends along the neck.</p>
<p>Now tune up. Fresh strings or old, every session starts here.</p>`,
        },
        {
          type: "drill",
          drill: "tuner",
        },
        {
          type: "quiz",
          questions: [
            {
              q: "When you fit a new string at the bridge, what stops the pin from flying out as you tune up?",
              options: [
                "Pushing the pin in as hard as you can",
                "Pulling up on the string while seating the pin, so the ball end locks under the bridge",
                "Gluing the pin",
                "Winding the string the other way",
              ],
              answer: 1,
              explain: "The ball end must sit against the bridge plate inside the guitar, held by the side of the pin. Pulling the string up as you seat the pin puts it there.",
            },
            {
              q: "Which of these is the worst place to leave an acoustic guitar?",
              options: ["In its case under the bed", "On a stand in the living room", "In a parked car on a sunny day", "In a gig bag in a cupboard"],
              answer: 2,
              explain: "A hot car can soften the glue that holds the bridge and braces. Heat is the fastest way to ruin a guitar.",
            },
            {
              q: "Your new strings keep going flat on the first day. What is happening?",
              options: [
                "The tuning pegs are broken",
                "The strings are faulty",
                "New strings stretch; pre-stretch them and retune a few times",
                "The guitar needs a new nut",
              ],
              answer: 2,
              explain: "All new strings stretch as they settle. Gently pulling them and retuning speeds it up.",
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------------------------------------
    {
      id: "l8-09",
      title: "A practice life, and where to go next",
      summary: "You have finished the course. Here is how to keep improving for years on twenty minutes a day, and a map of where you can take your playing from here.",
      minutes: 15,
      goals: [
        "Build a short daily routine that you will actually keep",
        "Keep a repertoire of songs ready to play",
        "Choose a direction to explore next",
        "Play a graduation piece that uses skills from the whole course",
      ],
      steps: [
        {
          type: "text",
          title: "Look how far you have come",
          html: `<p>When you opened this app you could not name the parts of a guitar. Now you can:</p>
<ul>
<li>Tune up and play every common open chord, sevenths, sus and add chords, barre chords and power chords</li>
<li>Strum in 4/4, 3/4 and 6/8, in eighths and sixteenths, with muted strums and dynamics</li>
<li>Fingerpick arpeggios, a travis pattern and a solo piece</li>
<li>Play scales, licks and improvised solos over a backing</li>
<li>Find a song's key, work out its chords by ear, and chart it yourself</li>
</ul>
<p>That is a complete hobby guitarist. Everything from here is choosing what you enjoy and going deeper. This last lesson is about how to keep going, because <strong>the guitarists who get good are simply the ones who do not stop</strong>.</p>`,
        },
        {
          type: "text",
          title: "The twenty-minute routine",
          html: `<p>Little and often beats long and rare. Twenty focused minutes on most days will take you further than two hours every Sunday, because your hands and ears learn while you sleep between sessions.</p>
<p>A routine that works for years:</p>
<ul>
<li><strong>2 minutes: tune and warm up.</strong> The spider exercise or a slow scale. Get both hands talking to each other.</li>
<li><strong>5 minutes: one technical thing.</strong> A one-minute change drill on your weakest chord pair, a strumming pattern with the metronome, a barre chord, or ear training. One thing only.</li>
<li><strong>8 minutes: something new.</strong> The song you are currently learning or charting. Work on the hardest eight bars, slowly, not the bits you can already play.</li>
<li><strong>5 minutes: play for joy.</strong> Songs you know, or a jam over a backing track. No stopping, no correcting. This is the reason you bought a guitar.</li>
</ul>
<p>The <strong>Home</strong> screen builds a plan like this for you every day in 10, 20 or 30-minute sizes, and <strong>Progress</strong> keeps your streak. On a day with no time at all, pick the guitar up for two minutes and play one song. Keeping the habit alive matters more than what you play.</p>
<p><strong>Three rules for the hard days:</strong></p>
<ul>
<li>If something will not come, <strong>halve the speed</strong>. Slow and right builds skill; fast and wrong builds mistakes.</li>
<li><strong>Stop if it hurts.</strong> Tired fingertips are fine. Sharp or lasting pain in the wrist, thumb or forearm means rest, shake out, and check your posture.</li>
<li>Progress comes in steps, not a slope. Weeks of feeling stuck are usually followed by a sudden jump. Everyone gets this; keep turning up.</li>
</ul>`,
        },
        {
          type: "text",
          title: "Keep a repertoire",
          html: `<p>“Play us something!” is the moment many hobby guitarists dread, because they know fragments of fifty songs and the whole of none.</p>
<p>Fix that with a <strong>repertoire</strong>: a short written list of songs you can play from start to finish, from memory.</p>
<ul>
<li>Start with <strong>five</strong>: perhaps two you can sing along to, one fingerstyle piece, one upbeat strummer and one slow ballad.</li>
<li>Play each of them right through at least once a week. Songs fade if you do not visit them.</li>
<li>Add about one new song a month, and let an old one go if you are tired of it.</li>
<li><strong>Record yourself</strong> on your phone now and then. It is the most honest teacher you will ever have, and listening back after six months is hugely encouraging.</li>
</ul>
<p>And play <em>for</em> people and <em>with</em> people whenever you can: family after dinner, a friend who sings, a colleague with a cajon. Music is a social thing. Ten minutes of playing with another human teaches timing and listening in a way nothing else can.</p>`,
        },
        {
          type: "text",
          title: "Where to go next",
          html: `<p>Pick whichever of these excites you. There is no correct order.</p>
<ul>
<li><strong>More songs.</strong> The simplest path and a completely respectable one. Use My Songs, work them out by ear, and let each new song teach you its one new trick.</li>
<li><strong>Sing and play.</strong> Learn the strumming until it runs by itself, hum the tune over it, then add the words a line at a time.</li>
<li><strong>Deeper fingerstyle.</strong> The Level 6 solo piece already puts a melody on top of a thumb pattern. Arrange a simple tune yourself the same way: hold the chord, let the thumb play its root on the beat, and find the melody notes on strings 1 and 2. The single-note melodies in the Songs list are ready-made tunes to try it on.</li>
<li><strong>Further up the neck.</strong> Level 7 ends with pentatonic boxes 2 and 3 and the slide that joins them to box 1. The <a href="#/tools/scales">Scale explorer</a> draws any scale along the whole neck, and the <a href="#/tools/fretboard">Note finder</a> teaches the notes on strings 6 and 5 so every barre chord has a name.</li>
<li><strong>Richer harmony.</strong> The last lesson of Level 5 gives you seventh, minor-seventh and major-seventh shapes that move to any fret. Swap them into songs you know (a V chord for its seventh, a ii chord for its minor seventh) and listen to the gentle, jazz-flavoured colour of older film songs and bossa nova appear.</li>
<li><strong>Indian melodic playing.</strong> Pick a raga-based melody you love, find its notes on one string first to hear the slides, then move it across the strings. Your slide technique from Level 7 is the heart of it.</li>
<li><strong>Electric guitar.</strong> Everything you know transfers directly. The strings are lighter, bends become easy, and power chords suddenly sound enormous.</li>
</ul>
<p>Whatever you choose, the app stays useful: the <a href="#/tuner">tuner</a>, <a href="#/tools/metronome">metronome</a>, <a href="#/tools/ear">ear training</a>, <a href="#/tools/backing">backing band</a>, the <a href="#/chords">chord library</a>, the <a href="#/reference">Handbook</a> (which also covers playing standing with a strap), and every lesson, which you can revisit at any time.</p>`,
        },
        {
          type: "chord",
          chord: "Cadd9",
          tips: [
            "Your graduation piece opens with G moving to Cadd9, a C chord with a brighter, more open top.",
            "Fingers 2 and 1 take string 5 fret 3 and string 4 fret 2. Fingers 3 and 4 sit side by side on strings 2 and 1 at fret 3. The 3rd string stays open.",
            "Coming from G, fingers 2 and 1 keep their diagonal shape and each move one string towards the floor.",
          ],
          commonMistakes: [
            "Rebuilding the chord one finger at a time. Move fingers 2 and 1 together as a pair, then drop 3 and 4 together.",
            "Strumming the 6th string. Start from string 5.",
          ],
        },
        {
          type: "strum",
          pattern: DOUBLE_TIME,
          beatsPerBar: 4,
          bpm: 60,
          tips: [
            "This is the chorus groove of your graduation piece: the double-time pattern from the sixteenth-note lesson.",
            "The verse uses ordinary D-DU-UDU, so the chorus should feel like the song shifting up a gear.",
          ],
        },
        {
          type: "exercise",
          title: "Graduation piece: Full Circle",
          instructions: "A complete song. Intro: two bars of gentle down-strums. Verse: G, D, Em, C twice with D-DU-UDU. Chorus: Em, C, G, D then Em, C, D, Dsus4 to D with the sixteenth-note groove. Outro: Bm, C, D and one last ringing G. Play it like a performance.",
          passAccuracy: 0.65,
          startMode: "tempo",
          chart: {
            id: "l8-09-full-circle",
            title: "Full Circle",
            bpm: 66,
            beatsPerBar: 4,
            kind: "chords",
            pattern: EIGHTHS,
            bars: [
              ...withPattern("D---D---", ["G", "Cadd9"]),
              "G", "D", "Em", "C", "G", "D", "Em", "C",
              ...withPattern(DOUBLE_TIME, ["Em", "C", "G", "D", "Em", "C", "D"]),
              { chords: ["Dsus4", "D"], pattern: "D-D-D-DU" },
              ...withPattern(STEADY, ["Bm", "C", "D"]),
              { chord: "G", pattern: "D-------" },
            ],
          },
        },
        {
          type: "text",
          title: "One last thing",
          html: `<p>You set out to learn guitar as a hobby, and that is exactly what you now have: something to pick up after a long day, a way to play the songs you love, a skill that will keep growing for as long as you keep playing.</p>
<p>Nobody finishes learning the guitar. That is the best thing about it. There will always be another song, another sound, another small breakthrough waiting a few weeks ahead.</p>
<p>Keep your guitar where you can see it, tune it often, and play a little every day. Well done, and enjoy every minute of it.</p>`,
        },
      ],
    },
  ],
};
