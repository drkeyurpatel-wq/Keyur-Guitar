// data/lessons/level5.js — Level 5: Barre & power chords.
// Assumes levels 0–4: all open chords, small-barre F, colour and slash chords, capo, eighth/sixteenth strumming.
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
const melody = (id, title, bpm, notes, extra = {}) => ({ id, title, bpm, beatsPerBar: 4, kind: 'notes', notes, ...extra });

/** n eighth notes on one string/fret. */
const eighths = (string, fret, n) => Array.from({ length: n }, () => [string, fret, 0.5]);

const lessons = [
  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-01',
    title: 'How barre chords really work',
    summary: 'The mechanics of a full barre, built up safely: where the pressure comes from, how to position the finger, and how to train without hurting yourself.',
    minutes: 16,
    goals: [
      'Lay a first-finger barre across all six strings and make each note ring',
      'Use arm weight and position instead of a crushing grip',
      'Re-finger E major with fingers 2, 3 and 4, ready for the full F',
      'Know what realistic progress looks like',
    ],
    steps: [
      text('The truth about barre chords', `
        <p>A <strong>full barre chord</strong> uses your first finger as a movable nut, pressing all the strings at one fret, while the other fingers make a chord shape in front of it. Because nothing is open, the whole shape can slide to any fret. <strong>One shape gives you twelve chords.</strong></p>
        <p>They are the biggest physical hurdle on the guitar, so here is what to expect:</p>
        <ul>
          <li><strong>They will sound bad at first.</strong> Buzzes and dead strings for the first couple of weeks are completely normal.</li>
          <li><strong>Most adults need four to eight weeks</strong> of a few minutes a day before barre chords are dependable inside songs, and a few months before they are comfortable. On a steel-string acoustic they are harder than on an electric. This timetable is ordinary; it says nothing about your talent.</li>
          <li><strong>It is technique, not strength.</strong> People with small hands and slim fingers play perfect barres. Position and leverage do the work.</li>
        </ul>
        <p>Keep playing your songs with the small F, Fmaj7, capo tricks and open chords while this develops in the background. Barre practice is a side project, five minutes a day.</p>`),
      text('Five keys to a clean barre', `
        <ul>
          <li><strong>Close to the fret.</strong> Lay the finger right behind the fret wire, almost touching it. Further back needs much more force.</li>
          <li><strong>Use the bony edge.</strong> Roll the finger slightly onto the side nearest your thumb. The edge is firmer than the soft pad, and it keeps the strings out of the finger's creases.</li>
          <li><strong>Thumb low, behind the neck.</strong> Roughly opposite your first or second finger, pointing upward, not hooked over the top. This opens the hand.</li>
          <li><strong>Pull back with the arm.</strong> Let the weight of your arm draw the fingers gently into the fretboard, with your strumming forearm steadying the guitar body against you. The thumb is only a light counter-support. If the muscle at the base of your thumb aches, you are pinching.</li>
          <li><strong>Elbow in, wrist relaxed.</strong> Bring your elbow closer to your side. Keep the wrist as straight as is comfortable; a sharply bent wrist is the route to strain.</li>
        </ul>
        <p>And one more: <strong>the barre does not need to press every string.</strong> In most chord shapes other fingers cover the middle strings, so the barre only has to hold the lowest string and the top two or three.</p>`),
      figure('barre', 'Barre posture: the first finger lies straight across all six strings just behind the fret and is rolled slightly onto its bony edge; the thumb sits low behind the neck; the other fingers stay arched on their tips.'),
      text('Start in the middle of the neck', `
        <p>Fret 1 is the hardest place on the whole guitar to barre, because the strings are stiffest next to the nut. So we begin at <strong>fret 5</strong>, where the strings give more easily, and work back down.</p>
        <p>Lay your first finger across all six strings at fret 5. No other fingers. Pick each string slowly, from the thickest to the thinnest, and listen.</p>
        <ul>
          <li>A dead <strong>middle</strong> string usually sits in a finger crease: shift the finger a little higher or lower across the neck.</li>
          <li>A dead <strong>top</strong> string means the finger tip end is lifting: roll more onto the edge and bring the elbow in.</li>
          <li>Buzzing everywhere means you are too far from the fret.</li>
        </ul>
        <p>Squeeze only while you pick; relax between notes.</p>`),
      exercise('Barre test at fret 5', 'Hold a six-string barre at fret 5 with finger 1 only. Pick each string from 6 to 1. The chart waits for every note to ring.',
        melody('l5-01-barre-5', 'Barre test, fret 5', 60, [[6, 5, 2], [5, 5, 2], [4, 5, 2], [3, 5, 2], [2, 5, 2], [1, 5, 2]]), 0.7, 'wait'),
      exercise('Barre test at fret 3', 'The same test, two frets lower. A touch more pressure is needed here.',
        melody('l5-01-barre-3', 'Barre test, fret 3', 60, [[6, 3, 2], [5, 3, 2], [4, 3, 2], [3, 3, 2], [2, 3, 2], [1, 3, 2]]), 0.7, 'wait'),
      exercise('Barre test at fret 1', 'The hardest position. If several strings will not ring today, that is expected; come back to this test daily.',
        melody('l5-01-barre-1', 'Barre test, fret 1', 60, [[6, 1, 2], [5, 1, 2], [4, 1, 2], [3, 1, 2], [2, 1, 2], [1, 1, 2]]), 0.6, 'wait'),
      text('Training without injury', `
        <ul>
          <li><strong>Little and often.</strong> Three to five minutes of barre work, once or twice a day. Long sessions make things worse, not better.</li>
          <li><strong>Squeeze, check, release.</strong> Form the chord, strum once, let go completely and shake out. Ten repetitions. The release is as important as the squeeze.</li>
          <li><strong>Know good tired from bad pain.</strong> Tired hand muscles and a tender finger edge are fine. Sharp pain, tingling, or an ache in the wrist or thumb joint means stop for the day.</li>
          <li><strong>Check your guitar.</strong> If the strings sit high above the frets, barre chords can be nearly impossible. Test: put a capo on fret 1 and try the barre at fret 3. If it suddenly feels much easier, your guitar would benefit from a set-up at a guitar shop (it is inexpensive), and perhaps lighter strings, such as a "custom light" set.</li>
          <li><strong>Use the capo as a training aid.</strong> Practising barre shapes with a capo on fret 2 or 3 lowers the effort while your hand learns the position.</li>
        </ul>`),
      quiz(
        ask('Where should the barre finger sit?', ['In the middle between two frets', 'Right behind the fret wire, rolled slightly onto its bony edge', 'On top of the fret wire', 'As far from the fret as possible'], 1,
          'Close to the fret and slightly on the edge gives clean notes with the least pressure.'),
        ask('Where should most of the pressure for a barre come from?', ['Pinching hard with the thumb', 'The weight of the arm pulling the fingers gently into the neck', 'Pressing the guitar with your chin', 'The little finger'], 1,
          'Arm weight and good position do the work; the thumb is only a light support. A pinching grip tires the hand within seconds.'),
        ask('Why start barre practice at fret 5 instead of fret 1?', ['The frets are bigger there', 'The strings are easier to press down away from the nut', 'It sounds lower', 'Fret 1 is never used'], 1,
          'Near the nut the strings are stiffest. Mid-neck they give more easily, so you can learn the position first.'),
        ask('How long do most adults need before barre chords work reliably in songs?', ['One afternoon', 'Four to eight weeks of short daily practice', 'About five years', 'They never do on acoustic guitar'], 1,
          'A month or two of brief daily practice is typical. Keep playing songs with easier versions meanwhile.'),
      ),
      text('Free up your first finger', `
        <p>The full F chord is an <strong>E major shape</strong> with a barre behind it. But your first finger will be busy barring, so the E shape has to be made by fingers 2, 3 and 4.</p>
        <p>Practise that now on plain open E:</p>
        <ul>
          <li>Finger 3 on string 5, fret 2.</li>
          <li>Finger 4 (little finger) on string 4, fret 2.</li>
          <li>Finger 2 on string 3, fret 1.</li>
          <li>Finger 1 hovers in the air, just behind the nut, doing nothing.</li>
        </ul>
        <p>It feels odd for a day or two. Once it is familiar, the full F is simply this shape slid up one fret with the first finger laid down behind it.</p>`),
      exercise('E with fingers 2, 3 and 4', 'Play E major using only fingers 2, 3 and 4, keeping finger 1 free. Then change to Am (normal fingering) and back.',
        song('l5-01-e-refingered', 'E, re-fingered', 66, ['E', 'E', 'Am', 'Am', 'E', 'E', 'Am', 'E'], 'D-D-D-D-'), 0.7, 'wait'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-02',
    title: 'The full F chord',
    summary: 'Put the barre and the E shape together for the six-string F, then bring it into real progressions at your own pace.',
    minutes: 16,
    goals: [
      'Build the full barre F and find out which strings need work',
      'Change between C, F and G using the full F',
      'Know when to use the small F, the full F or Fmaj7',
    ],
    steps: [
      text('Building it', `
        <p>Take your time over this; do it sitting comfortably with the neck angled slightly upward.</p>
        <ul>
          <li>Make the re-fingered E shape from the last lesson (fingers 2, 3 and 4).</li>
          <li>Slide the whole shape up one fret: finger 3 to string 5, fret 3; finger 4 to string 4, fret 3; finger 2 to string 3, fret 2.</li>
          <li>Lay finger 1 across all six strings at fret 1, right behind the fret, rolled slightly onto its edge.</li>
          <li>Thumb low behind the neck, elbow in.</li>
        </ul>
        <p>Now pick the strings one by one. The barre itself only has to hold three of them: <strong>string 6, string 2 and string 1</strong>. The other fingers take care of the rest.</p>`),
      chord('F_barre', [
        'Finger 1 barres fret 1. Finger 3 on string 5, fret 3. Finger 4 on string 4, fret 3. Finger 2 on string 3, fret 2.',
        'Strum all six strings. The low F on string 6 gives this version its full, deep sound.',
        'Check strings one at a time. Fix one string per attempt, then release and rebuild.',
        'If it is not happening today, practise the same shape with a capo on fret 2 or 3 and move back down over the coming weeks.',
      ], [
        'Strings 1 and 2 are dead: the far end of the barre finger is lifting. Roll onto the finger edge and bring your elbow closer to your body.',
        'String 3 buzzes: finger 2 is too far from its fret or is being pulled flat. Keep it arched and close to fret 2.',
        'The thumb creeps up over the neck. Drop it back down behind; the hand cannot open properly otherwise.',
        'Holding the chord for a long time through gritted teeth. Short squeezes with full releases build the skill far faster.',
      ]),
      exercise('Full F, string by string', 'Hold the full F and pick every string from 6 to 1. The chart waits for each one, so you can adjust as you go.',
        melody('l5-02-f-strings', 'Full F, string by string', 60, [[6, 1, 2], [5, 3, 2], [4, 3, 2], [3, 2, 2], [2, 1, 2], [1, 1, 2]]), 0.65, 'wait'),
      text('Three versions of F, and when to use each', `
        <ul>
          <li><strong>Fmaj7</strong> (four strings, no barre) &mdash; soft and pretty. Ideal for gentle songs; not a compromise at all.</li>
          <li><strong>Small-barre F</strong> (four strings) &mdash; a true F, light and quick to grab. Many professionals use it most of the time on acoustic guitar.</li>
          <li><strong>Full-barre F</strong> (six strings) &mdash; the biggest sound, with a proper bass note. Best for strong strumming, and it is the shape that moves up the neck to make every other major chord.</li>
        </ul>
        <p>In a song, use whichever you can land in time. The listener hears "F" in all three cases.</p>`),
      exercise('E slides up to F', 'Play the re-fingered E, then slide up one fret and lay the barre down for F. Wait mode.',
        song('l5-02-e-f', 'E to full F', 60, ['E', 'F_barre', 'E', 'F_barre'], 'D-D-D-D-', { repeat: 2 }), 0.6, 'wait'),
      text('Changing to and from the full F', `
        <p>Do not place the barre first and then hunt for the other fingers. Aim to land the <strong>whole shape together</strong>, like pressing a stamp.</p>
        <p>From C to full F there is a guide: <strong>finger 3 stays on string 5, fret 3</strong>. Keep it down, swing the other fingers into place around it, and lay the barre.</p>
        <p>At first, give yourself an extra beat: leave the chord before a little early. As ever, it is better to arrive in time with a rough F than late with a perfect one.</p>`),
      changes(['C', 'F_barre'], 12),
      exercise('C – F – G – C, slowly', 'Down-strums, one bar each. Wait mode lets you take whatever time the F needs.',
        song('l5-02-c-f-g', 'C F G C', 60, ['C', 'F_barre', 'G', 'C'], 'D-D-D-D-', { repeat: 2 }), 0.6, 'wait'),
      quiz(
        ask('The full F chord is which open chord shape with a barre behind it?', ['A major', 'E major', 'D major', 'C major'], 1,
          'It is the E major shape moved up one fret, with the first finger acting as the nut.'),
        ask('Which strings does the barre finger itself actually need to hold in a full F?', ['All six equally', 'Strings 6, 2 and 1', 'Only string 6', 'Strings 5, 4 and 3'], 1,
          'Fingers 2, 3 and 4 fret strings 5, 4 and 3, so the barre only has to sound strings 6, 2 and 1.'),
        ask('Which finger can stay in place when changing from C to the full F?', ['Finger 1', 'Finger 2', 'Finger 3 on string 5, fret 3', 'Finger 4'], 2,
          'Finger 3 is on string 5, fret 3 in both chords. Use it as a guide.'),
      ),
      exercise('C – Am – F – G in time', 'A slow tempo with "down, down-up". Squeeze the F only while you strum it.',
        song('l5-02-c-am-f-g', 'C Am F G with full F', 63, ['C', 'Am', 'F_barre', 'G'], 'D-DUD-DU', { repeat: 3 }), 0.6, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-03',
    title: 'One shape, twelve chords: the E-shape barre',
    summary: 'Slide the F shape up the neck to play any major chord, lift one finger for any minor chord, and learn the note names that tell you where to stop.',
    minutes: 18,
    goals: [
      'Name the notes on string 6 up to fret 8',
      'Play F#m and Gm, and move the shape to other frets',
      'Use F#m in the key of A and Gm in the key of D minor',
    ],
    steps: [
      text('The shape that moves', `
        <p>Here is the reward for the work on F. Slide the full F shape up two frets, keeping everything locked in place, and strum: that is <strong>G</strong>. Two more frets: <strong>A</strong>. The same hand shape plays every major chord there is.</p>
        <p>The chord takes its name from the note under your barre on <strong>string 6</strong>. That note is the <strong>root</strong>. So to find any chord, you only need to know the notes along the thickest string.</p>`),
      figure('fretboard', 'Notes on string 6: the roots of E-shape barre chords. Fret 1 F, fret 3 G, fret 5 A, fret 7 B, fret 8 C. The frets in between are the sharps and flats.', [
        { string: 6, fret: 1, label: 'F' }, { string: 6, fret: 2, label: 'F#' }, { string: 6, fret: 3, label: 'G' }, { string: 6, fret: 4, label: 'G#' },
        { string: 6, fret: 5, label: 'A' }, { string: 6, fret: 6, label: 'Bb' }, { string: 6, fret: 7, label: 'B' }, { string: 6, fret: 8, label: 'C' },
      ]),
      text('Learning the sixth string', `
        <p>Memorise the "natural" notes first: <strong>open E, fret 1 F, fret 3 G, fret 5 A, fret 7 B, fret 8 C</strong>. The fret markers (dots) on your guitar at frets 3, 5 and 7 are exactly G, A and B.</p>
        <p>A <strong>sharp</strong> (#) is one fret higher; a <strong>flat</strong> (b) is one fret lower. So fret 2 is F sharp (also called G flat), fret 4 is G sharp (A flat), and fret 6 is A sharp (B flat).</p>
        <p>As you move up the neck, the frets get closer together and the strings get easier to press. Many people find the barre at frets 3 to 5 easier than F.</p>`),
      exercise('Roots on string 6', 'Play the natural notes along the thickest string and say each name aloud: E, F, G, A, B, C, and back down.',
        melody('l5-03-roots-6', 'Roots on string 6', 60, [[6, 0, 2], [6, 1, 2], [6, 3, 2], [6, 5, 2], [6, 7, 2], [6, 8, 2], [6, 7, 2], [6, 5, 2], [6, 3, 2], [6, 1, 2], [6, 0, 4]]), 0.7, 'wait'),
      text('From major to minor: lift one finger', `
        <p>Open E becomes E minor when you lift the first finger. The barre version works identically: from the major barre shape, <strong>lift finger 2</strong> and let the barre cover string 3.</p>
        <p>The minor shape is fingers 3 and 4 on strings 5 and 4, two frets above the barre, and nothing else. Fewer fingers, but the barre now has to hold string 3 as well, so you may need a small adjustment of the finger to get that string ringing.</p>
        <ul>
          <li>Barre at fret 2: <strong>F#m</strong> (F sharp minor)</li>
          <li>Barre at fret 3: <strong>Gm</strong></li>
          <li>Barre at fret 4: <strong>G#m</strong></li>
        </ul>`),
      chord('F#m', [
        'Finger 1 barres all six strings at fret 2. Finger 3 on string 5, fret 4. Finger 4 on string 4, fret 4.',
        'It is the Em shape with a barre behind it.',
        'Strum all six. Check string 3 on its own: it is held only by the barre.',
        'F#m is the sad chord (the vi) in the key of A, and appears in the keys of D and E too, so it is one of the most useful barre chords to own.',
      ], [
        'String 3 is dead because it sits in the crease of the finger joint. Move the barre finger a few millimetres up or down across the neck until it rings.',
        'Fingers 3 and 4 land on fret 3 instead of fret 4. They sit two frets above the barre.',
      ]),
      text('A lighter option: F#m7', `
        <p>If the little finger makes the chord too tense, take it off. With only finger 3 added to the barre you get <strong>F#m7</strong>, a softer relative that can replace F#m in most gentle songs. It is a legitimate, good-sounding stepping stone, and you can find it in the chord library.</p>`),
      changes(['A', 'F#m'], 14),
      exercise('A – F#m – D – E', 'The "fifties" progression (I – vi – IV – V) in the key of A. One barre chord, three old friends.',
        song('l5-03-a-fsm-d-e', 'A F#m D E', 66, ['A', 'F#m', 'D', 'E'], 'D-DUD-DU', { repeat: 3 }), 0.6, 'tempo'),
      chord('Gm', [
        'Exactly the F#m shape, one fret higher: barre at fret 3, fingers 3 and 4 at fret 5.',
        'The root is G, on string 6 at fret 3, under your barre.',
        'Gm belongs with Dm: it is a key chord in D minor ballads.',
      ], [
        'Sliding up but letting the shape fall apart. Keep light contact with the strings and move the whole hand as one unit.',
        'Pressing during the slide. Release the pressure, slide, then squeeze.',
      ]),
      exercise('Dm – Gm – A7 – Dm', 'A deeply melancholy progression in D minor, the mood of many classic slow film songs. Dm and A7 are open; Gm is your barre.',
        song('l5-03-dm-gm-a7', 'Dm Gm A7 Dm', 63, ['Dm', 'Gm', 'A7', 'Dm'], 'D-DUD-DU', { repeat: 3 }), 0.6, 'tempo'),
      quiz(
        ask('You play the E-shape major barre with the barre at fret 3. Which chord is it?', ['F', 'G', 'A', 'B'], 1,
          'The root on string 6 at fret 3 is G.'),
        ask('How do you change an E-shape major barre chord into minor?', ['Lift finger 2 so the barre covers string 3', 'Add another finger', 'Move up one fret', 'Take the barre off'], 0,
          'Just like E to Em: remove the one finger that sits a fret above the barre on string 3.'),
        ask('Where is the E-shape barre for B minor?', ['Fret 2', 'Fret 5', 'Fret 7', 'Fret 8'], 2,
          'B is at fret 7 on string 6. (There is an easier B minor lower down the neck, coming in the next lesson.)'),
        ask('What note is on string 6 at fret 5?', ['G', 'A', 'B', 'C'], 1,
          'Fret 5 on string 6 is A, the same note as the open 5th string.'),
      ),
      exercise('Sliding the minor shape', 'F#m for two bars, slide up one fret to Gm for two bars, and back. Relax the grip while you slide.',
        song('l5-03-slide', 'F#m and Gm', 60, ['F#m', 'F#m', 'Gm', 'Gm'], 'D-D-D-D-', { repeat: 2 }), 0.6, 'wait'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-04',
    title: 'The A-shape barre: B minor and friends',
    summary: 'A second movable shape with its root on string 5. Learn Bm, one of the most needed chords in guitar music, then slide it to Cm and C#m.',
    minutes: 17,
    goals: [
      'Play B minor as a five-string barre',
      'Name the notes on string 5 up to fret 7',
      'Use Bm in the keys of D and G',
    ],
    steps: [
      text('Why a second shape?', `
        <p>With the E shape alone you could play every chord, but you would be leaping up and down the neck. A second movable shape, based on <strong>open A minor and A major</strong>, has its root on <strong>string 5</strong>. Between the two shapes, any chord is always within a few frets of where your hand already is.</p>
        <p>We begin with the minor version, because it is the easier of the two and because <strong>B minor</strong> is everywhere: it is the sad chord (vi) in the key of D, and it belongs to the keys of G and A as well. A vast number of songs in guitar-friendly keys call for it.</p>`),
      text('Building B minor', `
        <p>Think "A minor, moved up two frets, with a barre where the nut used to be".</p>
        <ul>
          <li>Finger 1 barres strings 5 to 1 at <strong>fret 2</strong>. String 6 is not played; let the tip of finger 1 touch it lightly to keep it quiet.</li>
          <li>Finger 2 on string 2, fret 3.</li>
          <li>Finger 3 on string 4, fret 4.</li>
          <li>Finger 4 on string 3, fret 4.</li>
        </ul>
        <p>The barre itself really only has to hold two strings: <strong>string 5</strong> (the root) and <strong>string 1</strong>. That makes this shape more forgiving than the full F.</p>`),
      chord('Bm', [
        'Barre fret 2 from string 5 to string 1. Fingers 2, 3 and 4 make an Am shape two frets up.',
        'Strum from string 5. The tip of the barre finger mutes string 6.',
        'Pick strings 5 and 1 on their own: those are the two the barre must sound.',
        'A lighter option while you build up: leave the little finger off to play Bm7 (in the chord library), which works in most gentle songs.',
      ], [
        'String 1 is dead: the base of the barre finger is not pressing. Bring your elbow in and pull the hand slightly downward.',
        'The low E string booms underneath. Mute it with the fingertip of the barre, or start your strum from string 5.',
        'The three fingers bunch together and buzz. Place them as an Am shape first, then add the barre.',
      ]),
      exercise('Bm, string by string', 'Hold Bm and pick strings 5 to 1, one at a time.',
        melody('l5-04-bm-strings', 'Bm, string by string', 60, [[5, 2, 2], [4, 4, 2], [3, 4, 2], [2, 3, 2], [1, 2, 2], [5, 2, 2]]), 0.65, 'wait'),
      text('Changes that involve Bm', `
        <ul>
          <li><strong>D to Bm:</strong> both chords contain the note on string 2, fret 3. In D finger 3 holds it; in Bm finger 2 takes it over. Aim for that spot first and build the rest of the shape around it.</li>
          <li><strong>G to Bm and A to Bm:</strong> no shared fingers, so form the whole shape in the air and land it together.</li>
          <li><strong>Bm to A:</strong> a relief change. Let the hand relax completely on the open chord; those rests are how you last a whole song.</li>
        </ul>`),
      changes(['D', 'Bm'], 14),
      exercise('D – A – Bm – G', 'The four-chord progression (I – V – vi – IV) in the key of D. Slow and steady.',
        song('l5-04-d-a-bm-g', 'D A Bm G', 66, ['D', 'A', 'Bm', 'G'], 'D-DUD-DU', { repeat: 3 }), 0.6, 'tempo'),
      exercise('G – D – Em – Bm – C – G – Am – D', 'Bm in the key of G, inside a longer, descending-feeling progression.',
        song('l5-04-in-g', 'Bm in the key of G', 68, ['G', 'D', 'Em', 'Bm', 'C', 'G', 'Am', 'D'], 'D-DUD-DU', { repeat: 2 }), 0.6, 'tempo'),
      figure('fretboard', 'Notes on string 5: the roots of A-shape barre chords. Fret 1 Bb, fret 2 B, fret 3 C, fret 4 C#, fret 5 D, fret 7 E.', [
        { string: 5, fret: 1, label: 'Bb' }, { string: 5, fret: 2, label: 'B' }, { string: 5, fret: 3, label: 'C' }, { string: 5, fret: 4, label: 'C#' },
        { string: 5, fret: 5, label: 'D' }, { string: 5, fret: 6, label: 'Eb' }, { string: 5, fret: 7, label: 'E' },
      ]),
      text('Sliding the shape', `
        <p>The root of this shape is under your barre on <strong>string 5</strong>. Natural notes on that string: <strong>open A, fret 2 B, fret 3 C, fret 5 D, fret 7 E</strong>.</p>
        <ul>
          <li>Barre at fret 2: <strong>Bm</strong></li>
          <li>Barre at fret 3: <strong>Cm</strong></li>
          <li>Barre at fret 4: <strong>C#m</strong> (the vi chord in the key of E)</li>
          <li>Barre at fret 5: Dm, the same chord as your open Dm, in a darker, tighter voice</li>
        </ul>`),
      chord('C#m', [
        'The Bm shape moved up two frets: barre at fret 4 from string 5, finger 2 on string 2 at fret 5, fingers 3 and 4 on strings 4 and 3 at fret 6.',
        'The frets are closer together here, so the shape feels more compact than Bm.',
        'C#m is the sad chord (the vi) in the key of E, and it also belongs to the key of A.',
      ], [
        'Stopping one fret short and playing Cm. Check the root: string 5, fret 4.',
        'The open low E string ringing underneath. Mute it with the tip of the barre finger.',
      ]),
      exercise('Roots on string 5', 'Play the natural notes along string 5 and name them: A, B, C, D, E, and back.',
        melody('l5-04-roots-5', 'Roots on string 5', 60, [[5, 0, 2], [5, 2, 2], [5, 3, 2], [5, 5, 2], [5, 7, 2], [5, 5, 2], [5, 3, 2], [5, 2, 2], [5, 0, 4]]), 0.7, 'wait'),
      quiz(
        ask('Which string holds the root of an A-shape barre chord?', ['String 6', 'String 5', 'String 4', 'String 1'], 1,
          'A-shape chords take their name from the note under the barre on string 5.'),
        ask('At which fret is the barre for B minor (A-minor shape)?', ['Fret 1', 'Fret 2', 'Fret 3', 'Fret 4'], 1,
          'B is on string 5 at fret 2.'),
        ask('What happens to string 6 in the Bm barre chord?', ['It rings open', 'It is muted and not strummed', 'It is fretted at fret 2 and must ring', 'It is tuned down'], 1,
          'The chord starts from string 5. Touch string 6 with the tip of the barre finger to keep it silent.'),
        ask('You slide the Bm shape up so the barre is at fret 3. Which chord is it?', ['Bbm', 'Cm', 'C#m', 'Dm'], 1,
          'Fret 3 on string 5 is C, so the chord is C minor.'),
      ),
      exercise('E – C#m – A – B7', 'The key of E, with C#m as the A-shape minor barre at fret 4 and your old friend B7.',
        song('l5-04-e-csm', 'E C#m A B7', 66, ['E', 'C#m', 'A', 'B7'], 'D-DUD-DU', { repeat: 3 }), 0.6, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-05',
    title: 'B and B flat: the A-shape major barre, and honest shortcuts',
    summary: 'The toughest of the common barre shapes, two ways to finger it, and the easier substitutes working guitarists actually use.',
    minutes: 16,
    goals: [
      'Play the A-shape major barre for B and Bb in at least one fingering',
      'Use Bb in the key of F and B in the key of E',
      'Choose a sensible substitute when a barre chord is out of reach',
    ],
    steps: [
      text('The awkward one', `
        <p>The A-shape <strong>major</strong> barre takes open A major and puts a barre behind it. Three notes must be squeezed into one fret, two frets above the barre, and that makes it the most awkward of the four standard barre shapes. Many experienced players never get the top string to ring in it, and it does not matter.</p>
        <p>There are two fingerings. Try both and keep the one your hand likes.</p>
        <ul>
          <li><strong>Three fingers:</strong> barre with finger 1, then fingers 2, 3 and 4 in a row on strings 4, 3 and 2, two frets above. Tidy, but crowded.</li>
          <li><strong>Double barre:</strong> barre with finger 1, then flatten finger 3 across strings 4, 3 and 2, two frets above. String 1 is usually muted by the underside of finger 3. Quicker to grab; the top note is simply left out.</li>
        </ul>
        <p>Either way, <strong>strings 5, 4, 3 and 2 are the chord.</strong> If those four ring, you have a perfectly good B or B flat.</p>`),
      chord('B', [
        'Barre fret 2 from string 5. Fingers 2, 3 and 4 sit on strings 4, 3 and 2 at fret 4 (or flatten finger 3 across all three).',
        'Strum strings 5 to 2. A ringing string 1 is a bonus, not a requirement.',
        'Mute string 6 with the tip of finger 1.',
        'B is the V chord in the key of E. In many songs B7, which you already know, does the same job more easily.',
      ], [
        'Trying to force string 1 to ring and losing the rest of the chord. Let it go; four strings are enough.',
        'With the flattened third finger, the top knuckle will not bend back far enough and string 2 is muted. Press with the pad nearer the tip and angle the finger slightly.',
        'The fingers sit too far from the fret because of crowding. Push the whole group towards fret 4.',
      ]),
      exercise('E – A – B, slowly', 'The three main chords of the key of E, with a real B. Wait mode.',
        song('l5-05-e-a-b', 'E A B', 60, ['E', 'A', 'B', 'E'], 'D-D-D-D-', { repeat: 2 }), 0.6, 'wait'),
      chord('Bb', [
        'The same shape one fret lower: barre at fret 1, the three notes at fret 3.',
        'Being next to the nut, it needs a firmer barre than B. Keep the finger right behind fret 1.',
        'Bb (B flat) is the IV chord in the key of F and turns up whenever songs are written for brass or for certain vocal ranges.',
      ], [
        'String 5 buzzes: at fret 1 the barre needs to be close to the fret wire, with the thumb low behind the neck.',
        'Tension creeping into the shoulder. Drop your shoulder and breathe before each attempt.',
      ]),
      exercise('F – Bb – C – F', 'The key of F. Use your small F or the full F, whichever you prefer, then the Bb barre.',
        song('l5-05-f-bb-c', 'F Bb C F', 60, ['F', 'Bb', 'C', 'F'], 'D-D-D-D-', { repeat: 2 }), 0.6, 'wait'),
      text('Honest shortcuts', `
        <p>Being a musician means making music now, with the hands you have today. These substitutes are used by professionals all the time:</p>
        <ul>
          <li><strong>Use the capo.</strong> A song in B flat (Bb, Eb, F) becomes G, C, D shapes with a capo on fret 3. A song in B becomes A shapes with a capo on fret 2, or G shapes with a capo on fret 4. This is nearly always the best answer on acoustic guitar.</li>
          <li><strong>Swap in a seventh.</strong> B7 for B when it leads to E. It often sounds even better.</li>
          <li><strong>Use the lighter relatives.</strong> Bm7 for Bm, F#m7 for F#m, Fmaj7 for F in gentle songs.</li>
          <li><strong>Play fewer strings.</strong> The top three or four strings of any barre chord are a complete small chord. Strum just those.</li>
          <li><strong>Use a power chord.</strong> In rock and loud pop, a two-note power chord (coming up next) replaces any major or minor chord.</li>
        </ul>
        <p>Keep nudging the full shapes forward in your five daily minutes, but never let a barre chord stop you playing a song.</p>`),
      exercise('Twelve-bar blues in E with B', 'The blues in E again, this time with plain E, A and the B barre. Swap in B7 if your hand needs a rest.',
        song('l5-05-blues-e-b', 'Blues in E with B', 72, ['E', 'E', 'E', 'E', 'A', 'A', 'E', 'E', 'B', 'A', 'E', 'B'], 'D-DUD-DU'), 0.6, 'tempo'),
      quiz(
        ask('In the A-shape major barre, which strings matter most?', ['Only string 1', 'Strings 5, 4, 3 and 2', 'Only string 6', 'All six equally'], 1,
          'Those four strings contain the whole chord. String 1 is optional and string 6 is muted.'),
        ask('A song is in B flat with the chords Bb, Eb and F. What is the easiest approach on acoustic guitar?', ['Play all three as barre chords', 'Capo on fret 3 and play G, C and D shapes', 'Tune the guitar down', 'Skip the song'], 1,
          'Three frets below Bb is G, so G, C and D shapes with a capo on fret 3 sound as Bb, Eb and F.'),
        ask('What is "pulsing" a barre chord?', ['Shaking the guitar', 'Squeezing only as each strum sounds and relaxing in between', 'Sliding quickly between frets', 'Hitting the strings harder'], 1,
          'Brief pressure with relaxation between strums is the secret of barre-chord stamina.'),
      ),
      text('Lasting a whole song', `
        <p>Songs full of barre chords are an endurance event at first. What helps:</p>
        <ul>
          <li><strong>Release between strums.</strong> You only need pressure at the instant the pick hits. In gaps and on muted strums, relax the grip while keeping the shape. This "pulsing" is how professionals play barre chords for hours.</li>
          <li><strong>Rest on the open chords.</strong> Whenever an open chord comes round, consciously soften the hand.</li>
          <li><strong>Mix voicings.</strong> Alternate the full shape with a lighter version or the top four strings.</li>
          <li><strong>Build gradually.</strong> One barre-heavy song per session to start with. Stamina arrives over weeks, the way it does with walking or running.</li>
          <li><strong>Stop at the first cramp.</strong> Shake out, stretch the fingers gently back, and return later.</li>
        </ul>`),
      exercise('Endurance builder', 'Open chords alternate with barre chords so your hand gets a rest every other bar. Pulse the grip: squeeze on each strum, soften between.',
        song('l5-05-endurance', 'Endurance builder', 66, ['G', 'Bm', 'C', 'F_barre', 'Em', 'Bm', 'C', 'D'], 'D-DUD-DU', { repeat: 2 }), 0.6, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-06',
    title: 'Power chords',
    summary: 'Two-note chords that are easy to hold, easy to move, and the foundation of rock guitar.',
    minutes: 16,
    goals: [
      'Play open power chords E5, A5 and D5',
      'Play movable power chords with roots on strings 6 and 5',
      'Keep unused strings silent',
      'Play a rock progression with power chords',
    ],
    steps: [
      text('What is a power chord?', `
        <p>A <strong>power chord</strong> contains just two different notes: the <strong>root</strong> and the note called the <strong>fifth</strong>, often with the root repeated an octave higher. It is written with a 5: E5, A5, G5.</p>
        <p>It has no third, the note that makes a chord major or minor. So a power chord is <strong>neither major nor minor</strong>, and it can stand in for either. Its sound is lean, strong and clear, which is why it became the basic building block of rock, punk, grunge and metal, and of the heavier moments in film and pop songs.</p>
        <p>Good news after all that barre work: power chords need only two or three fingers, no barre, and very little stretch. And they slide around the neck even more easily than barre chords.</p>
        <p>They were born on distorted electric guitars, but they sound punchy and percussive on an acoustic too.</p>`),
      chord('E5', [
        'Finger 1 on string 5, fret 2. Finger 2 on string 4, fret 2. String 6 rings open.',
        'Play ONLY strings 6, 5 and 4. Small, controlled down-strums.',
        'Let your fretting fingers lean back slightly so they touch string 3 and keep it quiet.',
      ], [
        'Strumming all six strings out of habit, which turns it into a full E minor sound. Keep the strum short.',
        'Open strings 3, 2 and 1 ringing along. Mute them with the underside of your fretting fingers or stop the pick early.',
      ]),
      chord('A5', [
        'The same shape one string over: open string 5, then strings 4 and 3 at fret 2.',
        'Play only strings 5, 4 and 3. Rest your thumb tip against string 6 to mute it.',
      ], [
        'Hitting the low E string. Aim the pick at string 5.',
      ]),
      chord('D5', [
        'Open string 4, string 3 at fret 2, string 2 at fret 3.',
        'Play only strings 4, 3 and 2.',
        'It is a D chord without the top string.',
      ], [
        'Letting string 1 ring open, which changes the sound. Stop the strum after string 2, or let finger 3 lean on string 1.',
      ]),
      strum('DDDDDDDD', 92, [
        'Rock rhythm: eight down-strums per bar, small and tight.',
        'Only two or three strings are involved, so the motion comes mostly from the wrist.',
      ]),
      exercise('Open power chords', 'E5, A5, D5, A5 in driving eighth-note down-strums. Keep the strums short so only the right strings sound.',
        song('l5-06-open-power', 'Open power chords', 92, ['E5', 'E5', 'A5', 'A5', 'D5', 'D5', 'A5', 'A5'], 'DDDDDDDD'), 0.6, 'tempo'),
      text('The movable power chord', `
        <p>Now the shape that goes anywhere:</p>
        <ul>
          <li><strong>Finger 1</strong> on the root note, on string 6.</li>
          <li><strong>Finger 3</strong> on string 5, <strong>two frets higher</strong>.</li>
          <li><strong>Finger 4</strong> on string 4, at the same fret as finger 3 (optional; it thickens the sound).</li>
        </ul>
        <p>It is the bottom three strings of the E-shape barre chord, without the barre. Finger 1 presses only string 6 with its tip, then lies lightly across all the other strings <strong>to mute them</strong>. That muting is essential: you can then strum freely and only the power chord sounds.</p>
        <p>The chord is named after the note under finger 1, and you already know those notes on string 6: fret 1 <strong>F5</strong>, fret 3 <strong>G5</strong>, fret 5 A5, fret 7 B5.</p>
        <p>Move the whole shape across one string, so that finger 1 is on <strong>string 5</strong>, and the same thing works with the string-5 roots: fret 2 <strong>B5</strong>, fret 3 <strong>C5</strong>, fret 5 D5. Here the tip of finger 1 should also nudge string 6 to mute it.</p>`),
      chord('G5', [
        'Finger 1 on string 6, fret 3. Finger 3 on string 5, fret 5. Finger 4 on string 4, fret 5.',
        'Finger 1 lies gently across strings 3, 2 and 1 to mute them. It presses only string 6.',
        'Strum with confidence: if the muting is right, only three strings sound.',
      ], [
        'The stretch from fret 3 to fret 5 feels wide. Drop the thumb lower behind the neck and let the fingers fan out.',
        'Pressing down with the whole first finger like a barre. It should touch the upper strings, not fret them.',
      ]),
      chord('C5', [
        'Finger 1 on string 5, fret 3. Finger 3 on string 4, fret 5. Finger 4 on string 3, fret 5.',
        'The tip of finger 1 touches string 6 to mute it; the rest of the finger mutes strings 2 and 1.',
      ], [
        'The low E string rings open underneath. Nudge it with the fingertip of finger 1.',
      ]),
      chord('F5', [
        'The G5 shape moved down two frets: finger 1 on string 6, fret 1; fingers 3 and 4 on strings 5 and 4 at fret 3.',
        'The stretch is widest here by the nut. Keep the thumb low behind the neck.',
      ], [
        'Fingers 3 and 4 fall short of fret 3 and buzz. Let the hand open out and reach for the far side of the fret space.',
      ]),
      exercise('Sliding power chords', 'G5 to C5 and back, then F5 to G5. Relax the pressure as you move, keep the hand shape frozen.',
        song('l5-06-sliding', 'Sliding power chords', 84, ['G5', 'G5', 'C5', 'C5', 'F5', 'F5', 'G5', 'G5'], 'D-D-D-D-'), 0.6, 'tempo'),
      text('Power chords as a universal substitute', `
        <p>Because a power chord is neither major nor minor, any chord chart can be played with them. Read the letter and ignore the rest: Bm becomes B5, F#m becomes F#5, Bb becomes Bb5.</p>
        <p>It will sound barer than the full chords, and in a gentle ballad that is not what you want. But in an energetic song it is often exactly the right sound, and it gets you through songs whose barre chords are still out of reach.</p>`),
      quiz(
        ask('Why can a power chord replace both major and minor chords?', ['It is very loud', 'It has no third, the note that decides major or minor', 'It uses all six strings', 'It is always played with a capo'], 1,
          'A power chord is only the root and the fifth. With no third, it is neither major nor minor.'),
        ask('In a movable power chord with the root on string 6, where does finger 3 go?', ['Same fret, string 5', 'String 5, two frets higher than the root', 'String 4, one fret higher', 'String 1'], 1,
          'Finger 3 plays the fifth: one string over and two frets up.'),
        ask('What does the first finger do besides fretting the root?', ['Nothing else', 'It lies lightly across the higher strings to mute them', 'It bends the string', 'It presses all six strings like a barre'], 1,
          'Muting the unused strings lets you strum hard while only the power chord sounds.'),
        ask('Root on string 6 at fret 5. Which power chord is it?', ['G5', 'A5', 'B5', 'C5'], 1,
          'Fret 5 on string 6 is A.'),
      ),
      exercise('Rock progression: Static', 'An original rock chorus. E5 and A5 are open shapes; G5 and C5 are movable. All down-strums.',
        song('l5-06-static', 'Static', 96, ['E5', 'E5', 'G5', 'A5', 'E5', 'E5', 'C5', 'A5'], 'DDDDDDDD', { repeat: 2 }), 0.6, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-07',
    title: 'Palm muting and rock rhythm',
    summary: 'The tight, chugging sound of rock rhythm guitar: rest your palm on the strings, drive with down-strums, and open up for accents.',
    minutes: 17,
    goals: [
      'Palm-mute the bass strings with a controlled "chug"',
      'Switch between muted and open strums for accents',
      'Play a rock riff on the low strings',
      'Play a twelve-bar rock and roll progression with power chords',
    ],
    steps: [
      text('What palm muting is', `
        <p><strong>Palm muting</strong> means resting the edge of your strumming hand on the strings, right where they leave the bridge, while you pick. The notes still have pitch, but they come out short, thick and thumpy: "chug, chug, chug".</p>
        <p>It is different from the dead "chk" of Level 3. A muted strum has no pitch at all. A palm-muted note is a real note, with its ring cut short.</p>
        <p>This is the sound of rock verses, of tense build-ups before a chorus explodes, and of countless riffs. It also keeps an acoustic guitar tight and controlled when you play loud.</p>`),
      figure('palm-mute', 'For palm muting, the fleshy edge of the hand (the "karate chop" side) rests lightly on the strings exactly where they cross the bridge saddle, and the pick moves from the wrist.'),
      text('Finding the spot', `
        <ul>
          <li>Rest the outer edge of your strumming hand on the bridge saddle, the thin white strip where the strings cross the bridge.</li>
          <li>Roll the hand forward a few millimetres so the flesh just touches the strings themselves.</li>
          <li>Pick the open 6th string with a short down-stroke.</li>
        </ul>
        <p>Now experiment. The position is sensitive:</p>
        <ul>
          <li><strong>Too far back</strong> (on the saddle only): the string rings normally. No mute.</li>
          <li><strong>Too far forward</strong> (towards the sound hole): the note dies completely into a dull thud.</li>
          <li><strong>Just right:</strong> a clear, chunky note that fades quickly.</li>
        </ul>
        <p>Use light pressure. Your hand rests there; it does not push. Only the lower two or three strings need covering.</p>`),
      exercise('Chug on the open E string', 'Palm-mute the open 6th string and pick steady eighth notes, all down-strokes. The notes must still have a clear pitch for the app to hear them; if they are not detected, ease the hand back towards the bridge.',
        melody('l5-07-chug-e', 'Chug on open E', 80, [...eighths(6, 0, 16), ...eighths(5, 0, 16)]), 0.6, 'tempo'),
      { type: 'drill', drill: 'record', title: 'Is it really palm-muted?', seconds: 8,
        intro: 'The microphone hears which note you play and when, but it cannot tell a palm-muted note from an open one. Record eight chugs on the open 6th string and judge the sound yourself. (The reference plays the notes at the right speed; its strings ring openly, so listen to it for the rhythm, not the tone.)',
        listenFor: [
          'Each note should be short and chunky, a "dug" rather than a "doooong", yet you can still hum its pitch.',
          'If the notes ring on, the hand is too far back on the bridge. If they are a dead click with no pitch, it has crept towards the sound hole.',
          'Are all eight the same length and loudness? Evenness is what makes a chug sound tight.',
        ],
        chart: melody('l5-07-chug-reference', 'Eight chugs on open E', 80, eighths(6, 0, 8)) },
      text('Accents: muted against open', `
        <p>The real excitement comes from contrast. Chug along palm-muted, then <strong>lift the palm for one strum</strong> so it rings out loud. That open strum jumps out as an accent.</p>
        <p>The lift is tiny: the hand rolls back a few millimetres and returns. Try accenting beat 1 of each bar first, then beats 2 and 4.</p>
        <p><em>About the app:</em> it cannot tell a palm-muted strum from an open one, and heavily muted chords are harder for it to recognise. Treat the score in this lesson as a rough guide to your timing, and let your ears judge the sound.</p>`),
      strum('DDDDDDDD', 92, [
        'Eight down-strums. Palm-mute all of them except beat 1, which rings open.',
        'Say "OPEN-chug-chug-chug-chug-chug-chug-chug".',
        'Then try opening up on beats 2 and 4 instead, for a backbeat.',
      ]),
      exercise('Palm-muted power chords', 'E5 and A5 in eighth notes. Palm-mute everything except beat 1 of each bar.',
        song('l5-07-muted-power', 'Palm-muted power chords', 92, ['E5', 'E5', 'A5', 'A5', 'E5', 'E5', 'A5', 'E5'], 'DDDDDDDD'), 0.6, 'tempo'),
      text('Riffs', `
        <p>A <strong>riff</strong> is a short, catchy musical phrase that repeats and gives a song its identity. Rock is built on them, and plenty of film songs open with one. Many of the most famous riffs are just a few notes on the lowest strings.</p>
        <p>Here is an original riff on string 6 using the open string, fret 3 and fret 5. Use finger 1 for fret 3 and finger 3 for fret 5. Play it with down-strokes, lightly palm-muted, and give the first note of each bar a little extra weight.</p>`),
      exercise('Low-string riff', 'An original riff on string 6: open, fret 3 and fret 5. Slow first; it should sound heavy, not hurried.',
        melody('l5-07-riff', 'Low-string riff', 84, [
          ...eighths(6, 0, 4), ...eighths(6, 3, 2), ...eighths(6, 5, 2),
          ...eighths(6, 0, 4), ...eighths(6, 5, 2), ...eighths(6, 3, 2),
          ...eighths(6, 0, 4), ...eighths(6, 3, 2), ...eighths(6, 5, 2),
          [6, 5, 1], [6, 3, 1], [6, 0, 2],
        ], { repeat: 2 }), 0.65, 'tempo'),
      text('Building a rock arrangement', `
        <p>Rock songs get their drama from contrast between sections. A reliable recipe:</p>
        <ul>
          <li><strong>Verse:</strong> palm-muted, quieter, tight.</li>
          <li><strong>Pre-chorus:</strong> gradually lift the palm and grow louder.</li>
          <li><strong>Chorus:</strong> fully open strums, big and ringing.</li>
          <li><strong>Stops:</strong> one hard strum then silence (damp the strings with both hands) for a bar can be the most powerful moment in the song.</li>
        </ul>`),
      quiz(
        ask('Where does the hand rest for palm muting?', ['Over the sound hole', 'On the strings just in front of the bridge saddle', 'On the fretboard', 'On the headstock'], 1,
          'Right at the bridge, with the flesh of the hand just touching the strings.'),
        ask('Your palm-muted notes are dead thuds with no pitch. What should you change?', ['Press harder', 'Move the hand back towards the bridge', 'Use a thinner pick', 'Tune lower'], 1,
          'Too far forward kills the note. Roll back towards the saddle until the pitch returns.'),
        ask('How do you create an accent while palm muting?', ['Stop playing', 'Lift the palm for one strum so it rings open', 'Change chord', 'Play an up-strum'], 1,
          'An open strum among muted ones leaps out. That contrast drives rock rhythm.'),
      ),
      text('Rock and roll on the twelve-bar', `
        <p>The twelve-bar blues you learned in Level 3 is also the chassis of classic rock and roll. Played with power chords and a palm-muted chug, the same twelve bars turn into something much tougher.</p>
        <p>In the key of A: A5 for four bars, D5 for two, A5 for two, then E5, D5, A5, E5.</p>`),
      exercise('Twelve-bar rock in A', 'A5, D5 and E5 in driving down-strums. Palm-mute the verses of your imagination and open up on the accents.',
        song('l5-07-twelve-bar-rock', 'Twelve-bar rock in A', 100, ['A5', 'A5', 'A5', 'A5', 'D5', 'D5', 'A5', 'A5', 'E5', 'D5', 'A5', 'E5'], 'DDDDDDDD', { repeat: 2 }), 0.6, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-08',
    title: 'Any chord, anywhere: the fretboard opens up',
    summary: 'Use your two barre shapes and two root strings to find any major or minor chord, choose the nearest position, and play in keys with no capo.',
    minutes: 16,
    goals: [
      'Find any major or minor chord from its root on string 6 or string 5',
      'Choose the closest shape for a smooth change',
      'Play a progression entirely in movable shapes',
    ],
    steps: [
      text('Four shapes, every chord', `
        <p>You now own the whole system:</p>
        <ul>
          <li><strong>Root on string 6</strong> &rarr; E-shape major (like F) or E-shape minor (like F#m).</li>
          <li><strong>Root on string 5</strong> &rarr; A-shape major (like B) or A-shape minor (like Bm).</li>
        </ul>
        <p>To play any chord whatsoever:</p>
        <ul>
          <li>Find its letter on string 6 or string 5.</li>
          <li>Put your barre there.</li>
          <li>Add the major or minor shape for that string.</li>
        </ul>
        <p>Every chord therefore has two positions, and you pick whichever is closer to where your hand already is.</p>`),
      figure('fretboard', 'The root map. String 6: F at fret 1, G at 3, A at 5, B at 7. String 5: B at fret 2, C at 3, D at 5, E at 7. Notice each note on string 5 is five frets lower than the same note on string 6.', [
        { string: 6, fret: 1, label: 'F' }, { string: 6, fret: 3, label: 'G' }, { string: 6, fret: 5, label: 'A' }, { string: 6, fret: 7, label: 'B' },
        { string: 5, fret: 2, label: 'B' }, { string: 5, fret: 3, label: 'C' }, { string: 5, fret: 5, label: 'D' }, { string: 5, fret: 7, label: 'E' },
      ]),
      exercise('Root finder', 'Play each pair of roots: the same letter on string 6, then on string 5. B (6th string fret 7, 5th string fret 2), then C (frets 8 and 3), then D (frets 10 and 5). Finish with G and A on string 6.',
        melody('l5-08-root-finder', 'Root finder', 60, [[6, 7, 2], [5, 2, 2], [6, 8, 2], [5, 3, 2], [6, 10, 2], [5, 5, 2], [6, 3, 2], [6, 5, 2]]), 0.7, 'wait'),
      text('Choosing the nearest shape', `
        <p>Suppose a song goes <strong>F#m &rarr; Bm</strong>.</p>
        <ul>
          <li>F#m as an E-shape minor is at <strong>fret 2</strong>.</li>
          <li>Bm as an A-shape minor is also at <strong>fret 2</strong>.</li>
        </ul>
        <p>The barre does not move at all; the other fingers just step across one string. Playing Bm as an E-shape at fret 7 instead would mean a five-fret jump for no reason.</p>
        <p>This pairing is the heart of the system: <strong>the E-shape chord and the A-shape chord at the same fret are a natural pair</strong> (they are the I and IV of a key, or the vi and ii). You will see them together constantly.</p>`),
      changes(['F#m', 'Bm'], 14),
      chord('F#', [
        'The full F shape moved up one fret: barre at fret 2, finger 3 on string 5 at fret 4, finger 4 on string 4 at fret 4, finger 2 on string 3 at fret 3.',
        'From F#m, simply add finger 2 on string 3, fret 3.',
        'Strum all six strings. Most people find this a little easier than F because it is one fret away from the nut.',
      ], [
        'Finger 2 lands on the wrong string. It goes on string 3, one fret above the barre.',
        'Strings 1 and 2 are dead. Roll the barre finger onto its edge and bring the elbow in, exactly as for F.',
      ]),
      exercise('Same fret, two shapes', 'F#m and Bm share a barre at fret 2. Then the same idea in major: F# and B.',
        song('l5-08-same-fret', 'Same fret, two shapes', 63, ['F#m', 'Bm', 'F#m', 'Bm', 'F#', 'B', 'F#', 'B'], 'D-D-D-D-'), 0.6, 'wait'),
      text('A fiery progression: i – VII – VI – V', `
        <p>One of the most dramatic chord sequences in music walks <em>down</em> from a minor chord: in the key of B minor it is <strong>Bm &ndash; A &ndash; G &ndash; F#</strong>.</p>
        <p>You will recognise the flavour immediately: flamenco, intense film-song climaxes, surf rock. The last chord, F# major, is an E-shape barre at fret 2 and creates a strong pull back to Bm.</p>
        <p>Two barre chords, two open chords, and the open ones give your hand a breather.</p>`),
      exercise('Bm – A – G – F#', 'The descending progression. Accent beat 1, and pulse your grip on the barre chords.',
        song('l5-08-descending', 'Bm A G F#', 72, ['Bm', 'A', 'G', 'F#'], 'D-DU-UD-', { repeat: 3 }), 0.6, 'tempo'),
      quiz(
        ask('You need C minor. Which of these is correct?', ['A-shape minor barre at fret 3', 'E-shape minor barre at fret 3', 'A-shape minor barre at fret 5', 'E-shape minor barre at fret 5'], 0,
          'C is at fret 3 on string 5, so the A-shape minor barre goes there. (On string 6, C is at fret 8.)'),
        ask('Why are F#m (E-shape) and Bm (A-shape) easy to change between?', ['They are both open chords', 'Both have their barre at fret 2', 'They use the same three fingers on the same strings', 'They are the same chord'], 1,
          'The barre stays at fret 2; only the other fingers shift across a string.'),
        ask('Where is the E-shape major barre for A?', ['Fret 3', 'Fret 5', 'Fret 7', 'Fret 2'], 1,
          'A is at fret 5 on string 6.'),
      ),
      text('Playing without the capo', `
        <p>Earlier you used a capo to move songs into friendlier keys. Barre chords give you the other option: play in the real key, anywhere, with no capo.</p>
        <p>Neither is "better". On acoustic guitar, open chords with a capo ring more sweetly and are easier on the hand; barre chords give a tighter, punchier sound and let you change key instantly. Good players use both, often in the same song.</p>
        <p>A useful exercise is to take a progression you know and play it in a new key using only movable shapes. The four-chord progression I &ndash; V &ndash; vi &ndash; IV in the key of A is <strong>A &ndash; E &ndash; F#m &ndash; D</strong>; in the key of E it is <strong>E &ndash; B &ndash; C#m &ndash; A</strong>.</p>`),
      exercise('I – V – vi – IV in E', 'E, B, C#m, A. The B and C#m are A-shape barres at frets 2 and 4, right next to each other.',
        song('l5-08-1564-e', 'I–V–vi–IV in E', 69, ['E', 'B', 'C#m', 'A'], 'D-DUD-DU', { repeat: 3 }), 0.6, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-09',
    title: 'Level piece: a ballad and a rocker',
    summary: 'Two complete original songs to show how far you have come: a barre-chord ballad in B minor and a power-chord rock song with dynamics.',
    minutes: 20,
    goals: [
      'Play a full ballad that uses Bm and F#m among open chords',
      'Play a rock song with palm-muted verses and open choruses',
      'Perform both without stopping',
    ],
    steps: [
      text('Two songs, two worlds', `
        <p>This level gave you two new voices: the rich, movable sound of barre chords, and the lean punch of power chords. The level piece is a song in each.</p>
        <ul>
          <li><strong>Dhundhli Si Yaad</strong> ("a hazy memory") &mdash; an original slow ballad in the style of a romantic film song, in B minor, with the gentle gallop strum.</li>
          <li><strong>Last Bus Out</strong> &mdash; an original rock song with palm-muted verses, a big open chorus and a stop.</li>
        </ul>
        <p>Learn each in sections, as you did in Level 4, then play them through.</p>`),
      text('Song 1: the map', `
        <ul>
          <li><strong>Verse</strong> (8 bars): Bm, G, D, A, then Bm, G, Em, F#.</li>
          <li><strong>Chorus</strong> (8 bars): D, A, Bm, G, then D, A, G, A.</li>
          <li><strong>Ending:</strong> one long Bm.</li>
        </ul>
        <p>Bm and F# are your barre chords here (use F#m7 or just the top four strings if you need a rest). Every other bar is an open chord: soften your hand on those.</p>`),
      changes(['Bm', 'G'], 14),
      exercise('Ballad: verse', 'The gentle gallop at a slow tempo. The F# at the end of the line pulls back to Bm.',
        song('l5-09-ballad-verse', 'Dhundhli Si Yaad: verse', 60, ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'F#'], 'D---D-DUD---D-DU'), 0.6, 'tempo'),
      exercise('Ballad: chorus', 'Brighter and a little fuller. D and A let the hand relax before each Bm.',
        song('l5-09-ballad-chorus', 'Dhundhli Si Yaad: chorus', 60, ['D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A'], 'D---D-DUD---D-DU'), 0.6, 'tempo'),
      exercise('Full ballad: Dhundhli Si Yaad', 'Verse, chorus, verse, chorus, ending. Keep it tender; pulse the barre chords.',
        song('l5-09-dhundhli-si-yaad', 'Dhundhli Si Yaad', 60, [
          'Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'F#',
          'D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A',
          'Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'F#',
          'D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A',
          { chord: 'Bm', pattern: 'D---------------' },
        ], 'D---D-DUD---D-DU'), 0.6, 'tempo'),
      text('Song 2: the map', `
        <ul>
          <li><strong>Riff intro</strong> (4 bars): E5, palm-muted.</li>
          <li><strong>Verse</strong> (8 bars): E5, E5, G5, A5, twice. Palm-muted, opening up on beat 1.</li>
          <li><strong>Chorus</strong> (8 bars): A5, C5, G5, E5, twice. Wide open and loud.</li>
          <li><strong>Stop:</strong> one hard E5 and silence, then the chorus again and a final ringing E5.</li>
        </ul>
        <p>Everything is down-strums in eighth notes. The interest comes from muted against open, quiet against loud.</p>`),
      exercise('Rocker: verse', 'Palm-muted eighths. Lift the palm on beat 1 of each bar.',
        song('l5-09-rock-verse', 'Last Bus Out: verse', 104, ['E5', 'E5', 'G5', 'A5', 'E5', 'E5', 'G5', 'A5'], 'DDDDDDDD'), 0.6, 'tempo'),
      exercise('Rocker: chorus', 'No palm mute. Big, ringing down-strums with accents on 2 and 4.',
        song('l5-09-rock-chorus', 'Last Bus Out: chorus', 104, ['A5', 'C5', 'G5', 'E5', 'A5', 'C5', 'G5', 'E5'], 'DDDDDDDD'), 0.6, 'tempo'),
      text('Where you stand', `
        <p>With open chords, colour chords, barre chords, power chords, a capo and a toolbox of strumming feels, you are no longer a beginner. You can play rhythm guitar for nearly any song, in any key.</p>
        <p>Keep the daily five minutes of barre practice going for a few more weeks; that skill is still settling in. Keep adding songs to your list. And re-visit the one-minute change drills now and then, especially for the barre changes: seeing the numbers climb is good for morale.</p>
        <p>The next three levels are about <em>new</em> things rather than harder things: fingerstyle playing in Level 6, lead guitar and improvising in Level 7, and the practical theory that ties it all together in Level 8. Enjoy the view from here first.</p>`),
      quiz(
        ask('In a song that alternates open and barre chords, what should your hand do on the open chords?', ['Squeeze extra hard', 'Relax and recover', 'Stay in a barre shape', 'Stop strumming'], 1,
          'Open chords are rest stops. Soften the hand so the next barre chord is fresh.'),
        ask('What gives the rock song its drama?', ['Fast chord changes', 'Contrast: palm-muted verses, open choruses, and a stop', 'Using as many chords as possible', 'Playing every section at full volume'], 1,
          'Dynamics and texture, not complexity, make a rock arrangement exciting.'),
      ),
      exercise('Full rocker: Last Bus Out', 'Intro, verse, chorus, stop, chorus, ending. On the stop bar, hit E5 once and damp the strings with both hands.',
        song('l5-09-last-bus-out', 'Last Bus Out', 104, [
          'E5', 'E5', 'E5', 'E5',
          'E5', 'E5', 'G5', 'A5', 'E5', 'E5', 'G5', 'A5',
          'A5', 'C5', 'G5', 'E5', 'A5', 'C5', 'G5', 'E5',
          { chord: 'E5', pattern: 'D-------' },
          'A5', 'C5', 'G5', 'E5', 'A5', 'C5', 'G5', 'E5',
          { chord: 'E5', pattern: 'D-------' },
        ], 'DDDDDDDD'), 0.6, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l5-10',
    title: 'Sevenths anywhere: movable 7, m7 and maj7 shapes',
    summary: 'Lift one finger from a barre chord and it becomes a seventh chord. Learn the handful of movable seventh shapes, so that F#7, Bb7, C#m7 or Bbmaj7 on a song sheet never stops you again.',
    minutes: 16,
    goals: [
      'Turn an E-shape or A-shape barre into a seventh or minor-seventh chord by lifting one finger',
      'Play F#7, the chord every song in B minor needs',
      'Play the open major-seventh chords Amaj7, Dmaj7 and Emaj7 and a movable maj7 shape',
      'Play a ii – V – I progression',
    ],
    steps: [
      text('One finger makes the difference', `
        <p>In Level 3 you met E7, A7, D7 and friends as open chords. Song sheets ask for sevenths on every other root too: <strong>F#7</strong> (the V chord of every song in B minor), <strong>Bb7</strong>, <strong>C#m7</strong>, <strong>Bbmaj7</strong>. You do not need to memorise dozens of new shapes. Each one is a barre chord you already play, with <strong>one finger lifted or moved</strong>.</p>
        <ul>
          <li><strong>E-shape barre → 7:</strong> lift the little finger. (Open E to E7 works the same way: lift one finger.)</li>
          <li><strong>E-shape minor barre → m7:</strong> lift the little finger.</li>
          <li><strong>A-shape minor barre → m7:</strong> lift the little finger.</li>
          <li><strong>A-shape barre → 7:</strong> keep the barre, and hold only strings 4 and 2 two frets up.</li>
        </ul>
        <p>In every case the lifted finger uncovers a note under the barre, and that note is the seventh. Fewer fingers, richer sound: these are some of the easiest barre chords there are.</p>`),
      chord('F7', [
        'Play the full F barre chord, then lift the little finger off string 4. The barre now sounds string 4 at fret 1.',
        'Fingers left: the barre across fret 1, finger 3 on string 5 fret 3, finger 2 on string 3 fret 2.',
        'Compare F and F7 back and forth. F7 sounds restless: it wants to move on (to B flat).',
      ], [
        'String 4 is dead after lifting the finger. The barre has to press it now: check it alone, and roll the first finger a touch more onto its edge.',
        'The whole hand relaxes when one finger lifts. Keep the barre firm.',
      ]),
      chord('F#7', [
        'The same shape one fret higher: barre at fret 2, finger 3 on string 5 fret 4, finger 2 on string 3 fret 3.',
        'This is the chord that leads home to B minor. Remember the pair: F#7 then Bm.',
        'Slide the F7 shape up and down without squeezing, then press: it is a new chord at every fret (G7 at fret 3, A7 at fret 5).',
      ], [
        'Sliding with the hand clamped. Release the pressure, glide, then squeeze again.',
        'Strings 2 and 1 are weak. They depend on the barre alone: move the finger closer to the fret.',
      ]),
      changes(['Bm', 'F#7'], 16),
      exercise('B minor and its dominant', 'Two bars of Bm, two of F#7. Wait mode gives you time: from Bm, the barre stays at fret 2 and grows to cover all six strings.',
        song('l5-10-bm-fsharp7', 'Bm and F#7', 66, ['Bm', 'Bm', 'F#7', 'F#7', 'Bm', 'Bm', 'F#7', { chord: 'Bm', pattern: 'D-------' }], 'D-D-D-D-'), 0.6, 'wait'),
      text('Minor sevenths: softer and easier', `
        <p>A <strong>minor seventh</strong> (m7) is a minor chord with the same extra note. It sounds mellow, not restless, and it can replace a plain minor chord almost anywhere.</p>
        <ul>
          <li><strong>F#m7:</strong> the F#m barre at fret 2 with the little finger lifted. Only the barre and finger 3 remain.</li>
          <li><strong>Bm7:</strong> the Bm barre with the little finger lifted: barre at fret 2, finger 3 on string 4 fret 4, finger 2 on string 2 fret 3.</li>
          <li><strong>Dm7</strong> (open): finger 2 on string 3 fret 2, and finger 1 flattened across strings 2 and 1 at fret 1.</li>
        </ul>
        <p>Because m7 shapes need fewer fingers than the plain minor barres, many players use them as a resting place: when your hand is tired, Bm7 for Bm is nearly always fine.</p>`),
      chord('F#m7', [
        'Barre fret 2 across all six strings. Finger 3 on string 5, fret 4. That is the whole chord.',
        'It is F#m with the little finger lifted.',
        'Slide it: Gm7 at fret 3, Am7 at fret 5.',
      ], [
        'Strings 4, 3 and 2 buzz: three strings in a row now rely on the barre. Straighten the first finger and move it nearer the fret.',
      ]),
      chord('Bm7', [
        'Barre fret 2 from string 5 down. Finger 3 on string 4 fret 4, finger 2 on string 2 fret 3.',
        'It is Bm with the little finger lifted off string 3.',
        'Strum from string 5.',
      ], [
        'String 3 is muted by the underside of finger 3. Arch it.',
      ]),
      chord('Dm7', [
        'Finger 2 on string 3, fret 2. Finger 1 lies flat across strings 2 and 1 at fret 1: a two-string mini barre.',
        'Strum the thinnest four strings.',
        'It is the ii chord of C major, and it loves to go to G7.',
      ], [
        'String 1 is dead: the tip of finger 1 is not reaching it. Let the finger lie a little flatter.',
      ]),
      text('Major sevenths: the dreamy ones', `
        <p>A <strong>major seventh</strong> (maj7) is the soft, wistful colour you met with Cmaj7 and Fmaj7 in Level 4. Three more open ones are easy:</p>
        <ul>
          <li><strong>Amaj7:</strong> an A chord with the middle note one fret lower (string 3, fret 1).</li>
          <li><strong>Dmaj7:</strong> one finger flat across strings 3, 2 and 1 at fret 2.</li>
          <li><strong>Emaj7:</strong> an E chord with string 4 one fret lower (fret 1).</li>
        </ul>
        <p>The movable version comes from the A-shape barre: barre, then fingers on strings 4, 3 and 2 at <em>two, one and two</em> frets above it. At fret 1 that is <strong>Bbmaj7</strong>; at fret 3, Cmaj7 again in a new place.</p>
        <p>Careful with names: <strong>G7</strong> and <strong>Gmaj7</strong> are different chords. "7" alone is the restless one; "maj7" is the dreamy one.</p>`),
      chord('Amaj7', [
        'Finger 2 on string 4 fret 2, finger 1 on string 3 fret 1, finger 3 on string 2 fret 2.',
        'It is the open D7 shape moved across one string.',
        'Strum from string 5.',
      ], [
        'Finger 1 touches string 2. Stand it on its tip.',
      ]),
      chord('Dmaj7', [
        'Lay finger 1 across strings 3, 2 and 1 at fret 2.',
        'Strum from string 4. One finger, and one of the prettiest chords on the guitar.',
      ], [
        'String 1 is muted because the finger does not reach it. Shift the finger a little towards the floor.',
      ]),
      chord('Bbmaj7', [
        'Barre fret 1 from string 5 down. Finger 3 on string 4 fret 3, finger 2 on string 3 fret 2, finger 4 on string 2 fret 3.',
        'The movable major seventh: slide it two frets up for Cmaj7, four for Dmaj7.',
        'Strum from string 5.',
      ], [
        'The barre at fret 1 is the hardest place on the neck. Practise the shape at fret 3 first, then bring it down.',
      ]),
      text('ii – V – I: the three chords that sound like jazz', `
        <p>Put a minor seventh, a seventh and a major seventh in a row from one key and you get the smoothest progression in music: <strong>ii – V – I</strong>.</p>
        <ul>
          <li>In C: <strong>Dm7 – G7 – Cmaj7</strong> (all open chords)</li>
          <li>In A: <strong>Bm7 – E7 – Amaj7</strong></li>
          <li>In E: <strong>F#m7 – B7 – Emaj7</strong></li>
        </ul>
        <p>You will hear it in older film songs, in bossa nova and in every jazz standard. Strum it gently: these chords like a light touch.</p>`),
      exercise('ii – V – I in C', 'Dm7, G7, then two bars of Cmaj7. All open shapes: listen to how each chord leans into the next.',
        song('l5-10-251-c', 'ii – V – I in C', 76, ['Dm7', 'G7', 'Cmaj7', 'Cmaj7'], 'D-DUD-DU', { repeat: 3 }), 0.6, 'tempo'),
      exercise('ii – V – I in A', 'Bm7, E7, then two bars of Amaj7. The barre chord gets a rest every other bar.',
        song('l5-10-251-a', 'ii – V – I in A', 76, ['Bm7', 'E7', 'Amaj7', 'Amaj7'], 'D-DUD-DU', { repeat: 3 }), 0.6, 'tempo'),
      quiz(
        ask('How do you turn the F barre chord into F7?', ['Add the little finger one fret higher', 'Lift the little finger', 'Move the barre up a fret', 'Mute string 6'], 1,
          'Lifting the little finger lets the barre sound string 4, and that note is the seventh.'),
        ask('A song in B minor has a chord that pulls strongly back to Bm. Which is it?', ['E7', 'F#7', 'G7', 'A7'], 1,
          'F#7 is the V chord of B minor: the same shape as F7, one fret higher.'),
        ask('Which of these sounds soft and dreamy, not restless?', ['A7', 'Amaj7', 'Both the same', 'Neither'], 1,
          '"maj7" is the dreamy colour; a plain "7" is the tense, bluesy one.'),
      ),
      exercise('Mini-song: Old Film Reel', 'An original ballad in A that uses the whole lesson. Light strumming; let the major sevenths shimmer.',
        song('l5-10-old-film-reel', 'Old Film Reel', 80, ['Amaj7', 'F#m7', 'Bm7', 'E7', 'Amaj7', 'F#m7', 'Dmaj7', 'E7'], 'D-DUD-DU', { repeat: 2 }), 0.6, 'tempo'),
    ],
  },
];

export default {
  level: 5,
  title: 'Barre & power chords',
  description: 'The full F, the E-shape and A-shape barre chords and how to build the stamina for them honestly; finding any chord anywhere on the neck; power chords, palm muting and rock rhythm.',
  lessons,
};
