// data/lessons/level4.js — Level 4: Colour chords, capo & song craft.
// Assumes levels 0–3: Em Am Dm E A D G C, E7 A7 D7 G7 C7 B7, eighth-note strumming, D-DU-UDU, 3/4, muted strums.
// Schema: docs/ARCHITECTURE.md → Content. Validated by tests/data.test.js.

const text = (title, html) => ({ type: 'text', title, html });
const figure = (name, caption, markers) => (markers ? { type: 'figure', figure: name, caption, markers } : { type: 'figure', figure: name, caption });
const chord = (name, tips, commonMistakes) => ({ type: 'chord', chord: name, tips, commonMistakes });
const strum = (pattern, bpm, tips, beatsPerBar = 4) => ({ type: 'strum', pattern, beatsPerBar, bpm, tips });
const exercise = (title, instructions, chart, passAccuracy = 0.7, startMode = 'tempo') => ({ type: 'exercise', title, instructions, chart, passAccuracy, startMode });
const changes = (chords, target, seconds = 60) => ({ type: 'drill', drill: 'chord-change', chords, seconds, target });
const quiz = (...questions) => ({ type: 'quiz', questions });
const ask = (q, options, answer, explain) => ({ q, options, answer, explain });
const song = (id, title, bpm, bars, pattern, extra = {}) => ({ id, title, bpm, beatsPerBar: 4, kind: 'chords', bars, pattern, ...extra });

