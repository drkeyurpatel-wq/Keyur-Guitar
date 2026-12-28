// data/lessons/level3.js — Level 3: Strumming & rhythm.
// Assumes levels 0–2: Em Am E A D G C, steady down-strums, counting 1-2-3-4, reading chord boxes and tab.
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
    id: 'l3-01',
    title: 'The pendulum: eighth notes and your first up-strums',
    summary: 'Split every beat in two, keep your arm swinging like a pendulum, and let the pick brush the strings on the way back up.',
    minutes: 15,
    goals: [
      'Count eighth notes aloud: "1 & 2 & 3 & 4 &"',
      'Keep the strumming arm moving down and up without stopping',
      'Play relaxed up-strums that catch only the thin strings',
      'Strum down-up eighths on one chord at a slow tempo',
    ],
    steps: [
      text('Why this level matters', `
        <p>So far you have strummed down, once per beat. That is real music already, but it is also why your playing still sounds a bit like marching.</p>
        <p>Almost everything that makes a guitar sound like a <em>song</em> &mdash; a Hindi film ballad, a campfire pop tune, a rock anthem &mdash; comes from the strumming hand. This level is about that hand.</p>
        <p>The fretting hand gets an easy ride for a while. You will mostly use chords you already know, so all your attention can go to rhythm.</p>`),
      text('Eighth notes: cutting the beat in half', `
        <p>You have been counting <strong>1 2 3 4</strong>. Each of those is a <strong>quarter note</strong> &mdash; one per beat.</p>
        <p>Now say "and" exactly halfway between the numbers: <strong>1 &amp; 2 &amp; 3 &amp; 4 &amp;</strong>. Those eight evenly spaced syllables are <strong>eighth notes</strong> &mdash; two per beat.</p>
        <ul>
          <li>The numbers are called the <strong>downbeats</strong> (or just "the beats").</li>
          <li>The "ands" are the <strong>offbeats</strong>.</li>
        </ul>
        <p>Try it now without the guitar: tap your foot on the numbers and say the whole thing aloud. Your foot goes down on a number and comes up on the "and". Keep the syllables perfectly even, like a clock ticking.</p>`),
      text('The golden rule: the arm never stops', `
        <p>Here is the single most important idea in strumming:</p>
        <p><strong>Your arm swings down on every number and up on every "and" &mdash; always, whether or not you hit the strings.</strong></p>
        <p>Think of a pendulum, or of shaking water off your hand. Down, up, down, up, at an even speed. The hand is the timekeeper; which swings actually touch the strings is what creates different patterns.</p>
        <p>If you only remember one thing from this level, make it that. Players who stop their arm between strums always struggle with rhythm. Players who keep it swinging find that patterns almost play themselves.</p>`),
      figure('strumming-hand', 'The strum comes from a loose forearm rotation and a relaxed wrist, pivoting near the elbow resting on the guitar body. The up-strum is simply the same swing coming back.'),
      text('How an up-strum should feel', `
        <p>A <strong>down-strum</strong> travels from the thick strings to the thin ones. An <strong>up-strum</strong> comes back the other way.</p>
        <p>Three things make up-strums easy:</p>
        <ul>
          <li><strong>Hit fewer strings.</strong> On the way up, catch only the thinnest three or four strings. Nobody plays all six on an up-strum; it sounds heavy and it is hard work.</li>
          <li><strong>Tilt the pick.</strong> Angle the tip slightly upward on the way down and slightly downward on the way up, so it glides over the strings instead of digging in. Hold the pick just firmly enough that it does not fly away; it should flex and wobble a little.</li>
          <li><strong>Play it lighter.</strong> Up-strums are naturally quieter than down-strums. That is correct &mdash; it gives the rhythm its bounce.</li>
        </ul>
        <p><strong>Usual problem:</strong> the pick snags on the high string during the up-strum. Fix: loosen your grip, show less pick tip (2&ndash;3 mm), and brush <em>through</em> the strings rather than plucking at them.</p>`),
      strum('D-D-D-D-', 60, [
        'This is what you already do, written in eighth-note slots: a down-strum on each number, nothing on the "ands".',
        'But now swing your hand back up past the strings on every "and" without touching them. Those silent up-swings are called ghost strums.',
        'Count aloud: "1 & 2 & 3 & 4 &".',
      ]),
      exercise('Warm-up: downs with ghost ups', 'Hold Em. Strum down on 1, 2, 3, 4, and let your hand float back up on each "and" without touching the strings. Count aloud.',
        song('l3-01-ghost', 'Downs with ghost ups', 60, ['Em', 'Em', 'Em', 'Em'], 'D-D-D-D-'), 0.7, 'tempo'),
      strum('DUDUDUDU', 60, [
        'Now let the pick brush the thin strings on every up-swing too.',
        'Nothing about the arm changes. It was already moving up; you simply move a few millimetres closer to the strings.',
        'Downs are a little louder, ups a little softer: DOWN-up-DOWN-up.',
      ]),
      exercise('Down-up eighths on Em', 'Strum down on the numbers and up on the "ands", all on Em. Slow and even beats fast and lumpy.',
        song('l3-01-em-eighths', 'Down-up on Em', 60, ['Em', 'Em', 'Em', 'Em'], 'DUDUDUDU'), 0.7, 'tempo'),
      text('What the app can and cannot hear', `
        <p>The app listens for <em>when</em> each strum happens and roughly <em>which chord</em> it is. It cannot tell whether your hand was travelling down or up.</p>
        <p>So the arrows on screen are your guide, and the honesty is up to you. If you play an "up" as a second quick down-strum, the timing score may still look fine, but your arm will be learning a habit that falls apart at faster speeds. Follow the arrows.</p>`),
      quiz(
        ask('When you count "1 & 2 & 3 & 4 &", which way does your arm move on the "&"?', ['Down', 'Up', 'It stops and waits', 'Either way, it does not matter'], 1,
          'Down on the numbers, up on the "ands" — every time. That fixed rule is what keeps your rhythm steady.'),
        ask('How many strings should a normal up-strum hit?', ['All six, as hard as the down-strum', 'Only the thinnest three or four', 'Only the thickest string', 'None'], 1,
          'Up-strums catch the thin strings and are lighter than down-strums. That contrast gives strumming its bounce.'),
        ask('What is a "ghost strum"?', ['A very loud strum', 'A strum on muted strings', 'The arm keeps moving but misses the strings on purpose', 'A strum played with the thumb'], 2,
          'The hand makes the motion but does not touch the strings. Ghost strums keep time for you in the gaps of a pattern.'),
      ),
      exercise('Down-up eighths, two chords', 'Two bars of Em, two bars of G, twice through. Keep the arm swinging while you change chord; do not pause to "get ready".',
        song('l3-01-em-g', 'Down-up: Em and G', 66, ['Em', 'Em', 'G', 'G'], 'DUDUDUDU', { repeat: 2 }), 0.7, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l3-02',
    title: 'Leaving gaps: your first real strumming patterns',
    summary: 'Mix long and short strums by missing the strings on purpose. Learn "D-DU" patterns that work for hundreds of songs.',
    minutes: 15,
    goals: [
      'Read a strumming pattern written with D, U and dashes',
      'Play "down, down-up" patterns with ghost strums in the gaps',
      'Keep a pattern going through chord changes on G, C, D and Em',
    ],
    steps: [
      text('Patterns are just missing strums', `
        <p>If you strum every single eighth note (down-up-down-up) the rhythm is busy and flat. If you strum only the beats, it is plain. Interesting rhythm lives in between: <strong>some strums played, some left out</strong>.</p>
        <p>In this app a pattern is written one bar at a time, one character for each eighth note:</p>
        <ul>
          <li><strong>D</strong> = down-strum</li>
          <li><strong>U</strong> = up-strum</li>
          <li><strong>-</strong> = miss the strings (a ghost strum); the last chord keeps ringing</li>
        </ul>
        <p>So <strong>D-DU</strong> under "1 &amp; 2 &amp;" means: down on 1, miss on the "and", down on 2, up on the "and". Say it as <em>"down ... down-up"</em>.</p>
        <p>Because of the pendulum rule, you never need to memorise directions. A strum on a number is always down. A strum on an "and" is always up.</p>`),
      strum('D-DUD-DU', 66, [
        'Say it: "down ... down-up, down ... down-up". Count: "1 (&) 2 & 3 (&) 4 &".',
        'On the dashes your hand still comes up; it just misses the strings.',
        'This gentle, loping pattern suits slow songs and ballads.',
      ]),
      exercise('"Down, down-up" on G', 'One chord, four bars. Say "down, down-up" aloud as you play. Let the first down-strum ring for its full length.',
        song('l3-02-ddu-g', 'Down, down-up on G', 66, ['G', 'G', 'G', 'G'], 'D-DUD-DU'), 0.7, 'tempo'),
      exercise('"Down, down-up" with changes', 'G, Em, C, D — one bar each, twice round. This chord order is one of the most used in all of popular music.',
        song('l3-02-ddu-changes', 'Down, down-up: G Em C D', 66, ['G', 'Em', 'C', 'D'], 'D-DUD-DU', { repeat: 2 }), 0.7, 'tempo'),
      text('If the chord change trips you up', `
        <p>The moment a pattern meets a chord change, most beginners freeze the strumming hand while the fretting hand catches up. The music stops, and it feels like failure.</p>
        <p>Do the opposite. <strong>The strumming hand is the boss.</strong> It keeps swinging no matter what. If the new chord is not ready on beat 1, strum it anyway &mdash; a messy chord in time sounds far better than a perfect chord late.</p>
        <p>Two things help:</p>
        <ul>
          <li>Start moving your fingers during the last "and" of the bar, not after it.</li>
          <li>Use the speed slider in the player. Drop to 70%, get it flowing, then nudge it back up.</li>
        </ul>`),
      strum('D-D-D-DU', 70, [
        '"Down, down, down, down-up." Three plain beats, then a little flick at the end of the bar.',
        'That final up-strum pushes the music forward into the next bar.',
      ]),
      exercise('The end-of-bar flick', 'C and G, two bars each. The up-strum on the last "and" should be light — just the top strings.',
        song('l3-02-flick', 'Down down down down-up', 70, ['C', 'C', 'G', 'G'], 'D-D-D-DU', { repeat: 2 }), 0.7, 'tempo'),
      strum('D-DUDUDU', 66, [
        '"Down, down-up-down-up-down-up." A long first beat, then continuous eighths.',
        'Lean on beat 1 slightly — a bit louder than the rest — so listeners can feel where the bar begins.',
      ]),
      exercise('Long first beat', 'Em, C, G, D. Keep it flowing; accent beat 1 of every bar.',
        song('l3-02-long-first', 'Long first beat: Em C G D', 66, ['Em', 'C', 'G', 'D'], 'D-DUDUDU', { repeat: 2 }), 0.7, 'tempo'),
      quiz(
        ask('In the pattern "D-DUD-DU", what does your hand do on each dash?', ['Stops and waits above the strings', 'Swings up but misses the strings', 'Mutes the strings with the palm', 'Plays a very quiet down-strum'], 1,
          'A dash is a ghost strum: the arm keeps its pendulum motion and simply misses. The previous strum keeps ringing.'),
        ask('A strum falls on the "&" after beat 3. Which direction is it?', ['Down', 'Up', 'Depends on the song', 'Depends on the chord'], 1,
          'Numbers are down, "ands" are up. That rule never changes at this stage.'),
        ask('The new chord is not ready on beat 1. What is the best thing to do?', ['Stop, fix the chord, then continue', 'Keep strumming in time and tidy the chord as you go', 'Start the song again', 'Skip the bar'], 1,
          'Time comes first. A slightly messy chord in time sounds like music; a clean chord that arrives late sounds like a mistake.'),
      ),
      changes(['C', 'G'], 24),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l3-03',
    title: 'The big one: D-DU-UDU',
    summary: 'The most useful strumming pattern in the world. It fits countless pop, rock and film songs, and its secret is one missed down-strum.',
    minutes: 18,
    goals: [
      'Understand the skipped down-strum on beat 3 (the "tie")',
      'Play D-DU-UDU slowly on one chord without the arm stopping',
      'Carry the pattern through a four-chord progression',
    ],
    steps: [
      text('Meet the pattern', `
        <p>Written out with the count underneath:</p>
        <p><strong>D &nbsp;- &nbsp;D &nbsp;U &nbsp;- &nbsp;U &nbsp;D &nbsp;U</strong><br>1 &nbsp;&amp; &nbsp;2 &nbsp;&amp; &nbsp;3 &nbsp;&amp; &nbsp;4 &nbsp;&amp;</p>
        <p>Say it as: <em>"down, down-up, ... up-down-up"</em>.</p>
        <p>You will hear this pattern, or a close cousin, in acoustic pop, in soft rock, in unplugged versions of film songs &mdash; everywhere. Guitarists sometimes call it the "island strum" or just "the folk strum". Once it is in your hand, you can accompany an enormous number of songs.</p>`),
      text('The tricky bit: missing beat 3', `
        <p>Look at beat 3. There is a dash on a <em>number</em>. Your hand comes down on beat 3 <strong>and deliberately misses the strings</strong>.</p>
        <p>This feels wrong at first because, until now, every beat got a down-strum. Your arm will want to hit it. Musicians call this a <strong>tie</strong>: the up-strum on the "and" of 2 is tied over, ringing straight through beat 3.</p>
        <p>The result is two up-strums in a row with a silent down-swing between them: <strong>up (miss) up</strong>. That little hiccup is called <strong>syncopation</strong> &mdash; an accent where you do not expect one &mdash; and it is exactly what makes the pattern groove.</p>
        <p><strong>The usual mistake:</strong> stopping the hand after "down, down-up" and then restarting. Don't. The hand keeps swinging down-up-down-up all the way through; only the contact with the strings changes.</p>`),
      text('Learn it in three stages', `
        <p>Do each stage until it is boring before moving on. Mute the strings by resting your fretting hand lightly across them if you want to focus only on the strumming hand.</p>
        <ul>
          <li><strong>Stage 1 &mdash; all eight.</strong> Strum down-up-down-up for a whole bar. Feel the pendulum.</li>
          <li><strong>Stage 2 &mdash; first half.</strong> "Down, down-up" then let beats 3 and 4 ghost by.</li>
          <li><strong>Stage 3 &mdash; second half.</strong> Ghost beats 1 and 2, then play "(miss) up-down-up" on 3 &amp; 4 &amp;.</li>
        </ul>
        <p>Then glue the halves together. Saying the words aloud genuinely helps: your mouth teaches your hand.</p>`),
      strum('DUDUDUDU', 60, ['Stage 1. Continuous down-up. This is the engine that runs underneath the pattern.']),
      strum('D-DU----', 60, ['Stage 2. "Down, down-up", then keep the arm swinging silently through beats 3 and 4.']),
      exercise('Stage 2: the first half', 'Hold G. Play "down, down-up" and then ghost-strum the rest of the bar. Your arm must not stop during the silence.',
        song('l3-03-first-half', 'First half of the pattern', 60, ['G', 'G', 'G', 'G'], 'D-DU----'), 0.7, 'tempo'),
      strum('-----UDU', 60, ['Stage 3. Miss the strings for two and a half beats, then "up-down-up" starting on the "and" of 3.', 'The first sound you make is an up-strum. That is the whole trick.']),
      exercise('Stage 3: the second half', 'Hold G. The bar starts with a full ringing down-strum, then your arm ghosts until the "and" of 3 — then up-down-up.',
        song('l3-03-second-half', 'Second half of the pattern', 60, ['G', 'G', 'G', 'G'], 'D----UDU'), 0.7, 'tempo'),
      strum('D-DU-UDU', 60, [
        'The whole thing: "down, down-up, (miss) up-down-up".',
        'Count: "1, 2 &, (3) & 4 &". Whisper the "3" and miss the strings on it.',
        'Stay slow. This pattern only sounds good when it is relaxed.',
      ]),
      exercise('D-DU-UDU on one chord', 'Four bars of G. Use the speed slider if you need to; 70% is a perfectly respectable place to start.',
        song('l3-03-one-chord', 'The big pattern on G', 60, ['G', 'G', 'G', 'G'], 'D-DU-UDU'), 0.7, 'tempo'),
      exercise('D-DU-UDU on two chords', 'Two bars of G, two bars of Em. Change exactly on beat 1 with a confident down-strum.',
        song('l3-03-two-chords', 'The big pattern: G and Em', 64, ['G', 'G', 'Em', 'Em'], 'D-DU-UDU', { repeat: 2 }), 0.7, 'tempo'),
      text('Troubleshooting', `
        <ul>
          <li><strong>"I keep hitting beat 3."</strong> Slow down and exaggerate the miss: pull your hand a few centimetres away from the strings on that down-swing.</li>
          <li><strong>"It sounds stiff."</strong> You are probably gripping the pick too hard or locking your wrist. Shake your hand out, then strum more lightly than feels natural.</li>
          <li><strong>"I lose it when I change chord."</strong> Normal. Practise the change with plain down-strums first, then add the pattern back.</li>
          <li><strong>"I can do it but only if I think."</strong> Good &mdash; that is stage one of learning. A few days of five-minute sessions and it will run by itself.</li>
        </ul>`),
      quiz(
        ask('In D-DU-UDU, what happens on beat 3?', ['A loud down-strum', 'The hand swings down but misses the strings', 'An up-strum', 'The hand stops moving'], 1,
          'Beat 3 is a ghost strum. The up-strum before it rings through — a "tie" — which creates the syncopated feel.'),
        ask('Which words match D-DU-UDU?', ['Down, up, down, up, down, up', 'Down, down-up, up-down-up', 'Down, down, up-up, down', 'Down-up, down-up, down, down'], 1,
          '"Down, down-up, (miss) up-down-up." Two up-strums in a row with a silent down-swing between them.'),
      ),
      exercise('D-DU-UDU through four chords', 'G, D, Em, C — one bar each, three times round. If this flows, you can already accompany a huge number of songs.',
        song('l3-03-four-chords', 'The big pattern: G D Em C', 68, ['G', 'D', 'Em', 'C'], 'D-DU-UDU', { repeat: 3 }), 0.7, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l3-04',
    title: 'Changing chords without stopping the strum',
    summary: 'Tricks real players use to change chords inside a moving pattern: early fingers, the open-string up-strum, and two chords in one bar.',
    minutes: 16,
    goals: [
      'Change chord during the last up-strum of the bar',
      'Play two chords inside one bar with a pattern',
      'Raise your one-minute change scores for G–C, C–D and G–D',
    ],
    steps: [
      text('The secret nobody tells beginners', `
        <p>When a good guitarist changes chord in the middle of a strumming pattern, their fingers <strong>leave the old chord early</strong> &mdash; usually during the last up-strum of the bar.</p>
        <p>That final up-strum often hits a mixture of the old chord and plain open strings. It lasts a fraction of a second, it is quiet, and in a song nobody notices. What listeners <em>do</em> notice is whether the next chord lands exactly on beat 1.</p>
        <p>So give yourself permission: on the last "and" of the bar, your fingers may already be in the air, travelling.</p>
        <p><em>A note about the app:</em> because it checks the chord on each strum, it may occasionally flag that last up-strum as unclear. That is fine. Aim for a clean chord on beat 1; that is what matters.</p>`),
      text('Fingers move together, lowest string first', `
        <p>Three habits from Level 2 matter even more now that your strumming hand is busy:</p>
        <ul>
          <li><strong>Move all fingers at once</strong>, as one shape, not one finger at a time.</li>
          <li><strong>Keep anchor fingers down</strong> when two chords share a note, and keep the others close to the strings.</li>
          <li><strong>If the shape cannot land at once, land the bass side first.</strong> A down-strum reaches the thick strings first, so fingers on the thin strings get a few extra milliseconds.</li>
        </ul>
        <p>And look ahead. While you are strumming bar 1, your eyes and brain should already be on the chord in bar 2.</p>`),
      changes(['G', 'C'], 26),
      changes(['C', 'D'], 26),
      exercise('Changes under "down, down-up"', 'G, C, G, D. Lift your fingers during the last up-strum of each bar and land the new chord on beat 1.',
        song('l3-04-early-fingers', 'Early fingers: G C G D', 68, ['G', 'C', 'G', 'D'], 'D-DUD-DU', { repeat: 2 }), 0.7, 'tempo'),
      text('Two chords in one bar', `
        <p>Songs often squeeze two chords into a bar: two beats each. In a chord chart you will see them written side by side in one bar.</p>
        <p>With the big pattern, the split falls like this:</p>
        <p><strong>D &nbsp;- &nbsp;D &nbsp;U</strong> on the first chord (beats 1 and 2)<br><strong>- &nbsp;U &nbsp;D &nbsp;U</strong> on the second chord (beats 3 and 4)</p>
        <p>Notice something kind: the change happens on beat 3, which is the <em>missed</em> strum. You get a free silent swing in which to move your fingers. The first sound of the new chord is the up-strum on the "and" of 3.</p>`),
      exercise('Half-bar changes, plain', 'First with simple down-strums: two beats of C, two beats of G, then two of Am, two of Em.',
        song('l3-04-half-bars-plain', 'Two chords per bar, down-strums', 70, [['C', 'G'], ['Am', 'Em'], ['C', 'G'], ['Am', 'Em']], 'D-D-D-D-'), 0.7, 'tempo'),
      exercise('Half-bar changes with the big pattern', 'Bars 1–2 are whole bars of G and Em. Bars 3–4 each hold two chords: C then D, then G then D. Use the silent beat 3 to change.',
        song('l3-04-half-bars-pattern', 'Two chords per bar, D-DU-UDU', 66, ['G', 'Em', ['C', 'D'], ['G', 'D']], 'D-DU-UDU', { repeat: 2 }), 0.65, 'tempo'),
      quiz(
        ask('When do experienced players start moving their fingers to the next chord?', ['After beat 1 of the new bar', 'During the last up-strum of the old bar', 'Two full bars early', 'Only when the strumming hand stops'], 1,
          'They leave early, during the final up-strum, so the new chord can land exactly on beat 1.'),
        ask('In D-DU-UDU with two chords in the bar, when does the second chord first sound?', ['On beat 3 with a down-strum', 'On the "and" of 3 with an up-strum', 'On beat 4', 'On beat 2'], 1,
          'Beat 3 is the missed strum, so the first sound of the second chord is the up-strum on the "and" of 3.'),
      ),
      text('Practising changes the smart way', `
        <p>When one change keeps tripping you, isolate it:</p>
        <ul>
          <li>Loop just those two chords, one bar each, at a tempo where you never miss.</li>
          <li>Only then raise the tempo, a little at a time.</li>
          <li>Use the one-minute change drill a few times a week and watch the number climb. Around 30 clean changes a minute is "song ready"; 40 and above feels effortless.</li>
        </ul>
        <p>Five focused minutes on your worst change beats half an hour of playing the bits you can already do.</p>`),
      exercise('Mini-song: Evening Road', 'An original eight-bar tune using everything so far. Bar 4 and bar 8 have two chords each.',
        song('l3-04-evening-road', 'Evening Road', 72, ['G', 'Em', 'C', ['G', 'D'], 'G', 'Em', 'C', ['D', 'G']], 'D-DU-UDU', { repeat: 2 }), 0.7, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l3-05',
    title: 'D minor and the sound of sad songs',
    summary: 'Add Dm, your third minor chord, and use Am–Dm–E to play the wistful minor-key sound heard in so many Hindi film melodies.',
    minutes: 15,
    goals: [
      'Fret a clean D minor chord',
      'Change between Am, Dm and E in time',
      'Hear the difference between major-key and minor-key progressions',
    ],
    steps: [
      text('One finger away from D', `
        <p>You know D major: bright and open. Move one note down by one fret and you get <strong>D minor (Dm)</strong>: darker, more thoughtful.</p>
        <p>Like D, Dm uses only the <strong>thinnest four strings</strong>. The open 4th string (D) is the lowest note. Do not strum strings 6 and 5.</p>
        <p>With Em, Am and Dm you now have the three minor chords used most in beginner-friendly songs.</p>`),
      chord('Dm', [
        'Finger 1 on string 1 (high e), fret 1. Finger 2 on string 3, fret 2. Finger 3 on string 2, fret 3.',
        'Place finger 1 first — it is the one that makes the chord minor — then build the others around it.',
        'Start your strum from the open 4th string. Rest your thumb tip lightly against string 6 to keep it quiet if that helps.',
        'Arch finger 3 so it does not lean on string 1.',
      ], [
        'String 1 sounds dead: finger 3 (on string 2) is flattening onto it. Curl that finger and press with the very tip.',
        'Using D-major fingering out of habit. Compare the two diagrams: in Dm, the note on string 1 is at fret 1, not fret 2.',
        'Strumming all six strings. The low E and A strings make Dm sound muddy.',
      ]),
      text('D and Dm side by side', `
        <p>Play D, then Dm, slowly, a few times. Listen to the mood flip from sunny to wistful. Only one note changed: the note on string 1 dropped from fret 2 to fret 1.</p>
        <p>That one note is called the <strong>third</strong> of the chord. A higher third gives a <strong>major</strong> chord; lower it by one fret and the chord becomes <strong>minor</strong>. The same is true of E and Em, and of A and Am &mdash; compare those pairs too.</p>`),
      exercise('D to Dm and back', 'Slow down-strums. Two bars of D, two bars of Dm. Listen for the change of mood.',
        song('l3-05-d-dm', 'D and Dm', 66, ['D', 'D', 'Dm', 'Dm'], 'D-D-D-D-', { repeat: 2 }), 0.7, 'wait'),
      changes(['Am', 'Dm'], 22),
      text('The A-minor family', `
        <p><strong>Am, Dm and E</strong> belong together. Songs built on them are said to be in the <strong>key of A minor</strong>: Am feels like "home", Dm steps away, and E pulls strongly back to Am.</p>
        <p>This sound runs through a great deal of Hindi film music &mdash; the classic melancholy, yearning ballad &mdash; as well as folk songs, flamenco-flavoured pop and many rock ballads.</p>
        <p>Tip for the Am &rarr; E change: the two shapes are identical, just one string apart. Keep the shape frozen and move all three fingers one string towards the ceiling.</p>`),
      exercise('Am – Dm – E – Am', 'One bar each with "down, down-up". Let the E chord lean forward into Am.',
        song('l3-05-am-family', 'The A-minor family', 66, ['Am', 'Dm', 'E', 'Am'], 'D-DUD-DU', { repeat: 2 }), 0.7, 'tempo'),
      quiz(
        ask('Which strings do you strum for Dm?', ['All six', 'The thinnest four (strings 4 to 1)', 'Only strings 6 and 5', 'The thickest four'], 1,
          'Dm starts from the open 4th string. Strings 6 and 5 are left out.'),
        ask('What turns D major into D minor?', ['Lowering the note on string 1 from fret 2 to fret 1', 'Adding the low E string', 'Strumming more softly', 'Moving the whole shape up one fret'], 0,
          'That note is the third of the chord. Lower it by one fret and major becomes minor.'),
        ask('In the key of A minor, which chord pulls most strongly back to Am?', ['C', 'G', 'E', 'D'], 2,
          'E (and even more so E7, which you will meet next) creates tension that resolves to Am.'),
      ),
      exercise('Minor-key ballad: Monsoon Window', 'An original slow ballad progression. Play softly, and let the first strum of each bar ring.',
        song('l3-05-monsoon-window', 'Monsoon Window', 66, ['Am', 'Am', 'Dm', 'Dm', 'G', 'C', 'Dm', 'E'], 'D-DU-UDU', { repeat: 2 }), 0.7, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l3-06',
    title: 'Seventh chords: E7, A7 and D7',
    summary: 'Three easy chords with a restless, bluesy flavour, and your first twelve-bar blues.',
    minutes: 17,
    goals: [
      'Play E7, A7 and D7 cleanly',
      'Hear how a seventh chord "wants" to move to another chord',
      'Play a twelve-bar blues in A from memory',
    ],
    steps: [
      text('What is a seventh chord?', `
        <p>A normal major chord sounds settled. Add one extra note &mdash; a particular note seven steps up the scale, slightly flattened &mdash; and the chord becomes a <strong>dominant seventh</strong>, written with a 7: E7, A7, D7.</p>
        <p>You do not need the theory yet. What matters is the <strong>sound</strong>: a seventh chord is a major chord with an itch. It feels unfinished, as if it is leaning towards the next chord. Blues, rock and roll, old film songs and folk music all use that tension constantly.</p>
        <p>The lovely part: on the guitar, these three seventh chords are <em>easier</em> than the major chords they come from. Mostly, you just lift a finger.</p>`),
      chord('E7', [
        'Play E major, then lift finger 3 off string 4. That is E7.',
        'Finger 2 stays on string 5, fret 2. Finger 1 stays on string 3, fret 1.',
        'Strum all six strings. The newly open 4th string is the "7" note — make sure it rings.',
      ], [
        'The open 4th string is muffled by a flat finger 2. Arch it so it clears the string below.',
        'Lifting the wrong finger and playing Em or E by accident. Compare with the diagram.',
      ]),
      chord('A7', [
        'Play A major, then lift the middle of your three fingers so string 3 rings open.',
        'In this fingering: finger 2 on string 4, fret 2 and finger 3 on string 2, fret 2, with string 3 open between them.',
        'Strum from the open 5th string. Leave string 6 out.',
      ], [
        'The open 3rd string is dead: one of the neighbouring fingers is leaning on it. Stand both fingers up on their tips.',
        'Hitting the low E string. It will not sound terrible, but the chord is cleaner from string 5.',
      ]),
      chord('D7', [
        'Finger 2 on string 3, fret 2. Finger 1 on string 2, fret 1. Finger 3 on string 1, fret 2.',
        'It is a little triangle pointing towards the headstock — the mirror image of D major.',
        'Strum only the thinnest four strings, starting from the open 4th string.',
      ], [
        'Fingers collapse and mute each other in the tight triangle. Bring your wrist forward a touch so the fingers come down more vertically.',
        'Confusing it with D major. In D7 the note on string 2 is at fret 1.',
      ]),
      exercise('Major, then seventh', 'E to E7, A to A7, D to D7 — one bar each. Listen to each chord become restless when it turns into a seventh.',
        song('l3-06-major-seventh', 'Major to seventh', 66, ['E', 'E7', 'A', 'A7', 'D', 'D7', 'A', 'A'], 'D-D-D-D-'), 0.7, 'wait'),
      text('Tension and release', `
        <p>Try this: strum E7 for a bar and stop. It hangs in the air. Now follow it with A. Relief!</p>
        <p>Each seventh chord pulls towards one particular "home":</p>
        <ul>
          <li><strong>E7 &rarr; A</strong> (or Am)</li>
          <li><strong>A7 &rarr; D</strong> (or Dm)</li>
          <li><strong>D7 &rarr; G</strong></li>
        </ul>
        <p>Songwriters use this all the time: the bar before a chorus arrives is very often a seventh chord, winding up the tension so the chorus feels like landing.</p>`),
      exercise('Sevenths leading home', 'A7 leans into D; D7 leans into G; E7 leans into Am. Feel each landing.',
        song('l3-06-leading-home', 'Leading home', 68, ['A7', 'D', 'D7', 'G', 'E7', 'Am', 'E7', 'Am'], 'D-DUD-DU'), 0.7, 'tempo'),
      changes(['A7', 'D7'], 24),
      text('The twelve-bar blues', `
        <p>The <strong>twelve-bar blues</strong> is a fixed, twelve-bar chord pattern that has carried thousands of songs &mdash; blues, rock and roll, early rock, jazz and plenty of film-music dance numbers. Musicians everywhere know it, which makes it the universal jam.</p>
        <p>In the key of A, using your three seventh chords, it goes:</p>
        <ul>
          <li>Bars 1&ndash;4: <strong>A7 &nbsp;A7 &nbsp;A7 &nbsp;A7</strong></li>
          <li>Bars 5&ndash;8: <strong>D7 &nbsp;D7 &nbsp;A7 &nbsp;A7</strong></li>
          <li>Bars 9&ndash;12: <strong>E7 &nbsp;D7 &nbsp;A7 &nbsp;E7</strong></li>
        </ul>
        <p>The final E7 is called the <strong>turnaround</strong>: it pulls you back to the top to go round again. Say the form aloud a few times; it is worth memorising for life.</p>`),
      exercise('Twelve-bar blues in A, slowly', 'Plain down-strums on each beat while you learn the order of the chords.',
        song('l3-06-blues-slow', 'Twelve-bar blues in A (slow)', 72, ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'], 'D-D-D-D-'), 0.7, 'tempo'),
      quiz(
        ask('How do you turn E major into E7?', ['Add your little finger on string 1', 'Lift finger 3 so string 4 rings open', 'Move the shape up one fret', 'Mute string 6'], 1,
          'Lifting finger 3 lets the open 4th string (the note D) ring, which is the "seventh" of the chord.'),
        ask('Which chord does D7 most naturally lead to?', ['G', 'E', 'A', 'Em'], 0,
          'D7 resolves to G. E7 resolves to A or Am, and A7 to D or Dm.'),
        ask('How many bars does one round of a standard blues last?', ['Eight', 'Ten', 'Twelve', 'Sixteen'], 2,
          'Twelve: four bars on the home chord, two away and two home, then a four-bar ending with the turnaround.'),
      ),
      exercise('Twelve-bar blues in A, with a strum', 'Same twelve bars with "down, down-up, down, down-up". Twice round. Try it without looking at the chord names the second time.',
        song('l3-06-blues-strum', 'Twelve-bar blues in A (strummed)', 80, ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'], 'D-DUD-DU', { repeat: 2 }), 0.7, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l3-07',
    title: 'More sevenths: G7, C7 and B7',
    summary: 'Three more seventh chords, including B7 — your first four-finger chord and the key that unlocks songs in E and E minor.',
    minutes: 16,
    goals: [
      'Play G7 and use it to lead into C',
      'Build B7 one finger at a time and change to and from Em and E',
      'Play a twelve-bar blues in E',
    ],
    steps: [
      chord('G7', [
        'Finger 3 on string 6, fret 3. Finger 2 on string 5, fret 2. Finger 1 on string 1, fret 1.',
        'It looks like a stretched-out C chord: the same diagonal line of three fingers, spread across all six strings.',
        'Strum all six strings. Strings 4, 3 and 2 ring open.',
      ], [
        'Finger 3 leans over and mutes string 5, or finger 2 mutes string 4. Keep your thumb behind the neck and the fingers arched.',
        'Reaching for string 1 pulls the other fingers out of place. Set fingers 3 and 2 first, then stretch finger 1 across.',
      ]),
      text('G7 leads to C', `
        <p>G7 is the chord that pulls home to <strong>C</strong>. And the change is friendly: both shapes are the same diagonal line, so each finger simply moves one string.</p>
        <p>From G7 to C: finger 3 moves from string 6 to string 5, finger 2 from string 5 to string 4, and finger 1 from string 1 to string 2. Practise it slowly as one squeezing motion.</p>`),
      exercise('C – G7 – C', 'Feel G7 lean back into C. Strum C from string 5; G7 uses all six.',
        song('l3-07-c-g7', 'C and G7', 68, ['C', 'C', 'G7', 'G7', 'C', 'G7', 'C', 'C'], 'D-DUD-DU'), 0.7, 'tempo'),
      chord('C7', [
        'Play your normal C chord, then add your little finger on string 3, fret 3.',
        'Strum from string 5. Leave string 6 out.',
        'C7 leads to F. You will meet F in the next level, so for now just get to know the shape and its sound.',
      ], [
        'The little finger lands flat and mutes string 2. Bring it down on its tip, close to the fret.',
        'Adding the little finger makes the other fingers shift. Hold C firmly first; add the little finger last.',
      ]),
      text('B7: your first four-finger chord', `
        <p><strong>B7</strong> is the chord that leads home to <strong>E</strong> and <strong>Em</strong>. Because so many guitar songs are in E or E minor, B7 turns up constantly. It is also the first open chord that uses all four fingers, so be patient with it; it usually takes a week or so to feel natural.</p>
        <p>Build it in this order:</p>
        <ul>
          <li>Finger 2 on string 5, fret 2.</li>
          <li>Finger 1 on string 4, fret 1.</li>
          <li>Finger 3 on string 3, fret 2.</li>
          <li>Little finger on string 1, fret 2. String 2 rings open between fingers 3 and 4.</li>
        </ul>
        <p>Do not strum string 6. Fingers 1, 2 and 3 on their own look just like a D7 shape moved over towards the thick strings; the little finger completes the chord.</p>`),
      chord('B7', [
        'Place fingers 2, 1 and 3 first as a group, then add the little finger on string 1.',
        'Keep every finger arched; the open 2nd string must ring between fingers 3 and 4.',
        'Strum from string 5 down. Let your thumb tip touch string 6 to keep it quiet.',
        'If the little finger will not cooperate yet, play the chord without it for a few days. It still works.',
      ], [
        'Open string 2 is muted by the underside of finger 3 or the little finger. Push your wrist slightly forward so the fingers stand taller.',
        'Pressing far too hard because the shape feels insecure. Check each string singly, then relax until just before it buzzes.',
        'Strumming the low E string, which clashes a little. Start from string 5.',
      ]),
      text('The Em ↔ B7 change', `
        <p>There is a helpful anchor here. In Em, finger 2 sits on string 5, fret 2. In B7, finger 2 is on string 5, fret 2 as well. <strong>Finger 2 never moves.</strong></p>
        <p>Keep it pressed down as a pivot and let the other fingers arrange themselves around it. The same anchor works for E major to B7.</p>`),
      changes(['Em', 'B7'], 18),
      exercise('Em and B7', 'Two bars each, slow down-strums. Keep finger 2 planted throughout.',
        song('l3-07-em-b7', 'Em and B7', 64, ['Em', 'Em', 'B7', 'B7', 'Em', 'B7', 'Em', 'Em'], 'D-D-D-D-'), 0.65, 'wait'),
      exercise('E-minor ballad: Lantern Street', 'An original progression in E minor. B7 at the end of each line pulls back to Em.',
        song('l3-07-lantern-street', 'Lantern Street', 68, ['Em', 'Am', 'B7', 'Em', 'Em', 'C', 'B7', 'Em'], 'D-DUD-DU', { repeat: 2 }), 0.65, 'tempo'),
      quiz(
        ask('Which finger stays in place when you change between Em and B7?', ['Finger 1', 'Finger 2, on string 5 at fret 2', 'Finger 3', 'None of them'], 1,
          'Finger 2 is on string 5, fret 2 in both chords. Use it as an anchor.'),
        ask('G7 most naturally leads to which chord?', ['D', 'Em', 'C', 'A'], 2,
          'G7 pulls home to C, just as B7 pulls to E and D7 pulls to G.'),
      ),
      text('The blues in a new key', `
        <p>The twelve-bar pattern works in any key. Here it is in <strong>E</strong>, using E7, A7 and B7:</p>
        <ul>
          <li>Bars 1&ndash;4: <strong>E7 &nbsp;E7 &nbsp;E7 &nbsp;E7</strong></li>
          <li>Bars 5&ndash;8: <strong>A7 &nbsp;A7 &nbsp;E7 &nbsp;E7</strong></li>
          <li>Bars 9&ndash;12: <strong>B7 &nbsp;A7 &nbsp;E7 &nbsp;B7</strong></li>
        </ul>
        <p>Same shape as the blues in A: home chord, the chord that steps away, and the chord that pulls back. Only the letter names have changed.</p>`),
      exercise('Twelve-bar blues in E', 'The deep, classic guitar blues key. E7 uses all six strings — enjoy the low rumble.',
        song('l3-07-blues-e', 'Twelve-bar blues in E', 76, ['E7', 'E7', 'E7', 'E7', 'A7', 'A7', 'E7', 'E7', 'B7', 'A7', 'E7', 'B7'], 'D-DUD-DU', { repeat: 2 }), 0.65, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l3-08',
    title: 'Three in a bar: waltz time',
    summary: 'Not every song counts to four. Learn 3/4 time, the lilting waltz feel behind lullabies, folk songs and many old film melodies.',
    minutes: 14,
    goals: [
      'Count and feel bars of three beats',
      'Play "strong-weak-weak" and a flowing 3/4 strumming pattern',
      'Play a complete waltz with chord changes',
    ],
    steps: [
      text('What is 3/4 time?', `
        <p>Everything you have played so far has four beats in each bar. That is called <strong>4/4 time</strong>, and most pop and rock uses it.</p>
        <p>Some music has <strong>three</strong> beats in each bar: <strong>1 2 3, 1 2 3</strong>. That is <strong>3/4 time</strong>, often called <strong>waltz time</strong> after the dance. It sways rather than marches.</p>
        <p>You know this feel already from lullabies, birthday songs, hymns, many folk songs, and a good number of older, romantic film songs. Try counting "<strong>ONE</strong> two three, <strong>ONE</strong> two three" while swaying gently side to side; that sway is the whole point.</p>`),
      strum('D-D-D-', 80, [
        'Three down-strums per bar. Count "1 2 3".',
        'Make beat 1 strong and beats 2 and 3 lighter: STRONG-weak-weak.',
        'A classic trick: on beat 1 strum mostly the bass strings, on beats 2 and 3 only the thin strings. "Boom, chick, chick."',
      ], 3),
      exercise('Strong-weak-weak', 'Three down-strums in each bar: G, G, C, G. Lean on beat 1.',
        { id: 'l3-08-swk', title: 'Strong-weak-weak', bpm: 80, beatsPerBar: 3, kind: 'chords', bars: ['G', 'G', 'C', 'G', 'G', 'G', 'D', 'G'], pattern: 'D-D-D-' }, 0.7, 'tempo'),
      strum('D-DUDU', 76, [
        '"Down, down-up, down-up." Count "1, 2 &, 3 &".',
        'The pendulum rule is unchanged: numbers down, "ands" up.',
        'Beat 1 rings long, then beats 2 and 3 ripple along.',
      ], 3),
      exercise('Flowing waltz strum', 'Am, Dm, E, Am with "down, down-up, down-up". Keep the sway.',
        { id: 'l3-08-flow', title: 'Flowing waltz', bpm: 76, beatsPerBar: 3, kind: 'chords', bars: ['Am', 'Dm', 'E', 'Am', 'Am', 'Dm', 'E7', 'Am'], pattern: 'D-DUDU' }, 0.7, 'tempo'),
      quiz(
        ask('How many beats are in each bar of 3/4 time?', ['Two', 'Three', 'Four', 'Six'], 1,
          'Three: "1 2 3, 1 2 3", with the first beat of each bar the strongest.'),
        ask('In the 3/4 pattern "D-DUDU", how do you count it?', ['1 & 2, 3 &', '1, 2 &, 3 &', '1 & 2 & 3', '1, 2, 3 & 4'], 1,
          'A long beat 1, then down-up on beat 2 and down-up on beat 3.'),
      ),
      text('Counting the bars as well as the beats', `
        <p>In 3/4 it is easy to lose track of how long you have been on a chord. A trick musicians use: replace the "1" with the bar number.</p>
        <p>"<strong>1</strong> 2 3, <strong>2</strong> 2 3, <strong>3</strong> 2 3, <strong>4</strong> 2 3". Now you always know which bar of the line you are in.</p>`),
      exercise('Waltz: The Garden Swing', 'An original sixteen-bar waltz. The first line is repeated with a different ending.',
        { id: 'l3-08-garden-swing', title: 'The Garden Swing', bpm: 84, beatsPerBar: 3, kind: 'chords',
          bars: ['G', 'G', 'Em', 'Em', 'C', 'C', 'D', 'D7', 'G', 'G', 'Em', 'Em', 'C', 'D7', 'G', 'G'], pattern: 'D-DUDU' }, 0.7, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l3-09',
    title: 'Muted strums, dynamics and counting aloud',
    summary: 'Add a drummer to your guitar with percussive "chuck" strums, learn to play loud and soft on purpose, and finish the level with a complete song.',
    minutes: 20,
    goals: [
      'Play a muted, percussive strum on beats 2 and 4',
      'Control your volume: soft verses, strong choruses',
      'Strum a full pattern while counting aloud',
      'Play a complete song with two different strumming patterns',
    ],
    steps: [
      text('The muted strum', `
        <p>A <strong>muted strum</strong> is a strum where the strings make a short, dry "chk" instead of ringing. In this app it is written <strong>x</strong> and shown as a cross on the highway.</p>
        <p>It turns your guitar into a drum kit as well as a harmony instrument. Put a "chk" on beats 2 and 4 &mdash; where a drummer plays the snare &mdash; and suddenly even one guitar sounds like a band.</p>
        <p>There are two ways to make the sound. Start with the first; it is much easier.</p>
        <ul>
          <li><strong>Fretting-hand mute (easiest).</strong> Keep your fingers in the chord shape but relax the pressure so they rest on the strings without pushing them down to the frets. Strum: "chk". Squeeze again and the chord rings.</li>
          <li><strong>Palm "chuck" (classic).</strong> As you strum down, let the fleshy side of your strumming hand land on the strings at the same instant as the pick. Pick and palm arrive together: "chuck". This takes practice; come back to it over the coming weeks.</li>
        </ul>`),
      text('Squeeze and release', `
        <p>Try the fretting-hand mute now, without any rhythm:</p>
        <ul>
          <li>Hold Em and strum. It rings.</li>
          <li>Relax your fingers so they only touch the strings. Strum. "Chk."</li>
          <li>Squeeze. Ring. Relax. Chk.</li>
        </ul>
        <p>With open chords like Em, some open strings will keep ringing unless you also let a spare finger, or the edge of your fretting hand, touch them. Do not worry about perfect silence; a short, mostly dead sound is fine.</p>
        <p><strong>Common problem:</strong> lifting the fingers right off the strings. Then the open strings ring loudly instead of going "chk". Stay in contact; just stop pressing.</p>`),
      strum('D-x-D-x-', 72, [
        '"Ring, chk, ring, chk." Chord on beats 1 and 3, muted strum on 2 and 4.',
        'Squeeze for the chord, relax for the mute. Your fretting hand pulses in time.',
        'All four strums are down-strums; ghost the "ands".',
      ]),
      exercise('Backbeat: ring, chk, ring, chk', 'Em then Am, two bars each. For muted strums the app only checks your timing, so focus on the pulse.',
        song('l3-09-backbeat', 'Backbeat', 72, ['Em', 'Em', 'Am', 'Am'], 'D-x-D-x-', { repeat: 2 }), 0.7, 'tempo'),
      strum('D-xU-UxU', 66, [
        'The big pattern with a "chk" on beats 2 and 4: "down, chk-up, (miss) up, chk-up".',
        'Relax the fingers just before each x and squeeze again straight after.',
        'This one is a stretch goal. If it feels like patting your head and rubbing your tummy, that is normal.',
      ]),
      exercise('Percussive pattern', 'G and C, two bars each. Slow is fine; use the speed slider.',
        song('l3-09-percussive', 'Percussive strum', 66, ['G', 'G', 'C', 'C'], 'D-xU-UxU', { repeat: 2 }), 0.65, 'tempo'),
      text('Dynamics: loud and soft on purpose', `
        <p><strong>Dynamics</strong> means how loudly or softly you play, and how that changes during a song. It is the difference between music that feels alive and music that drones.</p>
        <p>You control volume with the strumming hand:</p>
        <ul>
          <li><strong>Softer:</strong> lighter grip on the pick, a smaller swing, fewer strings (mostly the thin ones), and strum nearer the fretboard for a rounder tone.</li>
          <li><strong>Louder:</strong> a bigger swing from the forearm, all the strings, and strum nearer the bridge for a brighter tone. Louder does not mean tenser &mdash; keep the wrist loose.</li>
        </ul>
        <p>A simple plan that suits most songs: <strong>verses at about half volume, choruses at three-quarters</strong>, and never your absolute maximum. Leave yourself room to grow.</p>
        <p>Within each bar, add small <strong>accents</strong>: beat 1 a little stronger in gentle songs; beats 2 and 4 stronger in rock and upbeat numbers.</p>
        <p><em>The app does not score loudness</em> &mdash; only timing and chords &mdash; so this is between you and your ears. The next step records a few seconds so you can hear what your dynamics really sound like.</p>`),
      exercise('Soft bars, strong bars', 'Four bars as quietly as you can while keeping perfect time, then four bars strong. The tempo must not change when the volume does.',
        song('l3-09-soft-strong', 'Soft then strong', 72, ['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'D'], 'D-DU-UDU'), 0.7, 'tempo'),
      { type: 'drill', drill: 'record', title: 'Hear your own dynamics', seconds: 14,
        intro: 'The app cannot score loud and soft, so be your own teacher. Record two bars of G as softly as you can followed by two bars strong, then listen back.',
        listenFor: [
          'Is the quiet half really quiet, or just a little less loud? Aim for a difference anyone would notice from the next room.',
          'Did the speed stay the same when the volume changed? Getting louder must not make you faster.',
          'In the soft bars, can you still hear every strum of the pattern, the up-strums too?',
        ],
        chart: song('l3-09-dynamics-reference', 'Two soft bars, two strong bars', 72, ['G', 'G', 'G', 'G'], 'D-DU-UDU') },
      text('Counting aloud while you play', `
        <p>Counting aloud while strumming feels awkward, which is exactly why it is valuable. When you can speak the count over a pattern, the rhythm has moved from your thinking brain into your body &mdash; and that is what frees you to sing, or simply to enjoy playing, later on.</p>
        <p>Build it up:</p>
        <ul>
          <li>Say just the numbers, "1 2 3 4", over the big pattern.</li>
          <li>Then say all the eighths, "1 &amp; 2 &amp; 3 &amp; 4 &amp;", including the ones you do not strum.</li>
          <li>Finally, hum any tune or say any sentence while the hand keeps going.</li>
        </ul>
        <p>If the strumming falls apart the moment you open your mouth, slow down by a third and try again. This is a skill that arrives suddenly after a few days of trying.</p>`),
      exercise('Count out loud', 'Play the big pattern on G, C, G, D while saying "1 & 2 & 3 & 4 &" aloud for the whole exercise.',
        song('l3-09-count-aloud', 'Counting aloud', 68, ['G', 'C', 'G', 'D'], 'D-DU-UDU', { repeat: 2 }), 0.7, 'tempo'),
      quiz(
        ask('What does an "x" in a strumming pattern mean?', ['Skip the strum entirely', 'A muted, percussive strum', 'An extra loud strum', 'Strum with your thumb'], 1,
          'An x is a muted strum: the strings are damped so you hear a short, dry "chk".'),
        ask('On which beats does the muted strum usually go to imitate a snare drum?', ['1 and 3', '2 and 4', 'Only beat 1', 'Every "and"'], 1,
          'Beats 2 and 4 are the backbeat, where a drummer hits the snare.'),
        ask('You want to play more quietly. What should you NOT do?', ['Use a smaller strumming motion', 'Hold the pick more lightly', 'Slow the tempo down', 'Strum fewer strings'], 2,
          'Volume and tempo are separate. Getting quieter must not make you slower, and getting louder must not make you faster.'),
      ),
      text('Level piece: Kite Season', `
        <p>Time to put Level 3 together in one original song with two sections:</p>
        <ul>
          <li><strong>Verse</strong> (first eight bars): gentle "down, down-up" strum. Play softly.</li>
          <li><strong>Chorus</strong> (last eight bars): the big D-DU-UDU pattern. Play stronger.</li>
        </ul>
        <p>The verse ends on D7, which pulls you into the chorus. Listen for that lift.</p>`),
      exercise('Level piece: Kite Season', 'Verse soft, chorus strong. The strumming pattern changes at bar 9.',
        song('l3-09-paper-boats', 'Kite Season', 76, [
          { chord: 'G', pattern: 'D-DUD-DU' }, { chord: 'Em', pattern: 'D-DUD-DU' }, { chord: 'C', pattern: 'D-DUD-DU' }, { chord: 'D', pattern: 'D-DUD-DU' },
          { chord: 'G', pattern: 'D-DUD-DU' }, { chord: 'Em', pattern: 'D-DUD-DU' }, { chord: 'C', pattern: 'D-DUD-DU' }, { chord: 'D7', pattern: 'D-D-D-DU' },
          'G', 'D', 'Em', 'C', 'G', 'D', ['C', 'D7'], { chord: 'G', pattern: 'D-------' },
        ], 'D-DU-UDU'), 0.7, 'tempo'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'l3-10',
    title: 'Triplets and the shuffle',
    summary: 'Divide the beat into three instead of two, then play only the first and last of each three: the loping long-short swing behind every blues, most early rock and roll, and a good many old film songs.',
    minutes: 14,
    goals: [
      'Count and strum triplets: three even strums per beat',
      'Play the shuffle strum, long-short, long-short',
      'Hear the difference between straight and swung eighth notes',
      'Play a twelve-bar blues with a shuffle feel',
    ],
    steps: [
      text('Three in a beat', `
        <p>Until now every beat has been cut in <strong>two</strong>: "1 &amp; 2 &amp; 3 &amp; 4 &amp;". There is a second way to cut it: in <strong>three</strong>. Three even notes in the space of one beat are called a <strong>triplet</strong>.</p>
        <p>Count them <strong>"1-and-a, 2-and-a, 3-and-a, 4-and-a"</strong>, or say a three-syllable word on every beat: <em>"straw-ber-ry, straw-ber-ry"</em>. Tap your foot only on the numbers.</p>
        <p>It is not the same as 3/4 time. A waltz has three <em>beats</em> in a bar. Here there are still four beats in the bar, your foot still taps four times, and each tap is divided into three.</p>
        <p>In the app a bar of triplets has <strong>twelve slots</strong> (four beats times three), so the count under the pattern reads 1 · · 2 · · 3 · · 4 · ·.</p>`),
      strum('D--D--D--D--', 66, [
        'First just the beats: four down-strums, but count "1-and-a 2-and-a" out loud in between so you feel the three.',
        'Keep the spoken triplets perfectly even, like a train on its rails.',
      ]),
      strum('DDDDDDDDDDDD', 60, [
        'Now strum every slot: twelve small, even down-strums in a bar. Lean a little on the first of each three.',
        'Small movements from the wrist. If your arm tires, the strums are too big.',
      ]),
      exercise('Triplets on E minor', 'Two bars of beats only, then two bars of full triplets. The beat must not speed up when the triplets start: three strums fit inside each foot-tap.',
        song('l3-10-triplets-em', 'Triplets on E minor', 60, [
          { chord: 'Em', pattern: 'D--D--D--D--' }, { chord: 'Em', pattern: 'D--D--D--D--' }, 'Em', 'Em',
          { chord: 'Am', pattern: 'D--D--D--D--' }, { chord: 'Am', pattern: 'D--D--D--D--' }, 'Am', { chord: 'Em', pattern: 'D-----------' },
        ], 'DDDDDDDDDDDD'), 0.6, 'tempo'),
      text('The shuffle: leave out the middle one', `
        <p>Play only the <strong>first</strong> and the <strong>third</strong> strum of every triplet and you have the <strong>shuffle</strong>: <em>long</em>-short, <em>long</em>-short. Say "<strong>dah</strong>-da <strong>dah</strong>-da", or "<strong>hump</strong>-ty <strong>dump</strong>-ty".</p>
        <ul>
          <li>The long one is a <strong>down</strong>-strum, on the beat.</li>
          <li>The short one is an <strong>up</strong>-strum, late in the beat: later than the "&amp;" you know, and lazier.</li>
          <li>The hand still swings down-up like a pendulum. It just lingers at the bottom of each swing.</li>
        </ul>
        <p>Musicians call ordinary eighth notes <strong>straight</strong> and shuffle eighth notes <strong>swung</strong>. Songbooks often write a shuffle with ordinary eighth notes and the word "shuffle" or "swing" at the top. Now you know what that word asks for.</p>`),
      strum('D-UD-UD-UD-U', 72, [
        'Down on the number, up just before the next number. Nothing in the middle.',
        'Do not rush the up-strum. If it creeps earlier it turns back into straight eighths.',
        'Brush the up-strum lightly across the thin strings; let the down-strum carry the weight.',
      ]),
      exercise('Shuffle on A7', 'Four bars of A7, long-short all the way. Count "1 (and) a 2 (and) a" and play on the 1 and the "a".',
        song('l3-10-shuffle-a7', 'Shuffle on A7', 72, ['A7', 'A7', 'A7', { chord: 'A7', pattern: 'D-UD-UD-----' }], 'D-UD-UD-UD-U', { repeat: 2 }), 0.6, 'tempo'),
      text('Straight or swung? Listen for it', `
        <p>The quickest way to feel the difference is to play both back to back. In the next exercise the first two bars are <strong>straight</strong> (the up-strum exactly halfway through the beat) and the next two are <strong>swung</strong> (the up-strum late).</p>
        <p>From now on, when you listen to music, ask: is it straight or swung? Blues, rock and roll, boogie-woogie and jazz swing. Most pop, rock ballads and film ballads are straight. Marching-band and cabaret-style film numbers often swing.</p>
        <p><em>The app judges where each strum lands</em>, so it does notice a shuffle played straight: the up-strums will be marked early.</p>`),
      exercise('Straight, then swung', 'Bars 1 and 2: straight eighth notes. Bars 3 and 4: the shuffle. Same chord, same speed; only the up-strums move.',
        song('l3-10-straight-swung', 'Straight, then swung', 72, [
          { chord: 'E7', pattern: 'DUDUDUDU' }, { chord: 'E7', pattern: 'DUDUDUDU' }, 'E7', 'E7',
          { chord: 'A7', pattern: 'DUDUDUDU' }, { chord: 'A7', pattern: 'DUDUDUDU' }, 'A7', 'A7',
        ], 'D-UD-UD-UD-U'), 0.6, 'tempo'),
      quiz(
        ask('How many triplet strums fit in one bar of 4/4?', ['Six', 'Eight', 'Twelve', 'Sixteen'], 2,
          'Four beats, three strums in each: twelve.'),
        ask('In a shuffle, which strums of each triplet do you play?', ['All three', 'The first and the second', 'The first and the third', 'Only the middle one'], 2,
          'First and third: long-short. Leaving out the middle one is what makes it lope.'),
        ask('Compared with a straight "&", the up-strum of a shuffle arrives…', ['Earlier', 'At the same moment', 'Later', 'Not at all'], 2,
          'Later: two thirds of the way through the beat and not halfway.'),
      ),
      exercise('Monsoon Shuffle (twelve-bar blues in E)', 'An original twelve-bar shuffle with E7, A7 and B7. Lean on the down-strums and let the up-strums be small. Play it round twice.',
        song('l3-10-monsoon-shuffle', 'Monsoon Shuffle', 76, ['E7', 'E7', 'E7', 'E7', 'A7', 'A7', 'E7', 'E7', 'B7', 'A7', 'E7', { chords: ['E7', 'B7'], pattern: 'D-UD-UD-----' }], 'D-UD-UD-UD-U', { repeat: 2 }), 0.6, 'tempo'),
    ],
  },
];

export default {
  level: 3,
  title: 'Strumming & rhythm',
  description: 'Up-strums, eighth notes and the most useful strumming pattern in the world; D minor, seventh chords and the twelve-bar blues; waltz time, percussive strums and playing with dynamics.',
  lessons,
};