const lessons = [
  // -------------------------------------------------------------------------------------------
  {
    id: 'l4-01',
    title: 'Soft colours: Fmaj7, Cmaj7, Am7 and Em7',
    summary: 'Four easy, beautiful chords that make simple progressions sound dreamy and modern, and your first step towards the F chord.',
    minutes: 15,
    goals: [
      'Play Cmaj7, Fmaj7, Am7 and Em7',
      'Hear the difference between a plain chord and its "colour" version',
      'Use Fmaj7 wherever a song asks for F',
    ],
    steps: [
      text('What is a colour chord?', `
        <p>Major and minor chords are the primary colours of music. <strong>Colour chords</strong> add or swap one note to create a shade in between: softer, dreamier, more open, more bittersweet.</p>
        <p>They have intimidating names &mdash; "major seventh", "minor seventh", "suspended", "add nine" &mdash; but on the guitar many of them are <em>easier</em> than the plain chords. Often you just lift a finger and let an open string ring.</p>
        <p>They are everywhere in acoustic pop and in modern film ballads, where the guitar shimmers gently behind the voice. This lesson covers four of the most useful.</p>`),
      chord('Cmaj7', [
        'Play C, then lift finger 1 so string 2 rings open. That is all.',
        'Finger 3 stays on string 5, fret 3 and finger 2 on string 4, fret 2.',
        'Strum from string 5. Listen for the sweet, slightly wistful sound.',
      ], [
        'Finger 2 leans on the open 3rd string and deadens it. Keep it arched.',
        'Strumming string 6. Rest your thumb tip against it, or simply aim from string 5.',
      ]),
      chord('Fmaj7', [
        'Finger 3 on string 4, fret 3. Finger 2 on string 3, fret 2. Finger 1 on string 2, fret 1. String 1 rings open.',
        'It is the top part of a C chord moved one string towards the floor, in a neat diagonal line.',
        'Strum only the thinnest four strings, from string 4.',
        'This chord can stand in for F in almost any song. Use it freely while your F is developing.',
      ], [
        'The open 1st string is muted by finger 1 lying too flat. Play on the fingertip and check string 1 alone.',
        'Hitting strings 6 and 5. The open A is not a disaster, but the low E clashes with this chord.',
      ]),
      text('The C to Fmaj7 change', `
        <p>These two chords are best friends. From C:</p>
        <ul>
          <li><strong>Finger 1 stays exactly where it is</strong> (string 2, fret 1). It is your anchor.</li>
          <li>Fingers 2 and 3 each move one string towards the floor, keeping their frets.</li>
        </ul>
        <p>Squeeze, check each string, release, go back. A dozen slow repetitions will set it.</p>`),
      changes(['C', 'Fmaj7'], 26),
      exercise('C and Fmaj7', 'Two bars each. Keep finger 1 anchored on string 2 the whole time.',
        song('l4-01-c-fmaj7', 'C and Fmaj7', 70, ['C', 'C', 'Fmaj7', 'Fmaj7'], 'D-DUD-DU', { repeat: 2 }), 0.7, 'tempo'),
      chord('Am7', [
        'Play Am, then lift finger 3 so string 3 rings open.',
        'Finger 2 on string 4, fret 2 and finger 1 on string 2, fret 1 remain.',
        'It looks like C without the finger on string 5. A lighter, airier A minor.',
      ], [
        'The open 3rd string is muted by finger 2. Stand it up on its tip.',
        'Lifting the wrong finger. Check against the diagram: the open string is string 3.',
      ]),
      chord('Em7', [
        'Play Em, then lift finger 3 so string 4 rings open. One finger remains: finger 2 on string 5, fret 2.',
        'Strum all six strings. It is possibly the easiest full chord on the guitar.',
        'A hazy, open version of E minor that suits gentle intros.',
      ], [
        'The single finger leans on string 4. Keep it upright so the open string sings.',
      ]),
      text('Hear the difference', `
        <p>Play each plain chord followed by its colour version: <strong>C &rarr; Cmaj7</strong>, <strong>Am &rarr; Am7</strong>, <strong>Em &rarr; Em7</strong>. Each time, one note slips down and the mood softens.</p>
        <p>When can you swap them? A good rule of thumb for gentle songs:</p>
        <ul>
          <li>Cmaj7 for C and Fmaj7 for F nearly always sound lovely.</li>
          <li>Am7 for Am and Em7 for Em work whenever you want a lighter feel.</li>
          <li>For rock or anything punchy, plain chords are stronger.</li>
        </ul>
        <p>Trust your ear. If it sounds good, it is good.</p>`),
      exercise('Plain, then coloured', 'Each plain chord melts into its colour chord. Slow down-strums; listen closely.',
        song('l4-01-plain-colour', 'Plain then coloured', 66, ['C', 'Cmaj7', 'Am', 'Am7', 'Em', 'Em7', 'Fmaj7', 'Fmaj7'], 'D-D-D-D-'), 0.7, 'wait'),
      quiz(
        ask('How do you turn C into Cmaj7?', ['Add the little finger', 'Lift finger 1 so string 2 rings open', 'Move everything up a fret', 'Strum all six strings'], 1,
          'Lifting finger 1 lets the open B string ring, which is the "major seventh" note of C.'),
        ask('Which finger stays put when changing between C and Fmaj7?', ['Finger 1 on string 2, fret 1', 'Finger 2', 'Finger 3', 'None'], 0,
          'Finger 1 is the anchor. Fingers 2 and 3 each move across one string.'),
        ask('A song asks for F and you cannot play it yet. What is a good substitute?', ['Fmaj7', 'E7', 'Dm', 'G7'], 0,
          'Fmaj7 shares its important notes with F and sounds lovely in its place, especially in gentle songs.'),
      ),
      exercise('Dreamy loop: First Light', 'An original, floating four-chord loop. Play softly and let everything ring.',
        song('l4-01-first-light', 'First Light', 72, ['Cmaj7', 'Am7', 'Fmaj7', 'G', 'Cmaj7', 'Em7', 'Fmaj7', 'G'], 'D-DU-UDU', { repeat: 2 }), 0.65, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l4-02',
    title: 'The F chord, the gentle way',
    summary: 'F stops more beginners than any other chord. Get there in small steps with the four-string "small barre" F.',
    minutes: 17,
    goals: [
      'Press two strings with one flattened fingertip (a small barre)',
      'Play the four-string F chord',
      'Change between C, F, G and Am in a real progression',
    ],
    steps: [
      text('Why F has a reputation', `
        <p>F is the first common chord with no open strings and the first that asks one finger to hold down more than one string. It sits right next to the nut, where the strings are stiffest. That combination is why it frustrates beginners.</p>
        <p>Here is the honest picture: <strong>nearly everybody takes two to four weeks to get a reliable F.</strong> It is not about strength; it is about your finger learning a precise position. A few minutes every day works far better than one long battle.</p>
        <p>We will climb to it in three steps:</p>
        <ul>
          <li><strong>Fmaj7</strong> &mdash; you already have it.</li>
          <li><strong>Small-barre F</strong> (four strings) &mdash; this lesson. It is a complete, real F chord used by professionals.</li>
          <li><strong>Full-barre F</strong> (six strings) &mdash; Level 5.</li>
        </ul>
        <p>Until your F rings, play Fmaj7 in songs and keep the music going.</p>`),
      text('The small barre', `
        <p>A <strong>barre</strong> (say "bar") is one finger pressing two or more strings at the same fret. The small barre covers just strings 1 and 2 at fret 1 with the pad of your first finger.</p>
        <p>Try it alone first:</p>
        <ul>
          <li>Lay the top joint of finger 1 flat across strings 1 and 2, right behind the first fret.</li>
          <li>Roll the finger very slightly towards the headstock, so you press with the slightly bony edge rather than the soft middle of the pad.</li>
          <li>Keep your thumb behind the neck, roughly opposite finger 1.</li>
          <li>Pick string 2, then string 1. Adjust until both ring.</li>
        </ul>
        <p>If string 1 buzzes, move the finger closer to the fret wire and lower your wrist a little. A small change of angle does more than squeezing harder.</p>`),
      exercise('Small barre check', 'Hold the two-string barre at fret 1. Pick string 2, then string 1, slowly. Both notes should ring clearly.',
        { id: 'l4-02-barre-check', title: 'Small barre check', bpm: 60, beatsPerBar: 4, kind: 'notes',
          notes: [[2, 1, 2], [1, 1, 2], [2, 1, 2], [1, 1, 2], [2, 1, 1], [1, 1, 1], [2, 1, 1], [1, 1, 1]] }, 0.7, 'wait'),
      chord('F', [
        'Start from Fmaj7. Now flatten finger 1 so it also covers string 1 at fret 1.',
        'Finger 1 barres strings 1 and 2 at fret 1. Finger 2 on string 3, fret 2. Finger 3 on string 4, fret 3.',
        'Strum only the thinnest four strings.',
        'Bring your elbow in towards your body; this rotates the hand and helps the barre finger lie flat.',
      ], [
        'String 1 is dead: the barre is not reaching it, or it sits in the crease of the finger joint. Slide the finger a millimetre or two until the string sits on flesh, not in the crease.',
        'String 2 or 3 is muted by a neighbouring finger lying down. Fingers 2 and 3 must stay arched even though finger 1 is flat.',
        'Squeezing with all your might. Pressure should be firm but brief; relax between attempts. Pain in the thumb muscle means you are over-gripping.',
      ]),
      text('A daily two-minute F routine', `
        <p>Do this once or twice a day and F will arrive on its own schedule:</p>
        <ul>
          <li>Form the chord slowly. Pick the four strings one at a time and notice which ring.</li>
          <li>Adjust <em>one</em> thing (finger angle, distance to the fret, wrist height). Pick again.</li>
          <li>Release completely, shake out the hand, and form it again. Ten repetitions.</li>
        </ul>
        <p>Stop when your hand is tired. A sore fingertip is fine; an aching thumb or wrist means rest.</p>
        <p>If your guitar's strings sit high above the fretboard near the nut, F is much harder than it should be. A capo at fret 1 or 2 makes the same shape noticeably easier while you learn (more on capos soon).</p>`),
      changes(['Fmaj7', 'F'], 20),
      exercise('C to F, slowly', 'Wait mode: the chart waits for you. Finger 1 stays on string 2 and simply flattens for F.',
        song('l4-02-c-f', 'C to F', 60, ['C', 'F', 'C', 'F'], 'D-D-D-D-', { repeat: 2 }), 0.65, 'wait'),
      changes(['C', 'F'], 18),
      exercise('C – Am – F – G', 'One of the great chord progressions, with real F. If F is not ringing yet, play it anyway and keep time.',
        song('l4-02-c-am-f-g', 'C Am F G', 68, ['C', 'Am', 'F', 'G'], 'D-DUD-DU', { repeat: 3 }), 0.65, 'tempo'),
      quiz(
        ask('What is a barre?', ['A chord with no thumb', 'One finger pressing two or more strings at the same fret', 'A way of muting strings', 'A type of strumming pattern'], 1,
          'A barre uses one finger, laid flat, to fret several strings at once.'),
        ask('Your small-barre F has a dead string 1. What should you try first?', ['Squeeze much harder', 'Adjust the finger position slightly so the string is not in a joint crease, and move closer to the fret', 'Use a thicker pick', 'Tune the string lower'], 1,
          'Position beats pressure. A tiny shift of the finger usually cures a dead string.'),
        ask('How long does a reliable F usually take to develop?', ['One practice session', 'A few weeks of short daily attempts', 'Several years', 'It needs unusually strong hands'], 1,
          'Two to four weeks of brief, regular practice is typical. Use Fmaj7 in songs meanwhile.'),
      ),
      exercise('Am – F – C – G', 'The same four chords in a different order give a completely different mood. Use the big pattern.',
        song('l4-02-am-f-c-g', 'Am F C G', 70, ['Am', 'F', 'C', 'G'], 'D-DU-UDU', { repeat: 3 }), 0.65, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l4-03',
    title: 'Sus chords: adding movement to one chord',
    summary: 'Suspended chords let you decorate D, A and E with one finger, creating those little melodic flickers you hear in acoustic pop and rock.',
    minutes: 15,
    goals: [
      'Play Dsus2, Dsus4, Asus2, Asus4 and Esus4',
      'Embellish a chord by moving one finger in rhythm',
      'Understand in plain terms what "suspended" means',
    ],
    steps: [
      text('What "sus" means', `
        <p>Remember that one note decides whether a chord is major or minor: the <strong>third</strong>. A <strong>suspended</strong> chord (written <strong>sus</strong>) takes the third away and replaces it with a neighbouring note:</p>
        <ul>
          <li><strong>sus4</strong> &mdash; the note just above the third. It sounds tense, as if it is hanging in the air waiting to fall.</li>
          <li><strong>sus2</strong> &mdash; the note just below. It sounds open, spacious and a little unresolved.</li>
        </ul>
        <p>Because the third is missing, a sus chord is neither major nor minor. It nearly always <strong>resolves</strong>: it moves back to the normal chord, and that fall is deeply satisfying.</p>
        <p>In practice, sus chords are decorations. Guitarists hold one chord for several bars and flick a finger on and off to keep it interesting.</p>`),
      chord('Dsus4', [
        'Hold D major and add your little finger on string 1, fret 3.',
        'Keep the D shape underneath. You will lift the little finger to return to D.',
        'Strum from string 4 as for D.',
      ], [
        'The little finger pulls the other fingers out of position. Hold D firmly first, then tap the little finger on and off.',
        'The little finger lands too far from the fret and buzzes. Reach for the far side of the fret space.',
      ]),
      chord('Dsus2', [
        'Hold D major and lift the finger from string 1 so it rings open.',
        'Keep the other two fingers exactly where they are.',
        'An open, airy sound that suits intros and endings.',
      ], [
        'The open 1st string is muted by the finger on string 2 leaning over. Keep that finger curled.',
      ]),
      text('The D family trick', `
        <p>Hold D. Now, in rhythm: add the little finger (Dsus4), lift it (D), lift the string-1 finger (Dsus2), put it back (D).</p>
        <p>You have just played one of the most recognisable sounds in acoustic guitar. Only the top string changes: fret 3, fret 2, open, fret 2. It makes a tiny melody on top of the chord.</p>`),
      exercise('D – Dsus4 – D – Dsus2', 'One bar each, twice round. Only one finger moves at a time.',
        song('l4-03-d-family', 'The D family', 72, ['D', 'Dsus4', 'D', 'Dsus2'], 'D-DUD-DU', { repeat: 2 }), 0.65, 'tempo'),
      chord('Asus4', [
        'Hold A major. The finger on string 2 moves up from fret 2 to fret 3 (or add your little finger at fret 3 if you prefer to keep A intact).',
        'Strum from string 5.',
        'Let it fall back to A to hear the resolution.',
      ], [
        'Neighbouring fingers get crowded and mute string 1. Keep the hand arched so the open top string rings.',
      ]),
      chord('Asus2', [
        'Hold A major and lift the finger from string 2 so it rings open.',
        'Two fingers remain, on strings 4 and 3 at fret 2 (the diagram shows fingers 2 and 3; keeping your A-chord fingers down works just as well). It is the Em shape moved one string towards the floor.',
        'A wide-open, modern sound.',
      ], [
        'The finger on string 3 touches the open 2nd string. Play on the fingertips.',
      ]),
      exercise('A – Asus4 – A – Asus2', 'The same idea on A. One bar each.',
        song('l4-03-a-family', 'The A family', 72, ['A', 'Asus4', 'A', 'Asus2'], 'D-DUD-DU', { repeat: 2 }), 0.65, 'tempo'),
      chord('Esus4', [
        'Hold E major and add your little finger on string 3, fret 2.',
        'Finger 1 can stay down at fret 1 underneath; the little finger note at fret 2 is the one that sounds.',
        'Strum all six strings, then lift the little finger to resolve to E.',
      ], [
        'The little finger lands on the wrong string. It shares fret 2 with the two fingers above it; aim for string 3.',
      ]),
      text('Changing inside the bar', `
        <p>Sus chords are most effective when they flick by quickly: two beats of the sus chord, two beats of the plain chord. With "down, down-up, down, down-up" the finger moves on beat 3.</p>
        <p>In real songs you will often see this at the end of a line, such as <strong>Dsus4 &rarr; D</strong> or <strong>Asus4 &rarr; A</strong>, as a way of saying "something is about to happen".</p>`),
      exercise('Quick resolutions', 'Each bar holds a sus4 chord for two beats, then its resolution for two beats.',
        song('l4-03-quick', 'Quick resolutions', 70, [['Dsus4', 'D'], ['Asus4', 'A'], ['Esus4', 'E'], ['Asus4', 'A']], 'D-DUD-DU', { repeat: 2 }), 0.6, 'tempo'),
      quiz(
        ask('What note does a sus chord replace?', ['The root', 'The third (the note that makes a chord major or minor)', 'The bass note', 'The open strings'], 1,
          'Suspended chords swap the third for the note just above (sus4) or just below (sus2).'),
        ask('How do you play Dsus4 from D?', ['Lift the finger on string 1', 'Add the little finger on string 1, fret 3', 'Move the whole shape up one fret', 'Add the open 5th string'], 1,
          'The little finger on string 1, fret 3 gives Dsus4. Lifting the string-1 finger entirely gives Dsus2.'),
        ask('What does a sus4 chord usually do next?', ['Resolve to the plain chord of the same letter', 'Move to a minor chord', 'Stop the song', 'Change key'], 0,
          'Dsus4 falls to D, Asus4 to A, Esus4 to E. That release of tension is the point.'),
      ),
      exercise('Mini-song: Open Sky', 'An original tune where sus chords decorate a simple D, A, G progression.',
        song('l4-03-open-sky', 'Open Sky', 76, ['D', 'Dsus4', 'A', 'Asus4', 'G', 'G', ['D', 'Dsus2'], 'D'], 'D-DU-UDU', { repeat: 2 }), 0.6, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l4-04',
    title: 'Cadd9 and slash chords: smooth joins between chords',
    summary: 'A rich chord that pairs perfectly with G, plus "slash chords" that make the bass line walk step by step.',
    minutes: 16,
    goals: [
      'Play Cadd9 and the four-finger G, and move smoothly between them',
      'Read slash-chord names like G/B and D/F#',
      'Play a descending bass line: C – G/B – Am and G – D/F# – Em',
    ],
    steps: [
      chord('Cadd9', [
        'Finger 2 on string 5, fret 3. Finger 1 on string 4, fret 2. Finger 3 on string 2, fret 3. Little finger on string 1, fret 3. String 3 rings open.',
        'Strum from string 5.',
        'It sounds like C with extra sparkle: fuller and more modern.',
      ], [
        'The open 3rd string is muted by finger 1 or finger 3. Keep both arched over it.',
        'The little finger collapses and buzzes. Place it on its tip, close to the fret.',
      ]),
      text('A second way to hold G', `
        <p>Your G so far has finger 3 on string 1 and leaves string 2 open. To glide between G and Cadd9 you need G's other common fingering, the <strong>four-finger G</strong> (players call it "rock G"):</p>
        <ul>
          <li>Fingers 2 and 1 stay where your G has them: string 6, fret 3 and string 5, fret 2.</li>
          <li>Finger 3 moves to <strong>string 2, fret 3</strong>.</li>
          <li>Finger 4 (the little finger) takes <strong>string 1, fret 3</strong>.</li>
        </ul>
        <p>It is the same chord with the same name; only the note on string 2 changes from an open B to a fretted D, which makes it sound a little stronger and more open. Both fingerings are worth keeping.</p>`),
      chord('G_rock', [
        'Start from your usual G. Move finger 3 across to string 2, fret 3 and add the little finger on string 1, fret 3.',
        'Fingers 3 and 4 sit side by side at fret 3 on the two thinnest strings. In this lesson they stay there through G, Cadd9 and Dsus4.',
        'Strum all six strings.',
      ], [
        'The little finger lies flat and buzzes. Stand it on its tip, close to the fret.',
        'Finger 1 leans on the open 4th string. Keep it arched.',
      ]),
      text('G and Cadd9 are neighbours', `
        <p>Hold the four-finger G and look at Cadd9 beside it. From G to Cadd9:</p>
        <ul>
          <li><strong>Fingers 3 and 4 do not move at all.</strong> String 2, fret 3 and string 1, fret 3 are in both chords. They are your anchors.</li>
          <li>Fingers 2 and 1 each hop <strong>one string towards the floor</strong>, staying at the same frets: finger 2 from string 6 to string 5, finger 1 from string 5 to string 4.</li>
        </ul>
        <p>Because the two highest notes never change, the chords blend into one another. That ringing, constant top is the signature sound of a great deal of acoustic pop and soft rock.</p>
        <p>If you start from your first G instead (finger 3 on string 1), the change still works, but finger 3 has to hop to string 2 while the little finger takes its place, so nothing stays down. Use the four-finger G whenever Cadd9 is next door.</p>
        <p>"add9" simply means a normal major chord with one extra note added, the ninth, which is the second note of the scale an octave up.</p>`),
      changes(['G_rock', 'Cadd9'], 28),
      exercise('G and Cadd9', 'Two bars each with the big pattern, holding the four-finger G. Fingers 3 and 4 stay planted; let the top strings ring through the change.',
        song('l4-04-g-cadd9', 'G and Cadd9', 74, ['G_rock', 'G_rock', 'Cadd9', 'Cadd9'], 'D-DU-UDU', { repeat: 2 }), 0.65, 'tempo'),
      exercise('G – Cadd9 – Dsus4 – D', 'A classic acoustic move. The little finger stays on string 1, fret 3 through G, Cadd9 and Dsus4, and lifts for the D at the end of the line.',
        song('l4-04-pop-four', 'Ringing top strings', 76, ['G_rock', 'Cadd9', 'G_rock', ['Dsus4', 'D']], 'D-DU-UDU', { repeat: 3 }), 0.65, 'tempo'),
      text('What is a slash chord?', `
        <p>A <strong>slash chord</strong> is written with two letters, like <strong>G/B</strong> or <strong>D/F#</strong>. Read it as "G over B":</p>
        <ul>
          <li>The letter <strong>before</strong> the slash is the chord.</li>
          <li>The letter <strong>after</strong> the slash is the lowest note to play, the bass note.</li>
        </ul>
        <p>Normally the lowest note of a chord is its own name-note: G in a G chord. A slash chord puts a different chord note at the bottom. The harmony is the same; the bass line changes.</p>
        <p>Why bother? Because it lets the bass <strong>walk in steps</strong> from one chord to the next. C, then B, then A in the bass sounds like a staircase, and your ear loves it. Listen for this in slow film songs and pop ballads; it is used constantly under the first lines of verses.</p>`),
      chord('G/B', [
        'Finger 1 on string 5, fret 2. That is the B bass note. Finger 3 on string 1, fret 3.',
        'Strings 4, 3 and 2 ring open. Do not play string 6.',
        'Think of it as a G chord with the lowest note removed.',
      ], [
        'Strumming string 6 by habit, which turns it back into ordinary G. Aim from string 5.',
        'Finger 1 leans on string 4 and mutes it. Keep it upright.',
      ]),
      exercise('The staircase down: C – G/B – Am', 'Listen to the lowest notes step down: C (string 5, fret 3), B (string 5, fret 2), A (string 5, open).',
        song('l4-04-staircase-c', 'C – G/B – Am', 66, ['C', 'G/B', 'Am', 'Am', 'C', 'G/B', 'Am', 'G'], 'D-DUD-DU'), 0.65, 'tempo'),
      chord('D/F#', [
        'Finger 1 on string 6, fret 2. That is the F# bass note. The usual D notes sit on top: string 3 fret 2, string 2 fret 3, string 1 fret 2.',
        'String 5 should be silent: let the underside of finger 1 touch it lightly. String 4 rings open.',
        'Many players instead keep the normal D shape and hook the thumb over the top of the neck to press string 6, fret 2. Try both; use whichever your hand prefers.',
      ], [
        'The re-fingered D shape on top feels unfamiliar and notes buzz. Build it slowly from the bass note upward.',
        'The open 5th string rings and muddies the chord. Let finger 1 lean back just enough to deaden it.',
      ]),
      exercise('The staircase down: G – D/F# – Em', 'The bass walks G (string 6, fret 3), F# (fret 2), E (open). Wait mode gives you time to place D/F#.',
        song('l4-04-staircase-g', 'G – D/F# – Em', 64, ['G', 'D/F#', 'Em', 'Em', 'G', 'D/F#', 'Em', 'C'], 'D-D-D-D-'), 0.6, 'wait'),
      quiz(
        ask('In the chord name "G/B", what does the B tell you?', ['Play a B chord after the G', 'B is the lowest (bass) note', 'Put a capo on fret 2', 'It is a B string exercise'], 1,
          'The letter after the slash is the bass note. G/B is a G chord with B at the bottom.'),
        ask('What is the bass movement in C – G/B – Am?', ['It jumps up', 'It steps down: C, B, A', 'It stays on C', 'It steps up: A, B, C'], 1,
          'The bass walks down one step at a time, joining the chords smoothly.'),
        ask('When moving from the four-finger G to Cadd9, what do fingers 1 and 2 do?', ['Lift off completely', 'Each move one string towards the floor at the same fret', 'Slide up two frets', 'Swap places'], 1,
          'They keep their frets and hop across one string each, while fingers 3 and 4 stay planted at fret 3.'),
      ),
      exercise('Mini-song: Slow Train Home', 'An original ballad using both staircases. Bring out beat 1 of each bar so the walking bass is heard.',
        song('l4-04-slow-train', 'Slow Train Home', 68, ['G', 'D/F#', 'Em', 'Cadd9', 'C', 'G/B', 'Am', 'D'], 'D-DUD-DU', { repeat: 2 }), 0.6, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l4-05',
    title: 'The capo and changing key',
    summary: 'A capo lets you play in any key with the chords you already know. Learn to fit a song to your voice and to work out what you are really playing.',
    minutes: 15,
    goals: [
      'Fit a capo correctly and keep the guitar in tune',
      'Work out the actual chord from a shape and a capo position',
      'Move a song to a different key by transposing its chords',
    ],
    steps: [
      text('What a capo does', `
        <p>A <strong>capo</strong> is a small clamp that presses all six strings down at one fret. In effect it moves the nut up the neck, so every "open" string is higher.</p>
        <p>The magic: <strong>you play exactly the same chord shapes, but everything sounds higher.</strong> With a capo at fret 2, a G shape sounds like A. No new chords to learn.</p>
        <p>Why use one?</p>
        <ul>
          <li><strong>To suit a voice.</strong> If a song is too low to sing comfortably, clamp on a capo and move up until it fits. This is the number one reason.</li>
          <li><strong>To avoid hard chords.</strong> A song in B flat is full of barre chords; with a capo at fret 3 you can play it with easy G shapes.</li>
          <li><strong>For the sound.</strong> Higher capo positions sound brighter and chimier, almost like a mandolin.</li>
        </ul>
        <p>Capos are standard equipment for singers and for anyone playing film songs at home, where the original keys are chosen for the singer, not the guitarist. A basic spring capo is inexpensive and worth buying now.</p>`),
      text('Fitting a capo properly', `
        <ul>
          <li>Place it <strong>just behind the fret wire</strong> (on the headstock side), as close as you can without sitting on top of the fret, exactly where a fingertip would go.</li>
          <li>Keep it straight, parallel to the fret.</li>
          <li>Use only as much pressure as needed for clean notes. Too much squeezes the strings sharp.</li>
          <li><strong>Check your tuning after putting it on.</strong> A capo often pulls strings slightly sharp. Open the tuner, and remember that with a capo at fret 2 the strings should read F#, B, E, A, C#, F#, each two frets above normal.</li>
          <li>Take it off when you finish playing; leaving it clamped wears the strings and frets.</li>
        </ul>
        <p>When a capo is on, we count frets <strong>from the capo</strong>. "Fret 1" means the first fret above it, and chord diagrams work exactly as before.</p>`),
      figure('capo', 'The capo sits straight across all six strings, just behind the fret wire: the same place a fingertip would press. In the middle of the fret it buzzes and pulls the strings sharp.'),
      { type: 'drill', drill: 'tuner' },
      text('Working out the real chord', `
        <p>Musical notes go up in steps of one fret (called a <strong>semitone</strong>). In order:</p>
        <p><strong>A &nbsp;A# &nbsp;B &nbsp;C &nbsp;C# &nbsp;D &nbsp;D# &nbsp;E &nbsp;F &nbsp;F# &nbsp;G &nbsp;G#</strong> &nbsp;and round again to A.</p>
        <p>Notice there is no sharp between <strong>B and C</strong> or between <strong>E and F</strong>. (A# is the same note as B flat, D# the same as E flat, and so on.)</p>
        <p>Each fret of capo moves every chord one step along that line. The chord type (minor, 7 and so on) stays the same.</p>
        <ul>
          <li>G shape, capo 2 &rarr; G, G#, <strong>A</strong></li>
          <li>Am shape, capo 3 &rarr; Am, A#m, Bm, <strong>Cm</strong></li>
          <li>C shape, capo 1 &rarr; <strong>C#</strong> (also called D flat)</li>
        </ul>
        <p>You do not have to do this in your head: the <strong>Capo &amp; transpose</strong> tool in Tools does it for you.</p>`),
      exercise('Same shapes, capo at fret 2', 'Put your capo on fret 2 and check the tuning. Play G, C, D shapes: the app listens for the real sounding chords, A, D and E.',
        song('l4-05-capo2', 'G shapes with capo 2', 72, ['G', 'C', 'G', 'D'], 'D-DUD-DU', { capo: 2, repeat: 2 }), 0.65, 'tempo'),
      exercise('Brighter still: capo at fret 4', 'Move the capo to fret 4 and retune if needed. The frets are closer together up here, so stretches feel easier. Notice the chiming sound.',
        song('l4-05-capo4', 'Shapes with capo 4', 76, ['C', 'Am', 'Fmaj7', 'G'], 'D-DU-UDU', { capo: 4, repeat: 2 }), 0.65, 'tempo'),
      quiz(
        ask('Where exactly should the capo sit?', ['On top of the fret wire', 'Just behind the fret wire, like a fingertip', 'Exactly halfway between two frets', 'Anywhere, it makes no difference'], 1,
          'Close behind the fret gives clean notes with the least pressure and the least tuning trouble.'),
        ask('You play a D shape with the capo on fret 2. What chord sounds?', ['D', 'C', 'E', 'F'], 2,
          'Two steps up from D: D, D#, E.'),
        ask('You play an Em shape with the capo on fret 1. What chord sounds?', ['Em', 'Fm', 'F#m', 'D#m'], 1,
          'There is no sharp between E and F, so one step above Em is Fm.'),
        ask('A song is in A (A, D, E). Which shapes and capo give the same sound?', ['G, C, D shapes with capo 2', 'G, C, D shapes with capo 5', 'C, F, G shapes with capo 2', 'E, A, B shapes with capo 2'], 0,
          'Move the chords down two steps (A to G, D to C, E to D) and put the capo up two frets.'),
      ),
      text('Transposing: moving a song to easier chords', `
        <p><strong>Transposing</strong> means shifting every chord in a song by the same number of steps. The song sounds the same, just higher or lower.</p>
        <p>Example: a song uses <strong>A, D, E and F#m</strong>, and you do not yet play F#m. Move everything <em>down</em> two steps along the note line:</p>
        <ul>
          <li>A &rarr; <strong>G</strong></li>
          <li>D &rarr; <strong>C</strong></li>
          <li>E &rarr; <strong>D</strong></li>
          <li>F#m &rarr; <strong>Em</strong></li>
        </ul>
        <p>Now it is all easy chords. If you want it to sound in the original key (to play along with a recording, say), put the capo on fret 2 to push everything back up those two steps.</p>
        <p>The rule: <strong>move the chords down by some number of steps and put the capo up by the same number.</strong></p>
        <p>And to suit your own voice, ignore the recording altogether. Sing the first line with the capo at different frets until one feels comfortable. That is your key.</p>`),
      exercise('A song in A, played with G shapes', 'These are the transposed chords from the example. With the capo on fret 2 they sound as A, D, E and F#m.',
        song('l4-05-transposed', 'Transposed with capo 2', 74, ['G', 'Em', 'C', 'D', 'G', 'Em', ['C', 'D'], 'G'], 'D-DU-UDU', { capo: 2 }), 0.65, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l4-06',
    title: 'How songs are built: forms and famous progressions',
    summary: 'Verses, choruses, bridges, and the handful of chord progressions behind a startling number of hit songs.',
    minutes: 18,
    goals: [
      'Recognise intro, verse, chorus and bridge',
      'Understand chord numbers (I, IV, V, vi) in the keys of G and C',
      'Play I–V–vi–IV, vi–IV–I–V and I–vi–IV–V from memory',
    ],
    steps: [
      text('The parts of a song', `
        <p>Most songs are built from a few repeating sections. Knowing them means you learn a three-minute song as four or five short chunks.</p>
        <ul>
          <li><strong>Intro</strong> &mdash; a short opening, often the verse or chorus chords without singing.</li>
          <li><strong>Verse</strong> &mdash; tells the story. The tune repeats; the words change each time. Usually played more gently.</li>
          <li><strong>Chorus</strong> &mdash; the big, memorable part. Same words and tune every time. Played stronger.</li>
          <li><strong>Bridge</strong> &mdash; a contrasting section, usually once, often after the second chorus. Different chords for a change of scene.</li>
          <li><strong>Outro</strong> &mdash; the ending.</li>
        </ul>
        <p>A very common Western pop layout is: intro, verse, chorus, verse, chorus, bridge, chorus.</p>
        <p>Hindi film songs often use a slightly different, equally regular layout: a catchy opening refrain (the <em>mukhda</em>), then verses (<em>antara</em>) that each lead back to that refrain, with instrumental interludes between. On guitar, you typically play one chord pattern for the refrain and another for the verses.</p>
        <p>Whatever the style: <strong>work out the sections first</strong>, then learn each one.</p>`),
      text('Chords by number', `
        <p>Every key has a family of chords that naturally sound good together. Musicians number them with Roman numerals so that a progression can be described once and played in any key.</p>
        <p>The four that matter most:</p>
        <ul>
          <li><strong>I</strong> ("one") &mdash; home.</li>
          <li><strong>IV</strong> ("four") &mdash; a step away; warm.</li>
          <li><strong>V</strong> ("five") &mdash; tension; wants to go home.</li>
          <li><strong>vi</strong> ("six", lower case because it is minor) &mdash; the sad relative of home.</li>
        </ul>
        <p>In your two most useful keys:</p>
        <ul>
          <li><strong>Key of G:</strong> I = G, &nbsp;IV = C, &nbsp;V = D, &nbsp;vi = Em</li>
          <li><strong>Key of C:</strong> I = C, &nbsp;IV = F, &nbsp;V = G, &nbsp;vi = Am</li>
        </ul>
        <p>You already know all eight of those chords. Level 8 explains where the numbers come from; for now, treat them as nicknames.</p>`),
      text('Progression 1: I – V – vi – IV', `
        <p><strong>G &ndash; D &ndash; Em &ndash; C</strong> (or <strong>C &ndash; G &ndash; Am &ndash; F</strong>).</p>
        <p>This is the famous "four-chord song" progression. An astonishing number of pop and rock hits from the last several decades use it for their chorus, and it shows up in plenty of film and indie songs too. It sounds bright, confident and uplifting.</p>`),
      exercise('I – V – vi – IV in G', 'G, D, Em, C. Four times round. Try to play it from memory by the third time.',
        song('l4-06-1564-g', 'I–V–vi–IV in G', 80, ['G', 'D', 'Em', 'C'], 'D-DU-UDU', { repeat: 4 }), 0.7, 'tempo'),
      exercise('I – V – vi – IV in C', 'The same progression in the key of C: C, G, Am, F. Use Fmaj7 if your F is still on its way.',
        song('l4-06-1564-c', 'I–V–vi–IV in C', 76, ['C', 'G', 'Am', 'F'], 'D-DU-UDU', { repeat: 3 }), 0.65, 'tempo'),
      text('Progression 2: vi – IV – I – V', `
        <p><strong>Em &ndash; C &ndash; G &ndash; D</strong> (or <strong>Am &ndash; F &ndash; C &ndash; G</strong>).</p>
        <p>The very same four chords, but starting on the minor one. Beginning on vi makes everything feel more emotional and dramatic. This is the sound of many power ballads, anthemic rock choruses and intense film songs.</p>
        <p>It is a nice lesson in itself: <strong>the order of chords matters as much as which chords you choose.</strong></p>`),
      exercise('vi – IV – I – V in G', 'Em, C, G, D. Start softly and build.',
        song('l4-06-6415-g', 'vi–IV–I–V in G', 80, ['Em', 'C', 'G', 'D'], 'D-DU-UDU', { repeat: 4 }), 0.7, 'tempo'),
      text('Progression 3: I – vi – IV – V', `
        <p><strong>G &ndash; Em &ndash; C &ndash; D</strong> (or <strong>C &ndash; Am &ndash; F &ndash; G</strong>).</p>
        <p>The "fifties" progression: the backbone of doo-wop and early rock and roll, and of countless sweet, nostalgic love songs since, including many golden-era film melodies. It ends on V, which swings you back round to I again and again.</p>`),
      exercise('I – vi – IV – V in C', 'C, Am, F, G with a gentle strum. Sway a little; it helps.',
        song('l4-06-1645-c', 'I–vi–IV–V in C', 76, ['C', 'Am', 'F', 'G'], 'D-DUD-DU', { repeat: 3 }), 0.65, 'tempo'),
      quiz(
        ask('Which section of a song usually has the same words and tune every time?', ['Verse', 'Chorus', 'Bridge', 'Intro'], 1,
          'The chorus is the repeated, memorable centre of the song.'),
        ask('In the key of G, what are I, IV and V?', ['G, C, D', 'G, Am, Bm', 'C, F, G', 'G, D, A'], 0,
          'I = G (home), IV = C, V = D. The vi chord is Em.'),
        ask('Which progression is G – D – Em – C?', ['I – vi – IV – V', 'vi – IV – I – V', 'I – V – vi – IV', 'I – IV – V – I'], 2,
          'G is I, D is V, Em is vi and C is IV.'),
        ask('What changes when you start the same four chords on Em instead of G?', ['Nothing at all', 'The mood: it sounds more emotional and dramatic', 'The key changes to C', 'The tempo doubles'], 1,
          'Starting on the minor vi chord gives the progression a darker, more intense character.'),
      ),
      text('Putting form and progressions together', `
        <p>Here is an original song, <strong>Half the Night</strong>, laid out like a real one:</p>
        <ul>
          <li><strong>Intro</strong> (2 bars): G, one long strum per bar.</li>
          <li><strong>Verse</strong> (8 bars): I &ndash; vi &ndash; IV &ndash; V twice, gentle strum.</li>
          <li><strong>Chorus</strong> (8 bars): I &ndash; V &ndash; vi &ndash; IV twice, big pattern.</li>
          <li><strong>Ending</strong> (1 bar): G, one strum, let it ring.</li>
        </ul>
        <p>Before you play, read through the chart in the player and spot where each section begins.</p>`),
      exercise('Song: Half the Night', 'Intro, verse, chorus, ending. Verse gentle, chorus strong.',
        song('l4-06-half-the-night', 'Half the Night', 80, [
          { chord: 'G', pattern: 'D-------' }, { chord: 'G', pattern: 'D-------' },
          { chord: 'G', pattern: 'D-DUD-DU' }, { chord: 'Em', pattern: 'D-DUD-DU' }, { chord: 'C', pattern: 'D-DUD-DU' }, { chord: 'D', pattern: 'D-DUD-DU' },
          { chord: 'G', pattern: 'D-DUD-DU' }, { chord: 'Em', pattern: 'D-DUD-DU' }, { chord: 'C', pattern: 'D-DUD-DU' }, { chord: 'D', pattern: 'D-D-D-DU' },
          'G', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C',
          { chord: 'G', pattern: 'D-------' },
        ], 'D-DU-UDU'), 0.7, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l4-07',
    title: 'The Hindi film ballad feel',
    summary: 'Two rhythms behind slow, romantic film songs: the rolling six-beat sway and the gentle galloping strum.',
    minutes: 18,
    goals: [
      'Count and strum a rolling 6/8 rhythm',
      'Play a relaxed sixteenth-note "gallop" at a slow tempo',
      'Accompany a minor-key ballad progression with feeling',
    ],
    steps: [
      text('What makes a ballad sound like a film ballad?', `
        <p>Slow romantic songs from Hindi cinema share a recognisable guitar feel, whichever decade they come from. Three ingredients:</p>
        <ul>
          <li><strong>A rolling or lilting rhythm</strong>, very often a six-beat sway (related to the traditional <em>dadra</em> rhythm) or a gentle 4/4 with a little gallop in it.</li>
          <li><strong>Minor keys and bittersweet changes</strong>: Am, Dm, Em, with brief visits to brighter chords such as C, G and F.</li>
          <li><strong>A soft touch</strong>: the guitar supports the voice. Light strums, bass notes brought out on the strong beats, plenty of ringing strings.</li>
        </ul>
        <p>This lesson gives you the two rhythms. Combined with the chords you know and a capo to match the singer, they will carry a huge part of the slow-song repertoire.</p>`),
      text('Six-eight time', `
        <p><strong>6/8 time</strong> has six quick counts in each bar, grouped as two sets of three:</p>
        <p><strong>1</strong> 2 3 <strong>4</strong> 5 6</p>
        <p>Accent the 1 and, a little less, the 4. The effect is a rocking motion: <em>ONE-and-a, TWO-and-a</em>. It differs from the 3/4 waltz, which has one strong beat per bar; 6/8 has two big pulses, each divided into three.</p>
        <p>In the player, the metronome clicks all six counts, so the tempo number looks high (120 or so) even though the music feels slow. Tap your foot only on 1 and 4 and you will feel the sway.</p>`),
      strum('D-D-D-D-D-D-', 120, [
        'Six down-strums per bar: count "1 2 3 4 5 6".',
        'Strong on 1 (aim at the bass strings), medium on 4, light on the others (thin strings only).',
        'Keep the strums small and relaxed; this rhythm should rock like a boat.',
      ], 6),
      exercise('Six-eight sway', 'Am, Dm, G, C. Six gentle down-strums in each bar, leaning on counts 1 and 4.',
        { id: 'l4-07-68-sway', title: 'Six-eight sway', bpm: 120, beatsPerBar: 6, kind: 'chords', bars: ['Am', 'Dm', 'G', 'C', 'Am', 'Dm', 'E7', 'Am'], pattern: 'D-D-D-D-D-D-' }, 0.7, 'tempo'),
      strum('D-D-DUD-D-DU', 116, [
        'Count "1, 2, 3-and, 4, 5, 6-and". A small up-strum is tucked in after counts 3 and 6.',
        'In words: "down, down, down-up, down, down, down-up".',
        'Those little up-strums push each half of the bar into the next. This is the classic slow six-eight ballad strum.',
      ], 6),
      exercise('Six-eight ballad strum', 'The same chords with the up-strums added. Stay light.',
        { id: 'l4-07-68-ballad', title: 'Six-eight ballad strum', bpm: 116, beatsPerBar: 6, kind: 'chords', bars: ['Am', 'Dm', 'G', 'C', 'Am', 'Dm', 'E7', 'Am'], pattern: 'D-D-DUD-D-DU' }, 0.65, 'tempo'),
      exercise('Ballad in six: Raat Ki Baarish', 'An original six-eight ballad ("night rain"). Sixteen bars; the E7 bars pull back to Am.',
        { id: 'l4-07-raat-ki-baarish', title: 'Raat Ki Baarish', bpm: 132, beatsPerBar: 6, kind: 'chords',
          bars: ['Am', 'Am', 'Dm', 'Dm', 'G', 'G', 'C', 'E7', 'Am', 'Am', 'Fmaj7', 'Fmaj7', 'Dm', 'E7', 'Am', { chord: 'Am', pattern: 'D-----------' }], pattern: 'D-D-DUD-D-DU' }, 0.65, 'tempo'),
      text('Sixteenth notes, gently', `
        <p>Back to 4/4. So far the smallest slice of a beat has been the eighth note ("1 &amp;"). Cut it in half again and you have <strong>sixteenth notes</strong>, four to a beat, counted:</p>
        <p><strong>1 e &amp; a &nbsp;2 e &amp; a &nbsp;3 e &amp; a &nbsp;4 e &amp; a</strong> &nbsp;(say "one-ee-and-uh").</p>
        <p>The pendulum now swings twice as often: <strong>down on the number and on the "&amp;", up on the "e" and the "a"</strong>. Because the hand moves twice as fast, sixteenth-note songs are played at slower tempos. You will not be going at breakneck speed.</p>
        <p>We will use only a few of the sixteen slots. The gentle ballad "gallop" is:</p>
        <p><strong>1 &nbsp;(e &amp; a) &nbsp;2 &nbsp;(e) &nbsp;&amp; &nbsp;a</strong> &nbsp;&rarr; &nbsp;<em>down ...... down, down-up</em></p>
        <p>A long strum, then a quick "da, da-da". Repeat that for beats 3 and 4.</p>`),
      strum('D---D-DUD---D-DU', 60, [
        'Sixteen slots per bar. Count "1 e & a 2 e & a 3 e & a 4 e & a" slowly.',
        'Strums land on: 1, then "2, &, a"; then 3, then "4, &, a".',
        'The hand keeps a small, quick down-up motion going all the time; most swings are ghosts.',
      ]),
      exercise('The gentle gallop', 'Am and Fmaj7, two bars each. Long strum on beats 1 and 3, the little gallop on beats 2 and 4.',
        song('l4-07-gallop', 'The gentle gallop', 60, ['Am', 'Am', 'Fmaj7', 'Fmaj7'], 'D---D-DUD---D-DU', { repeat: 2 }), 0.65, 'tempo'),
      text('Playing with expression', `
        <ul>
          <li><strong>Bass on the strong beats.</strong> On count 1, aim your strum at the lowest two or three strings of the chord; on the lighter strums, brush only the top three. This separation is most of the "professional" sound.</li>
          <li><strong>Breathe with the phrases.</strong> Slightly softer at the start of a line, slightly fuller towards its end.</li>
          <li><strong>Capo for the singer.</strong> These songs live or die by the vocal key. Try capo positions 1 to 5 with the same shapes until the tune sits comfortably.</li>
          <li><strong>Swap in colour chords.</strong> Am7 for Am, Cmaj7 for C, Fmaj7 for F. They suit this style perfectly.</li>
        </ul>`),
      quiz(
        ask('How are the six counts of 6/8 grouped?', ['Three groups of two', 'Two groups of three', 'One group of six with no accents', 'Four plus two'], 1,
          'Two groups of three: accents fall on counts 1 and 4, giving a rocking feel.'),
        ask('How do you count sixteenth notes?', ['1 & 2 & 3 & 4 &', '1 e & a 2 e & a ...', '1 2 3 4 5 6', '1 a 2 a 3 a 4 a'], 1,
          '"One-ee-and-uh": four evenly spaced syllables per beat.'),
        ask('In sixteenth-note strumming, which syllables are up-strums?', ['The numbers', 'The numbers and the "&"', 'The "e" and the "a"', 'Only the "a"'], 2,
          'Down on the number and the "&", up on the "e" and the "a". The pendulum just swings twice as often.'),
      ),
      exercise('Slow 4/4 ballad: Purani Galiyan', 'An original progression ("old lanes") in the gentle gallop. Em, C, G, D with a B7 turn at the end.',
        song('l4-07-purani-galiyan', 'Purani Galiyan', 63, ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B7'], 'D---D-DUD---D-DU', { repeat: 2 }), 0.65, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l4-08',
    title: 'Upbeat feels: dance numbers, pop and rock',
    summary: 'The 3-3-2 bounce behind upbeat film songs and modern pop, the driving all-down rock strum, and how to choose a strum for any song.',
    minutes: 18,
    goals: [
      'Feel and strum the 3-3-2 accent pattern',
      'Play driving eighth-note down-strums for rock',
      'Add a backbeat accent for pop',
      'Choose a sensible strumming pattern for a song you have never played',
    ],
    steps: [
      text('The 3-3-2 bounce', `
        <p>Count eight quick eighth notes, but group them <strong>3 + 3 + 2</strong> and clap the first of each group:</p>
        <p><strong>1</strong> 2 3 <strong>1</strong> 2 3 <strong>1</strong> 2 &nbsp;&nbsp;&rarr;&nbsp;&nbsp; in normal counting: <strong>1</strong> &amp; 2 <strong>&amp;</strong> 3 &amp; <strong>4</strong> &amp;</p>
        <p>That lopsided, skipping accent is one of the most infectious rhythms in the world. It is the bounce behind a great many upbeat Bollywood and Punjabi-flavoured dance numbers, where it echoes the dholak and dhol grooves, and it drives a huge amount of modern pop, Latin and electronic dance music.</p>
        <p>Clap it a few times while counting "1 &amp; 2 &amp; 3 &amp; 4 &amp;" aloud. The claps land on <strong>1</strong>, the <strong>"and" of 2</strong>, and <strong>4</strong>.</p>`),
      strum('D--U--D-', 84, [
        'Just the three accents. The pendulum keeps going: down on 1, up on the "and" of 2, down on 4.',
        'The middle accent is an UP-strum, because it falls on an "and". Make it as strong as the downs.',
        'Count aloud; this one is easy to rush.',
      ]),
      exercise('3-3-2: the bare accents', 'Am and G. Three strums per bar: down, up, down. Let each one ring.',
        song('l4-08-332-bare', '3-3-2 accents', 84, ['Am', 'Am', 'G', 'G'], 'D--U--D-', { repeat: 2 }), 0.65, 'tempo'),
      strum('D-DU-UD-', 84, [
        'Now fill in the gaps lightly: "DOWN, down-UP, up-DOWN".',
        'Play the three accents (1, "and" of 2, 4) louder and the other strums softer.',
        'Notice it is almost the big pattern from Level 3; the accents give it a completely different character.',
      ]),
      exercise('3-3-2: filled in', 'Am, G, F, E7: a fiery minor-key progression often heard in dance numbers. Accent 1, the "and" of 2, and 4.',
        song('l4-08-332-filled', '3-3-2 filled in', 88, ['Am', 'G', 'F', 'E7'], 'D-DU-UD-', { repeat: 3 }), 0.65, 'tempo'),
      exercise('Dance number: Dhol Wali Gali', 'An original upbeat tune ("the street of the dhol"). Add a muted "chk" feel if you like, but keep the accents strong.',
        song('l4-08-dhol-wali-gali', 'Dhol Wali Gali', 96, ['Em', 'Em', 'D', 'D', 'C', 'C', 'B7', 'B7', 'Em', 'D', 'C', 'B7', 'Em', 'D', ['C', 'B7'], { chord: 'Em', pattern: 'D--U--D-' }], 'D-DU-UD-'), 0.65, 'tempo'),
      text('The rock engine: all down-strums', `
        <p>For rock, punk and driving pop, guitarists often abandon the pendulum and play <strong>every eighth note as a down-strum</strong>: eight downs in a bar.</p>
        <p>Why? Down-strums hit the bass strings first and all sound alike, so the result is punchier, tighter and more aggressive than down-up strumming. It is harder work for the arm, and that effort is part of the sound.</p>
        <ul>
          <li>Use small, quick wrist movements; mostly the lower three or four strings.</li>
          <li>Accent beats 2 and 4 (the backbeat) by digging in slightly harder.</li>
          <li>Stay loose. If your forearm burns, you are tensing up; shake out and start again more slowly.</li>
        </ul>`),
      strum('DDDDDDDD', 96, [
        'Eight down-strums per bar. Count "1 & 2 & 3 & 4 &", and every syllable is a down.',
        'Small motion, mostly bass strings. Lean on 2 and 4.',
      ]),
      exercise('Rock eighths', 'A, D, E: the three-chord rock classic. All down-strums.',
        song('l4-08-rock-eighths', 'Rock eighths', 96, ['A', 'A', 'D', 'D', 'A', 'A', 'E', 'E'], 'DDDDDDDD'), 0.7, 'tempo'),
      strum('D-xUD-xU', 88, [
        'A pop groove with a built-in snare: "down, chk-up, down, chk-up".',
        'The muted strums on beats 2 and 4 are the backbeat.',
        'Works for almost any mid-tempo pop song.',
      ]),
      text('Choosing a strum for any song', `
        <p>Nobody gives you the strumming pattern for most songs. Here is how players work it out:</p>
        <ul>
          <li><strong>Find the pulse.</strong> Tap your foot to the song. Count: does it go in fours, in threes, or in a rocking six?</li>
          <li><strong>Start with down-strums on the beat.</strong> Just get the chords changing in the right places.</li>
          <li><strong>Listen to the drums or percussion.</strong> Where are the heavy hits? Put your accents there.</li>
          <li><strong>Pick from your toolbox:</strong>
            <ul>
              <li>Slow and tender, in four: "down, down-up" or the gentle gallop.</li>
              <li>Slow and swaying: the six-eight ballad strum or a waltz strum.</li>
              <li>Medium, easy-going: D-DU-UDU. It is rarely wrong.</li>
              <li>Bouncy and danceable: the 3-3-2 pattern.</li>
              <li>Driving and loud: all down-strums.</li>
            </ul>
          </li>
          <li><strong>Simplify without guilt.</strong> A steady simple strum always beats an unsteady clever one.</li>
        </ul>
        <p>You never need to copy the original exactly. A solo-guitar version is your own arrangement.</p>`),
      quiz(
        ask('In the 3-3-2 rhythm counted "1 & 2 & 3 & 4 &", where do the accents fall?', ['1, 2, 3', '1, the "and" of 2, and 4', '2 and 4', '1, 3 and the "and" of 4'], 1,
          'Groups of three, three and two eighth notes start on 1, on the "and" of 2, and on 4.'),
        ask('Why do rock players often use all down-strums?', ['It is easier on the arm', 'It sounds punchier and more even', 'Up-strums are not allowed in rock', 'It is quieter'], 1,
          'Down-strums all hit the bass strings first and sound alike, giving a tight, driving feel.'),
        ask('You are unsure which strum fits a medium-tempo song in four. What is a safe first choice?', ['The waltz strum', 'D-DU-UDU', 'The six-eight ballad strum', 'No strumming at all'], 1,
          'The big pattern fits a vast number of mid-tempo songs in 4/4.'),
      ),
      exercise('Pop backbeat', 'G, D, Em, C with a muted strum on 2 and 4.',
        song('l4-08-pop-backbeat', 'Pop backbeat', 88, ['G', 'D', 'Em', 'C'], 'D-xUD-xU', { repeat: 3 }), 0.65, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l4-09',
    title: 'Level piece: a whole song, start to finish',
    summary: 'Arrange and perform a complete original song with an intro, verses, choruses, a bridge and an ending, using colour chords, slash chords and a capo.',
    minutes: 20,
    goals: [
      'Learn a song section by section',
      'Change strumming pattern and volume between sections',
      'Play a complete three-minute arrangement without stopping',
    ],
    steps: [
      text('How to learn any song', `
        <p>This lesson is a rehearsal for how you will learn every song from now on. The method:</p>
        <ul>
          <li><strong>Map it.</strong> List the sections and the chords in each.</li>
          <li><strong>Check the chords.</strong> Any new or shaky ones? Drill those changes first.</li>
          <li><strong>Learn each section slowly</strong> with plain down-strums, then with its real strum.</li>
          <li><strong>Join the sections</strong>, paying special attention to the bar where one hands over to the next.</li>
          <li><strong>Play it through without stopping</strong>, mistakes and all. Performing is its own skill: keep going whatever happens.</li>
        </ul>
        <p>The song is an original called <strong>Kagaz Ke Sitare</strong> ("paper stars"). It is played with a <strong>capo on fret 2</strong>, which gives it a bright, shimmery sound.</p>`),
      text('The map', `
        <ul>
          <li><strong>Intro</strong> (4 bars): G, Cadd9, G, Dsus4 to D &mdash; gentle "down, down-up".</li>
          <li><strong>Verse</strong> (8 bars): G, D/F#, Em, Cadd9, then C, G/B, Am, D &mdash; both walking bass lines; gentle strum.</li>
          <li><strong>Chorus</strong> (8 bars): G, D, Em, C twice &mdash; the big pattern, stronger.</li>
          <li><strong>Bridge</strong> (4 bars): Am7, Cmaj7, Am7, D7 &mdash; quiet again; D7 winds up the tension.</li>
          <li><strong>Last chorus</strong> (8 bars) and a final ringing G.</li>
        </ul>
        <p>Put the capo on fret 2 now and check your tuning.</p>`),
      { type: 'drill', drill: 'tuner' },
      changes(['G', 'D/F#'], 18),
      exercise('Section 1: intro and verse', 'Capo 2. Gentle strum. Bring out the bass on beat 1 so the walking lines are heard.',
        song('l4-09-verse', 'Kagaz Ke Sitare: intro and verse', 72, [
          'G', 'Cadd9', 'G', ['Dsus4', 'D'],
          'G', 'D/F#', 'Em', 'Cadd9', 'C', 'G/B', 'Am', 'D',
        ], 'D-DUD-DU', { capo: 2 }), 0.65, 'tempo'),
      exercise('Section 2: chorus', 'Capo 2. The big pattern, noticeably stronger than the verse.',
        song('l4-09-chorus', 'Kagaz Ke Sitare: chorus', 76, ['G', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C'], 'D-DU-UDU', { capo: 2 }), 0.7, 'tempo'),
      exercise('Section 3: bridge into chorus', 'Capo 2. Four hushed bars, then D7 launches you back into the chorus. Practise that hand-over.',
        song('l4-09-bridge', 'Kagaz Ke Sitare: bridge', 76, [
          { chord: 'Am7', pattern: 'D-DUD-DU' }, { chord: 'Cmaj7', pattern: 'D-DUD-DU' }, { chord: 'Am7', pattern: 'D-DUD-DU' }, { chord: 'D7', pattern: 'D-D-D-DU' },
          'G', 'D', 'Em', 'C',
        ], 'D-DU-UDU', { capo: 2 }), 0.65, 'tempo'),
      text('What you can do now', `
        <p>Take a moment. You can now:</p>
        <ul>
          <li>play more than twenty-five chords, including colour chords and slash chords;</li>
          <li>strum in 4/4, 3/4 and 6/8 with half a dozen different feels;</li>
          <li>use a capo and move songs between keys;</li>
          <li>read a song's structure and perform it from start to finish.</li>
        </ul>
        <p>That is genuinely enough to accompany most songs people sing at home, at gatherings or round a fire. Visit the <strong>Songs</strong> library and the <strong>My Songs</strong> editor: this is the moment to start building your own repertoire.</p>
        <p>Level 5 tackles the last big physical hurdle, barre chords, and then opens the door to rock with power chords.</p>`),
      quiz(
        ask('What is the first step in learning a new song?', ['Play it at full speed', 'Map out its sections and chords', 'Memorise the strumming pattern', 'Learn the bridge'], 1,
          'Know the map first. A song is a handful of short sections, each learnable on its own.'),
        ask('You make a mistake in the middle of a full play-through. What do you do?', ['Stop and start again from the beginning', 'Keep the strumming hand going and rejoin at the next bar', 'Stop and repeat that bar five times', 'Speed up to make up the time'], 1,
          'In a play-through, never stop. Drill problem bars separately, before or after.'),
      ),
      text('Before the full run', `
        <ul>
          <li>Decide your volumes: intro and verse at a gentle level, choruses fuller, bridge the quietest, last chorus the biggest.</li>
          <li>If one change still trips you, give it one more minute on its own.</li>
          <li>Then play the whole thing. If you fumble, keep the strumming hand moving and rejoin at the next bar. Do not stop.</li>
        </ul>
        <p>It runs for about two and a half minutes. Sit comfortably, breathe, and enjoy it.</p>`),
      exercise('Full performance: Kagaz Ke Sitare', 'Capo 2. Intro, verse, chorus, verse, chorus, bridge, last chorus, ending. Keep going no matter what.',
        song('l4-09-kagaz-ke-sitare', 'Kagaz Ke Sitare', 76, [
          // intro
          { chord: 'G', pattern: 'D-DUD-DU' }, { chord: 'Cadd9', pattern: 'D-DUD-DU' }, { chord: 'G', pattern: 'D-DUD-DU' }, { chords: ['Dsus4', 'D'], pattern: 'D-DUD-DU' },
          // verse 1
          { chord: 'G', pattern: 'D-DUD-DU' }, { chord: 'D/F#', pattern: 'D-DUD-DU' }, { chord: 'Em', pattern: 'D-DUD-DU' }, { chord: 'Cadd9', pattern: 'D-DUD-DU' },
          { chord: 'C', pattern: 'D-DUD-DU' }, { chord: 'G/B', pattern: 'D-DUD-DU' }, { chord: 'Am', pattern: 'D-DUD-DU' }, { chord: 'D', pattern: 'D-D-D-DU' },
          // chorus 1
          'G', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C',
          // verse 2
          { chord: 'G', pattern: 'D-DUD-DU' }, { chord: 'D/F#', pattern: 'D-DUD-DU' }, { chord: 'Em', pattern: 'D-DUD-DU' }, { chord: 'Cadd9', pattern: 'D-DUD-DU' },
          { chord: 'C', pattern: 'D-DUD-DU' }, { chord: 'G/B', pattern: 'D-DUD-DU' }, { chord: 'Am', pattern: 'D-DUD-DU' }, { chord: 'D', pattern: 'D-D-D-DU' },
          // chorus 2
          'G', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C',
          // bridge
          { chord: 'Am7', pattern: 'D-DUD-DU' }, { chord: 'Cmaj7', pattern: 'D-DUD-DU' }, { chord: 'Am7', pattern: 'D-DUD-DU' }, { chord: 'D7', pattern: 'D-D-D-DU' },
          // last chorus
          'G', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C',
          // ending
          { chord: 'G', pattern: 'D-------' },
        ], 'D-DU-UDU', { capo: 2 }), 0.65, 'tempo'),
    ],
  },
];

export default {
  level: 4,
  title: 'Colour chords, capo & song craft',
  description: 'Major-seventh, minor-seventh, sus and add9 chords; the gentle route to F; slash chords and walking bass lines; the capo and changing key; song forms, famous progressions, and the strumming feels of Hindi film ballads, dance numbers, pop and rock.',
  lessons,
};
