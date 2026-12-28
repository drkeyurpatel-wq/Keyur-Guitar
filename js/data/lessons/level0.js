// data/lessons/level0.js — Level 0 "Start here": from opening the case to a first tune.
// Schema: docs/ARCHITECTURE.md → Content. Validated by tests/data.test.js.
// Conventions: string 6 = low E (thickest) … string 1 = high e. Notes are [string, fret, beats].

const OPEN_STRING_MARKERS = [
  { string: 6, fret: 0, label: 'E' },
  { string: 5, fret: 0, label: 'A' },
  { string: 4, fret: 0, label: 'D' },
  { string: 3, fret: 0, label: 'G' },
  { string: 2, fret: 0, label: 'B' },
  { string: 1, fret: 0, label: 'e' },
];

export default {
  level: 0,
  title: 'Start here',
  description: 'Meet the guitar, hold it comfortably, tune it, learn to read the screen and play your very first notes and tune.',
  lessons: [
    // ------------------------------------------------------------------------------------------
    {
      id: 'l0-01',
      title: 'Welcome — meet your guitar',
      summary: 'How this course works, the parts of the guitar, the names of the six strings, and a first hello to the app that listens.',
      minutes: 10,
      goals: [
        'Know how the lessons, the game and the listening work together',
        'Name the main parts of an acoustic guitar',
        'Know the six strings by number and by name',
        'Let the app hear your guitar for the first time',
      ],
      steps: [
        {
          type: 'text',
          title: 'Welcome. You can do this.',
          html: `
<p>Hello, and welcome. You are about to learn the guitar from the very beginning, as an adult, for fun. That is a wonderful thing to do, and you do not need talent, long fingers or a musical childhood. You need a guitar, a few minutes most days, and a little patience with yourself.</p>
<p>Here is how we will work together:</p>
<ul>
<li><strong>Short lessons.</strong> Each one takes 8 to 20 minutes and teaches one small thing.</li>
<li><strong>You always play.</strong> Every lesson ends with something you play while the app listens through the microphone and tells you how it went.</li>
<li><strong>Game-style practice.</strong> Notes and chords travel down the screen towards a line. You play each one as it arrives. It is fun, and it quietly trains your timing.</li>
<li><strong>No rush.</strong> Repeat any lesson as often as you like. Repeating is not failing. It is exactly how guitar is learned.</li>
</ul>
<p>By the end of this first level you will hold the guitar comfortably, tune it yourself, read everything on the screen and play a real little tune. Later levels bring chords, strumming, and songs in the Hindi film and pop/rock styles you enjoy.</p>`,
        },
        {
          type: 'text',
          title: 'Before we start: three practical things',
          html: `
<p><strong>1. Find a quiet spot.</strong> The app listens with your device's microphone. A fan right beside you, a TV or a busy room makes its job harder. Put the phone, tablet or laptop about an arm's length in front of the guitar.</p>
<p><strong>2. Headphones help.</strong> The app can play a guide sound and a click. If those come out of a loudspeaker, the microphone hears them too and may get confused. Earphones solve this. If you have none, simply keep the volume low.</p>
<p><strong>3. Left-handed?</strong> Most left-handed people still play a normal guitar, but if you own a left-handed guitar, open <strong>Settings</strong> and switch on <strong>Left-handed guitar</strong>. Every picture in the app will flip to match you. In the text, "fretting hand" means the hand on the neck and "strumming hand" means the hand over the sound hole, whichever side that is for you.</p>`,
        },
        {
          type: 'figure',
          figure: 'anatomy',
          caption: 'Your acoustic guitar. Find each labelled part on your own instrument and touch it as you read the next page.',
        },
        {
          type: 'text',
          title: 'A quick tour of the parts',
          html: `
<p>You do not have to memorise all of this now. Read it once with the guitar on your lap, and come back whenever a word puzzles you.</p>
<ul>
<li><strong>Body</strong> — the big hollow wooden box. It makes the sound loud.</li>
<li><strong>Sound hole</strong> — the round hole in the top. You strum over or near it.</li>
<li><strong>Bridge and saddle</strong> — where the strings are fixed to the body. The thin white strip is the saddle.</li>
<li><strong>Neck</strong> — the long part your fretting hand holds.</li>
<li><strong>Fretboard</strong> — the flat front face of the neck where you press the strings.</li>
<li><strong>Frets</strong> — the thin metal strips across the fretboard. The spaces between them are numbered: the space nearest the head is fret 1, the next is fret 2, and so on.</li>
<li><strong>Nut</strong> — the small white bar with six grooves where the neck meets the head.</li>
<li><strong>Headstock</strong> — the top end of the guitar.</li>
<li><strong>Tuning pegs</strong> — the six knobs on the headstock. Turning one tightens or loosens one string.</li>
</ul>
<p>The dots on the fretboard (usually at frets 3, 5, 7, 9 and a double dot at 12) are just signposts so you can find your place quickly.</p>`,
        },
        {
          type: 'text',
          title: 'Six strings: numbers and names',
          html: `
<p>Guitarists number the strings from thin to thick. This feels backwards at first, so read slowly:</p>
<ul>
<li><strong>String 1</strong> is the <strong>thinnest</strong>. It is nearest the floor when you hold the guitar. Its note is a high <strong>E</strong> (we write it as a small <strong>e</strong>).</li>
<li><strong>String 2</strong> is <strong>B</strong>.</li>
<li><strong>String 3</strong> is <strong>G</strong>.</li>
<li><strong>String 4</strong> is <strong>D</strong>.</li>
<li><strong>String 5</strong> is <strong>A</strong>.</li>
<li><strong>String 6</strong> is the <strong>thickest</strong>. It is nearest your face. Its note is a low <strong>E</strong>.</li>
</ul>
<p>From thick to thin that reads <strong>E A D G B e</strong>. A silly sentence helps: <strong>E</strong>ddie <strong>A</strong>te <strong>D</strong>ynamite, <strong>G</strong>ood <strong>B</strong>ye <strong>E</strong>ddie.</p>
<p>One more trap: when guitarists say a string or note is <strong>"higher"</strong>, they mean higher in <em>sound</em>, like a child's voice compared with a grown man's. So the "high e" string is the thin one near the floor, and the "low E" is the thick one near your chin.</p>`,
        },
        {
          type: 'figure',
          figure: 'fretboard',
          caption: 'The six open strings. "Open" means you play the string without pressing it anywhere. String 6 (low E) is the thickest, string 1 (high e) the thinnest.',
          markers: OPEN_STRING_MARKERS,
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Which string is string 1?',
              options: ['The thinnest string, nearest the floor', 'The thickest string, nearest your face', 'Whichever string you play first'],
              answer: 0,
              explain: 'Strings are numbered from thin to thick. String 1 is the thin high e, string 6 is the thick low E.',
            },
            {
              q: 'From the thickest string to the thinnest, the open strings are…',
              options: ['A B C D E F', 'E A D G B e', 'e B G D A E'],
              answer: 1,
              explain: 'E A D G B e: Eddie Ate Dynamite, Good Bye Eddie. The third answer is the same strings read from thin to thick.',
            },
            {
              q: 'A friend says "play a higher note". What do they mean?',
              options: ['A note that sounds higher in pitch', 'A note on a string closer to the ceiling', 'A louder note'],
              answer: 0,
              explain: 'Higher always means higher in sound. On the guitar the higher-sounding strings are actually the ones nearer the floor.',
            },
            {
              q: 'What do the tuning pegs do?',
              options: ['They hold the strap', 'They change the volume', 'Each one tightens or loosens one string, which changes its note'],
              answer: 2,
              explain: 'Tighter string, higher note. Looser string, lower note. You will use the pegs in the next lesson.',
            },
          ],
        },
        {
          type: 'text',
          title: 'Say hello to the listener',
          html: `
<p>Time to make a sound. The next page opens the app's <strong>tuner</strong>. For now we are not going to adjust anything. We only want you and the app to meet.</p>
<ul>
<li>When your browser asks for permission to use the microphone, choose <strong>Allow</strong>. Nothing is recorded or sent anywhere. The sound is analysed on your device only.</li>
<li>Rest the guitar on your lap in any way that feels safe. With the soft pad of your thumb, push down through the <strong>thickest string</strong> near the sound hole and let it ring.</li>
<li>Watch the screen. It should show a note name close to <strong>E</strong>. Try each string in turn and see what the app hears.</li>
</ul>
<p>If the names are not E, A, D, G, B, E, do not worry at all. It only means the guitar is out of tune, which every guitar is, every day. Fixing that is the very next lesson.</p>`,
        },
        { type: 'drill', drill: 'tuner', listenOnly: true },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l0-02',
      title: 'Tune your guitar',
      summary: 'Use the built-in tuner to bring all six strings to the right notes, safely and without guesswork.',
      minutes: 15,
      goals: [
        'Understand what "flat" and "sharp" mean',
        'Tune all six strings with the built-in tuner',
        'Know how to avoid over-tightening a string',
        'Play the six open strings and have the app recognise each one',
      ],
      steps: [
        {
          type: 'text',
          title: 'Why tuning comes first, every time',
          html: `
<p>A guitar that is out of tune sounds wrong even when you do everything right. Many beginners think "I sound terrible" when the real problem is only the tuning.</p>
<p>Strings drift all the time. New strings stretch, and heat, cold and humidity move the wood. So guitarists tune <strong>every time they pick up the instrument</strong>. It takes one minute once you are used to it. Make it your little ritual: sit down, tune, then play.</p>`,
        },
        {
          type: 'text',
          title: 'Flat, sharp and in tune',
          html: `
<p>Three words you will see on the tuner:</p>
<ul>
<li><strong>Flat</strong> — the string sounds a little too <strong>low</strong>. It is too loose. You need to <strong>tighten</strong> it.</li>
<li><strong>Sharp</strong> — the string sounds a little too <strong>high</strong>. It is too tight. You need to <strong>loosen</strong> it.</li>
<li><strong>In tune</strong> — the needle sits in the middle and the display turns green.</li>
</ul>
<p>The tuner also shows a number in <strong>cents</strong>. A cent is a tiny slice of pitch. Within about 5 cents of the middle is excellent. Do not chase a perfect zero. The needle always wobbles a little.</p>`,
        },
        {
          type: 'figure',
          figure: 'anatomy',
          caption: 'Follow each string with your finger from the bridge, over the nut, to its own tuning peg. That is the peg that tunes that string.',
        },
        {
          type: 'text',
          title: 'How to tune one string',
          html: `
<ul>
<li><strong>Find the right peg.</strong> Follow the string up to the headstock with your finger. Turning the wrong peg is the most common beginner mistake, and the most frustrating.</li>
<li><strong>Pluck the string once</strong> and let it ring. Do not keep hitting it. One clear note every couple of seconds is best.</li>
<li><strong>Check the note name first.</strong> The tuner shows the letter it hears. For string 6 you want <strong>E</strong>. If it shows D or D sharp, you are below the target, so tighten. If it shows F, you are above, so loosen.</li>
<li><strong>Turn the peg slowly</strong> while the string rings, and watch the needle move. If it moves away from the middle, turn the other way. A small turn makes a big difference.</li>
<li><strong>Tune up to the note.</strong> If the string is sharp, loosen it until it is a little flat, then tighten gently back up to the middle. A string tuned upwards stays in tune much longer.</li>
</ul>
<p>Work from string 6 down to string 1: <strong>E, A, D, G, B, e</strong>. Then go round once more, because tightening one string slightly changes the others.</p>`,
        },
        {
          type: 'text',
          title: 'Staying safe: do not snap a string',
          html: `
<p>Strings rarely break during normal tuning, but they can if you tighten far past the correct note. Three habits keep you safe:</p>
<ul>
<li>If the string already feels <strong>very tight</strong> and the tuner still says you are far below the note, stop. You are probably turning the peg of a different string, or the tuner is hearing a different string. Check again with your finger.</li>
<li>If the letter on the tuner is <strong>nowhere near</strong> the one you want, loosen first. It is always safe to go down.</li>
<li>Keep your face away from the strings while you turn the pegs.</li>
</ul>
<p>If a string does break one day, it is a small thing. Strings are cheap and meant to be replaced. The handbook explains how to change them.</p>`,
        },
        { type: 'drill', drill: 'tuner' },
        {
          type: 'quiz',
          questions: [
            {
              q: 'The tuner says your A string is flat. What do you do?',
              options: ['Tighten the string a little', 'Loosen the string a little', 'Press harder on the string'],
              answer: 0,
              explain: 'Flat means too low, which means too loose. Tighten slowly until the needle reaches the middle.',
            },
            {
              q: 'You are tuning string 4 (D) and the tuner shows the letter A. What is the safest thing to do?',
              options: [
                'Keep tightening until it changes to D',
                'Stop, make sure you are turning the peg for string 4, and loosen if the string feels very tight',
                'Ignore it and move on to the next string',
              ],
              answer: 1,
              explain: 'A letter far from the one you expect usually means the wrong peg or the wrong string. Check first. Tightening blindly is how strings break.',
            },
            {
              q: 'Why do guitarists "tune up to the note"?',
              options: ['It is louder', 'The string holds its tuning better when the last movement was a tightening one', 'It is only a superstition'],
              answer: 1,
              explain: 'When you finish by tightening, there is no slack left around the peg, so the string does not slip flat as you play.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Six open strings, one by one',
          instructions:
            'Your guitar is in tune, so let us prove it. Pluck each open string once with the pad of your thumb, from the thickest (string 6) to the thinnest (string 1). The game waits for you, so there is no hurry. Let every note ring.',
          chart: {
            id: 'l0-02-open-strings',
            title: 'Six open strings',
            bpm: 60,
            kind: 'notes',
            notes: [[6, 0, 2], [5, 0, 2], [4, 0, 2], [3, 0, 2], [2, 0, 2], [1, 0, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l0-03',
      title: 'Sit comfortably, hold it easily',
      summary: 'A relaxed sitting position that lets you play for years without aches, and a gentle thumb brush across the strings.',
      minutes: 10,
      goals: [
        'Sit with the guitar balanced so neither hand has to hold it up',
        'Know where each arm and hand rests',
        'Brush across single strings with a relaxed thumb',
      ],
      steps: [
        {
          type: 'text',
          title: 'Comfort is a skill',
          html: `
<p>How you sit decides how the guitar feels. A good position makes everything easier: reaching chords, strumming evenly, and practising without a sore back or wrist.</p>
<p>The one idea to remember is <strong>balance</strong>. The guitar should stay in place by itself, resting on your leg and against your body, so that both hands are free to play. If your fretting hand has to hold the neck up, it cannot move freely.</p>`,
        },
        {
          type: 'figure',
          figure: 'posture',
          caption: 'A relaxed sitting position: guitar on the thigh, back fairly straight, neck of the guitar pointing slightly upwards, shoulders loose.',
        },
        {
          type: 'text',
          title: 'Your sitting checklist',
          html: `
<ul>
<li><strong>Chair:</strong> use a chair or stool without arms, so the guitar has room. Sit towards the front edge with both feet flat on the floor.</li>
<li><strong>Leg:</strong> rest the curved "waist" of the guitar on your strumming-side thigh (the right thigh for a right-handed player).</li>
<li><strong>Body:</strong> let the back of the guitar lean lightly against your stomach and chest. Keep it nearly upright. Tilting it back so you can see the fretboard is tempting, but it bends your wrist badly.</li>
<li><strong>Strumming arm:</strong> lay your forearm over the top edge of the body, just in front of the elbow. This arm gently pins the guitar in place. Your hand should hang naturally over the sound hole.</li>
<li><strong>Neck:</strong> let the headstock point slightly upwards, roughly level with your shoulder, not down towards the floor.</li>
<li><strong>Shoulders:</strong> drop them. Take one slow breath out and feel them sink.</li>
</ul>
<p>To look at your fretting fingers, lean your head forward a little rather than twisting the guitar towards your face.</p>`,
        },
        {
          type: 'text',
          title: 'The let-go test',
          html: `
<p>Try this now. Sit as described, then take your fretting hand completely off the neck and let it hang by your side.</p>
<p>Does the guitar stay where it is? If the neck dives towards the floor, move your strumming forearm a little so it rests more firmly on the body, or raise the neck angle slightly. Adjust until the guitar is steady on its own.</p>
<p>This small test is worth repeating at the start of each practice. A balanced guitar means a free fretting hand, and a free hand learns chords far faster.</p>`,
        },
        {
          type: 'text',
          title: 'The thumb brush',
          html: `
<p>Before we use a pick, let us make friends with the strings using your thumb.</p>
<ul>
<li>Rest your fingers lightly on the body below the strings, or let them curl loosely.</li>
<li>Place the soft side of your thumb on a string, over the sound hole.</li>
<li><strong>Push through the string</strong> towards the floor and let the thumb come to rest against the next string. Do not pull the string outwards away from the guitar. That makes it slap and buzz.</li>
</ul>
<p>The sound should be round and warm. If it is very quiet, push a little more firmly. If it rattles, you are pulling outwards.</p>`,
        },
        {
          type: 'exercise',
          title: 'Down the strings and back',
          instructions:
            'With your thumb, play each open string from string 6 to string 1, then come back from string 1 to string 6. The game waits for each note. Between notes, check your shoulders: are they still loose?',
          chart: {
            id: 'l0-03-down-and-back',
            title: 'Down the strings and back',
            bpm: 60,
            kind: 'notes',
            notes: [
              [6, 0, 2], [5, 0, 2], [4, 0, 2], [3, 0, 2], [2, 0, 2], [1, 0, 2],
              [1, 0, 2], [2, 0, 2], [3, 0, 2], [4, 0, 2], [5, 0, 2], [6, 0, 2],
            ],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'What should keep the guitar in place while you play?',
              options: ['Your fretting hand gripping the neck', 'Your leg, your body and your strumming forearm', 'Your chin'],
              answer: 1,
              explain: 'The guitar balances on your thigh, leans on your body and is steadied by the strumming forearm. The fretting hand stays free.',
            },
            {
              q: 'You cannot see your fretting fingers. What is the best fix?',
              options: ['Tilt the guitar flat on your lap', 'Lean your head forward slightly and keep the guitar nearly upright', 'Stand up'],
              answer: 1,
              explain: 'Tilting the guitar back forces your wrist into a sharp bend. A small lean of the head keeps the wrist comfortable.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Slow and loose on two strings',
          instructions:
            'A calm one to finish. Play the low E string (string 6) four times, then the A string (string 5) four times, each note ringing for a slow count of four. Breathe out as you play each note and let the thumb push through the string.',
          chart: {
            id: 'l0-03-slow-and-loose',
            title: 'Slow and loose',
            bpm: 60,
            kind: 'notes',
            notes: [[6, 0, 4], [6, 0, 4], [6, 0, 4], [6, 0, 4], [5, 0, 4], [5, 0, 4], [5, 0, 4], [5, 0, 4]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l0-04',
      title: 'The pick and your picking hand',
      summary: 'Choose a pick, hold it so it stays put, and play single strings accurately with small, relaxed movements.',
      minutes: 12,
      goals: [
        'Hold a pick with a secure but relaxed grip',
        'Play clear downstrokes on single strings',
        'Move from one string to the next without looking at your hand every time',
      ],
      steps: [
        {
          type: 'text',
          title: 'Which pick?',
          html: `
<p>A <strong>pick</strong> (also called a plectrum) is the small flat triangle used to strike the strings. It gives a brighter, louder sound than the thumb, and it is what most pop, rock and film-song strumming is played with.</p>
<p>Picks come in thicknesses. For a beginner on an acoustic guitar a <strong>thin or medium</strong> pick is kindest, roughly 0.50 to 0.73 mm (the number is printed on the pick). A thin pick bends as it crosses the strings, so strumming feels smooth and forgiving. Thick picks are for later.</p>
<p>No pick yet? You can do this whole lesson with your thumb and come back when you have one. They are very cheap, so buy a handful. They vanish like socks.</p>`,
        },
        {
          type: 'figure',
          figure: 'pick-grip',
          caption: 'The pick sits on the side of the index finger with the thumb flat on top. Only a few millimetres of the tip show.',
        },
        {
          type: 'text',
          title: 'How to hold it',
          html: `
<ul>
<li>Make a loose fist with your strumming hand, as if holding a key, then relax it.</li>
<li>Lay the pick on the <strong>side of your index finger</strong>, near the last joint, with the pointed tip sticking out past the finger and pointing towards the guitar.</li>
<li>Put the <strong>pad of your thumb</strong> flat on top of the pick.</li>
<li>Check how much tip you can see: about <strong>2 to 3 millimetres</strong>, no more. Too much pick showing is why picks catch on strings and spin round.</li>
<li>Let the other three fingers stay loosely curled or gently fanned. Do not clench them.</li>
</ul>
<p><strong>How tight?</strong> Firm enough that the pick does not move when it hits a string, loose enough that a friend could slide it out of your fingers with a gentle pull. If your thumb joint turns white, you are squeezing too hard.</p>`,
        },
        {
          type: 'figure',
          figure: 'strumming-hand',
          caption: 'The picking hand hangs over the sound hole. The forearm rests on the edge of the body and the movement comes from a loose wrist.',
        },
        {
          type: 'text',
          title: 'Picking one string',
          html: `
<p>We start with <strong>downstrokes</strong>: the pick travels towards the floor, through one string, and stops before the next.</p>
<ul>
<li>Keep your forearm resting on the guitar. The movement is a small turn of the wrist, like shaking water off your fingertips. It is not a swing of the whole arm.</li>
<li>Let just the tip of the pick touch the string. Digging in deep makes a harsh clack and slows you down.</li>
<li>Angle the pick very slightly downwards so it glides over the string instead of hitting it flat.</li>
<li>Many players lightly rest the little finger or the heel of the hand on the guitar top to feel where they are. That is fine as long as the hand stays loose.</li>
</ul>
<p>What you want to hear is one clear, bright note with no extra strings ringing. Missing the string or hitting two is normal at first. Your hand is learning the distances, and it learns quickly.</p>`,
        },
        {
          type: 'exercise',
          title: 'Four on each string',
          instructions:
            'With the pick, play four downstrokes on string 1 (thinnest), four on string 2, four on string 3, then four more on string 1. Aim for the same loudness on every note. The game waits for you.',
          chart: {
            id: 'l0-04-four-each',
            title: 'Four on each string',
            bpm: 60,
            kind: 'notes',
            notes: [
              [1, 0, 1], [1, 0, 1], [1, 0, 1], [1, 0, 1],
              [2, 0, 1], [2, 0, 1], [2, 0, 1], [2, 0, 1],
              [3, 0, 1], [3, 0, 1], [3, 0, 1], [3, 0, 1],
              [1, 0, 1], [1, 0, 1], [1, 0, 1], [1, 0, 1],
            ],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'When the pick misbehaves',
          html: `
<ul>
<li><strong>The pick turns round in your fingers.</strong> You are showing too much tip, or holding too loosely. Reset: 2 to 3 mm of tip, thumb flat.</li>
<li><strong>It falls into the sound hole.</strong> It happens to everybody. Turn the guitar upside down over your lap and give it a gentle shake.</li>
<li><strong>A harsh, clicking sound.</strong> You are digging too deep or hitting the string flat-on. Use only the tip and tilt the pick a little.</li>
<li><strong>You keep hitting the wrong string.</strong> Slow down and look at your picking hand for a few tries, then look away and trust it. Resting the forearm in the same place every time gives your hand a fixed starting point.</li>
</ul>`,
        },
        {
          type: 'exercise',
          title: 'Crossing between strings',
          instructions:
            'Now the pick hops between neighbouring strings: 1 and 2, then 2 and 3, then 3 and 4, and back to 1. Keep the hop small. Try a few notes without looking at your hand.',
          chart: {
            id: 'l0-04-string-crossing',
            title: 'Crossing between strings',
            bpm: 60,
            kind: 'notes',
            notes: [
              [1, 0, 1], [2, 0, 1], [1, 0, 1], [2, 0, 1],
              [2, 0, 1], [3, 0, 1], [2, 0, 1], [3, 0, 1],
              [3, 0, 1], [4, 0, 1], [3, 0, 1], [4, 0, 1],
              [3, 0, 1], [2, 0, 1], [1, 0, 2],
            ],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'The three thick strings',
          instructions:
            'The thick strings need a slightly firmer stroke and sit further from your resting hand. Play strings 6, 5 and 4 as shown, two notes each, and finish with a long low E. Listen for a full, deep tone.',
          chart: {
            id: 'l0-04-thick-strings',
            title: 'The three thick strings',
            bpm: 60,
            kind: 'notes',
            notes: [[6, 0, 1], [6, 0, 1], [5, 0, 1], [5, 0, 1], [4, 0, 1], [4, 0, 1], [5, 0, 1], [5, 0, 1], [6, 0, 4]],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l0-05',
      title: 'Reading the maps: chord boxes, tab and the highway',
      summary: 'Three simple pictures tell you where to put your fingers and when to play. Learn to read all three in ten minutes.',
      minutes: 12,
      goals: [
        'Know the finger numbers 1 to 4',
        'Read a chord box',
        'Read guitar tab',
        'Follow the game highway and know what the three play modes do',
      ],
      steps: [
        {
          type: 'text',
          title: 'No sheet music needed',
          html: `
<p>You do not need to read traditional music notation to play the guitar well. Guitarists use three friendlier pictures, and this app uses all of them:</p>
<ul>
<li>a <strong>chord box</strong> shows where the fingers go for a chord,</li>
<li><strong>tab</strong> (short for tablature) shows a tune one note at a time,</li>
<li>the <strong>highway</strong> is the moving game screen that shows what to play and exactly when.</li>
</ul>
<p>First, the <strong>finger numbers</strong> for your fretting hand, used everywhere: <strong>1</strong> is the index finger, <strong>2</strong> the middle finger, <strong>3</strong> the ring finger and <strong>4</strong> the little finger. The thumb stays behind the neck and has no number.</p>`,
        },
        {
          type: 'figure',
          figure: 'chord-diagram-explained',
          caption: 'A chord box is a picture of the fretboard standing upright, as if the guitar were propped against a wall facing you.',
        },
        {
          type: 'text',
          title: 'How to read a chord box',
          html: `
<ul>
<li>The six <strong>vertical lines</strong> are the strings. The line on the <strong>left</strong> is string 6 (thick, low E). The line on the <strong>right</strong> is string 1 (thin, high e).</li>
<li>The <strong>horizontal lines</strong> are the frets. The thick line at the top is the nut, so the first row of the box is fret 1.</li>
<li>A <strong>dot</strong> means "press this string in this fret". The <strong>number</strong> in or under the dot tells you which finger to use.</li>
<li>An <strong>o</strong> above a string means play it open, without pressing.</li>
<li>An <strong>x</strong> above a string means do not play that string.</li>
</ul>
<p>We will meet real chords in the next level. For now it is enough to know what the dots, o and x mean.</p>`,
        },
        {
          type: 'figure',
          figure: 'tab-explained',
          caption: 'Tab: six lines for six strings. The numbers are fret numbers. Read from left to right, like a sentence.',
        },
        {
          type: 'text',
          title: 'How to read tab',
          html: `
<p>Tab has six horizontal lines, one for each string. Here is the part that trips everyone up once:</p>
<p><strong>The top line is string 1, the thin one.</strong> The bottom line is string 6, the thick one. It looks upside down compared with the guitar on your lap. Think of it this way: high-sounding notes are high on the page.</p>
<ul>
<li>A <strong>number</strong> on a line means "press that fret on that string and pick it". A 3 on the top line is fret 3 on string 1.</li>
<li><strong>0</strong> means the open string.</li>
<li>You read from left to right. Numbers stacked directly above each other are played together.</li>
</ul>
<p>Tab tells you where to put your fingers. It is less clear about how long each note lasts, which is why the moving highway is so helpful.</p>`,
        },
        {
          type: 'text',
          title: 'The highway and the three ways to play',
          html: `
<p>In every exercise you will see notes travelling towards a bright <strong>strike line</strong>. Play each note at the moment it reaches the line.</p>
<ul>
<li>There are <strong>six lanes</strong>, one per string, and each string always has the same colour: string 6 red, 5 orange, 4 yellow, 3 green, 2 blue, 1 purple.</li>
<li>The <strong>number on a note</strong> is the fret. 0 is the open string.</li>
<li>A <strong>tail</strong> behind a note shows how long to let it ring.</li>
<li>Later, for chords, the highway shows the chord name with big arrows for each strum.</li>
</ul>
<p>Above the highway you can choose how to play:</p>
<ul>
<li><strong>Listen</strong> — the app plays the exercise for you. Use this first, to hear how it should sound.</li>
<li><strong>Wait for me</strong> — the highway stops at each note and waits until it hears you play the right one. There is no time pressure. This is the mode for learning something new.</li>
<li><strong>Play</strong> — the highway keeps moving in time with the beat and scores your timing. You can slow it down with the <strong>speed</strong> control. Slower is always allowed.</li>
</ul>
<p>After each attempt the app shows what went well and gives one or two specific tips. Single notes are heard very reliably. Chords are harder for any microphone to judge, so treat chord feedback as a friendly hint and trust your ears as well.</p>`,
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'In tab, which string is the TOP line?',
              options: ['String 6, the thick low E', 'String 1, the thin high e', 'It changes from song to song'],
              answer: 1,
              explain: 'The top line of tab is the thin high e string. High-sounding notes sit high on the page.',
            },
            {
              q: 'In a chord box you see an "x" above a string. What does it mean?',
              options: ['Play that string open', 'Do not play that string', 'Press that string extra hard'],
              answer: 1,
              explain: 'x means leave that string out. An o means play it open.',
            },
            {
              q: 'Which finger is finger 3?',
              options: ['The index finger', 'The middle finger', 'The ring finger'],
              answer: 2,
              explain: '1 index, 2 middle, 3 ring, 4 little finger. The thumb has no number.',
            },
            {
              q: 'You are trying a brand-new exercise. Which play mode is the kindest place to begin?',
              options: ['Play at full speed', 'Wait for me', 'It makes no difference'],
              answer: 1,
              explain: 'Listen once to hear it, then use Wait for me, which gives you all the time you need for each note. Move to Play when the notes feel familiar.',
            },
            {
              q: 'On the highway, a note shows the number 0 in the green lane. What do you play?',
              options: ['String 3 open', 'Nothing, 0 means silence', 'Fret 3 on any string'],
              answer: 0,
              explain: 'Green is string 3 (G), and 0 means open. So you pick the open G string.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Read it and play it',
          instructions:
            'Everything here is an open string (0), so your fretting hand can rest. Watch the lane and colour to see which string comes next. In tab this would read: string 3, 2, 1 … then 1, 2, 3 … then 4, 3, 2, 1 and a long string 6.',
          chart: {
            id: 'l0-05-read-and-play',
            title: 'Read it and play it',
            bpm: 60,
            kind: 'notes',
            notes: [
              [3, 0, 1], [2, 0, 1], [1, 0, 2],
              [1, 0, 1], [2, 0, 1], [3, 0, 2],
              [4, 0, 1], [3, 0, 1], [2, 0, 1], [1, 0, 1],
              [6, 0, 4],
            ],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'Your first go in Play mode',
          instructions:
            'This time the highway does not wait. It is very slow, and there are only two strings: low E (string 6) and A (string 5), each note lasting two beats. You will hear a count-in of four clicks first. Play each note as it touches the line. If it feels rushed, turn the speed down. Being a little early or late is completely fine today.',
          chart: {
            id: 'l0-05-first-play-mode',
            title: 'First go in Play mode',
            bpm: 50,
            kind: 'notes',
            notes: [[6, 0, 2], [6, 0, 2], [5, 0, 2], [5, 0, 2], [6, 0, 2], [5, 0, 2], [6, 0, 4]],
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l0-06',
      title: 'Your first fretted notes',
      summary: 'Press a string against a fret and make it ring clearly. This single skill is the foundation of everything else.',
      minutes: 15,
      goals: [
        'Place a fingertip just behind a fret',
        'Play E, F and G on the first string',
        'Recognise and fix a buzzing or dead note',
      ],
      steps: [
        {
          type: 'text',
          title: 'What "fretting" does',
          html: `
<p>When you press a string down so that it touches a metal fret, the vibrating part of the string becomes shorter, and a shorter string gives a higher note. That is all fretting is.</p>
<p>Each fret raises the note by one small step. Fret 1 is the space between the nut and the first metal strip. You do not press on the metal itself. You press in the space, and the metal strip on the body side of your finger does the work.</p>`,
        },
        {
          type: 'figure',
          figure: 'fretting-hand',
          caption: 'Fingers curved like a claw, pressing with the very tips. The thumb rests behind the neck, roughly opposite the index or middle finger.',
        },
        {
          type: 'text',
          title: 'The four rules of a clean note',
          html: `
<ul>
<li><strong>Use the fingertip.</strong> Not the flat pad. Imagine pressing a doorbell with the very end of your finger. Short nails on this hand make it possible.</li>
<li><strong>Go close to the fret.</strong> Place the fingertip just behind the metal strip on the side nearer the sound hole, almost touching it. Here the string needs the least pressure and rings most clearly.</li>
<li><strong>Curve the finger.</strong> Keep both finger joints bent so the finger comes down onto the string from above, like a little bridge. A flattened finger touches the neighbouring strings and silences them.</li>
<li><strong>Thumb behind the neck.</strong> Rest the pad of the thumb on the back of the neck, about opposite your first or second finger, pointing up towards the ceiling. Finger and thumb gently pinch the neck between them.</li>
</ul>
<p>Keep the wrist fairly straight and the palm away from the underside of the neck, leaving a little air there.</p>`,
        },
        {
          type: 'figure',
          figure: 'fretboard',
          caption: 'Three notes on string 1: open E, F at fret 1 (finger 1) and G at fret 3 (finger 3).',
          markers: [
            { string: 1, fret: 0, label: 'E' },
            { string: 1, fret: 1, label: 'F', pulse: true },
            { string: 1, fret: 3, label: 'G' },
          ],
        },
        {
          type: 'exercise',
          title: 'Open E and your first fretted note, F',
          instructions:
            'Play string 1 open, then press fret 1 on string 1 with finger 1 (index) and pick again. That fretted note is F. Go back and forth slowly. Each note lasts two beats and the game waits for you. Squeeze only as hard as you need for a clear sound.',
          chart: {
            id: 'l0-06-e-and-f',
            title: 'Open E and F',
            bpm: 56,
            kind: 'notes',
            notes: [[1, 0, 2], [1, 1, 2], [1, 0, 2], [1, 1, 2], [1, 0, 2], [1, 1, 2], [1, 1, 2], [1, 0, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'Buzzes and thuds: your repair guide',
          html: `
<p>Every beginner hears these. They are not a sign of clumsy hands. They are simply information.</p>
<ul>
<li><strong>A buzz or rattle.</strong> The finger is too far back from the fret, or not pressing quite enough. Slide the fingertip forward until it almost touches the metal strip. This fixes most buzzes without any extra force.</li>
<li><strong>A dull thud with no real note.</strong> The finger is sitting right on top of the metal fret, or it is the soft pad rather than the tip. Move back a hair and stand the finger up on its tip.</li>
<li><strong>The note dies quickly.</strong> You are letting go too soon. Keep pressing for the whole length of the note.</li>
<li><strong>It hurts.</strong> A little tenderness in the fingertips is normal for the first weeks, and steel strings are the toughest kind. Sharp pain is not normal. Rest for a few minutes. We will talk about sore fingers soon.</li>
</ul>`,
        },
        {
          type: 'exercise',
          title: 'E, F and G',
          instructions:
            'Add a third note: G is at fret 3 on string 1, played with finger 3 (ring finger). Finger 1 can stay resting on fret 1 while finger 3 reaches over. E is open, F is finger 1, G is finger 3.',
          chart: {
            id: 'l0-06-e-f-g',
            title: 'E, F and G',
            bpm: 56,
            kind: 'notes',
            notes: [
              [1, 0, 2], [1, 1, 2], [1, 3, 2], [1, 1, 2],
              [1, 0, 2], [1, 1, 2], [1, 3, 4],
              [1, 3, 2], [1, 1, 2], [1, 0, 4],
            ],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Where exactly should your fingertip go?',
              options: ['On top of the metal fret', 'In the middle of the space between two frets', 'Just behind the metal fret, on the side nearer the sound hole'],
              answer: 2,
              explain: 'Close to the fret, but not on it. That spot needs the least pressure and gives the cleanest note.',
            },
            {
              q: 'Your note buzzes. What should you try first?',
              options: ['Move the fingertip closer to the fret', 'Pick much harder', 'Loosen the string'],
              answer: 0,
              explain: 'Most buzzes come from the finger being too far from the fret. Moving closer usually fixes it without squeezing harder.',
            },
            {
              q: 'Which part of the finger presses the string?',
              options: ['The flat pad, like a fingerprint', 'The very tip, with the finger curved', 'The side of the finger'],
              answer: 1,
              explain: 'The tip, with a curved finger. A flat finger leans on the strings next door and mutes them.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'The same shape on the thick string',
          instructions:
            'The low E string (string 6) is thicker, so it needs a slightly firmer press, and your hand has to reach further round. Play open, fret 1 (finger 1), fret 3 (finger 3) and back. Notice that the note names are the same as on string 1: E, F, G. Let your thumb slide down a little behind the neck if that helps you reach.',
          chart: {
            id: 'l0-06-low-e-f-g',
            title: 'E, F and G on the thick string',
            bpm: 56,
            kind: 'notes',
            notes: [[6, 0, 2], [6, 1, 2], [6, 3, 2], [6, 1, 2], [6, 0, 2], [6, 3, 2], [6, 0, 4]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l0-07',
      title: 'Finger gym: clean notes with every finger',
      summary: 'Wake up all four fingers with a gentle one-finger-per-fret walk, and discover how little pressure a clean note really needs.',
      minutes: 12,
      goals: [
        'Use all four fretting fingers, one finger per fret',
        'Find the minimum pressure that still gives a clean note',
        'Hold a note for its full length',
      ],
      steps: [
        {
          type: 'text',
          title: 'One finger, one fret',
          html: `
<p>Your four fingers work best when each one looks after its own fret. This is called <strong>one finger per fret</strong>, and it keeps the hand still while the fingers do the walking.</p>
<p>We are going to practise it higher up the neck, at <strong>frets 5 to 8</strong>. Why there? The frets get closer together as you move towards the body, so the stretch is small and comfortable. Find the dot on the fretboard at fret 5 and start there.</p>
<ul>
<li>Fret 5 — finger 1 (index)</li>
<li>Fret 6 — finger 2 (middle)</li>
<li>Fret 7 — finger 3 (ring)</li>
<li>Fret 8 — finger 4 (little finger)</li>
</ul>
<p>Your little finger will feel weak and may collapse or wander. Everybody's does. It grows stronger within a few weeks of gentle use, so please include it rather than avoiding it.</p>`,
        },
        {
          type: 'figure',
          figure: 'fretboard',
          caption: 'One finger per fret on string 1. The labels are finger numbers: 1 at fret 5, 2 at fret 6, 3 at fret 7, 4 at fret 8.',
          markers: [
            { string: 1, fret: 5, label: '1' },
            { string: 1, fret: 6, label: '2' },
            { string: 1, fret: 7, label: '3' },
            { string: 1, fret: 8, label: '4' },
          ],
        },
        {
          type: 'exercise',
          title: 'Walk up the first string',
          instructions:
            'On string 1 play fret 5, 6, 7 and 8 with fingers 1, 2, 3 and 4. Two slow beats on each. As you add each finger, leave the earlier ones resting on the string. Then do it once more. The game waits for you.',
          chart: {
            id: 'l0-07-walk-up',
            title: 'Walk up the first string',
            bpm: 56,
            kind: 'notes',
            notes: [[1, 5, 2], [1, 6, 2], [1, 7, 2], [1, 8, 2], [1, 5, 2], [1, 6, 2], [1, 7, 2], [1, 8, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'The feather-touch experiment',
          html: `
<p>Most beginners squeeze the neck three times harder than necessary. That makes fingertips sore, tires the hand and slows every movement. Here is a two-minute experiment that changes this for good.</p>
<ul>
<li>Put finger 1 on string 1 at fret 5, close to the fret, but only <strong>touch</strong> the string. Do not press. Pick it. You hear a dead "thunk".</li>
<li>Keep picking slowly while you press down a tiny bit more each time. First a buzz appears, then suddenly a clear note.</li>
<li>Stop right there. <strong>That is all the pressure a note needs.</strong> Anything more is wasted effort.</li>
</ul>
<p>Repeat this with each finger. Whenever your hand feels tired during practice, come back to the feather touch and remind your fingers how light they can be.</p>`,
        },
        {
          type: 'exercise',
          title: 'Up and back down',
          instructions:
            'Walk up frets 5, 6, 7, 8 and come back down 8, 7, 6, 5 on string 1. On the way down, lift one finger at a time so the next finger is already waiting underneath. Use your new feather touch.',
          chart: {
            id: 'l0-07-up-and-down',
            title: 'Up and back down',
            bpm: 56,
            kind: 'notes',
            notes: [[1, 5, 2], [1, 6, 2], [1, 7, 2], [1, 8, 2], [1, 8, 2], [1, 7, 2], [1, 6, 2], [1, 5, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'text',
          title: 'Small movements, fingers close',
          html: `
<p>Watch your fingers as they lift off the string. Do they fly up high, like startled birds? That is very common, and it costs time, because each finger then has a long way to travel back.</p>
<p>Try to keep lifted fingers <strong>hovering just above the string</strong>, about the height of a coin. Do not force it. Simply notice, and ask for a little less movement each day. Small, lazy-looking movements are the secret behind fast, relaxed playing later on.</p>
<p>Also check your thumb. It should still be resting lightly behind the neck, not clamped. Shake the hand out between attempts.</p>`,
        },
        {
          type: 'exercise',
          title: 'The same walk on the third string',
          instructions:
            'Move over to string 3 (the G string, green lane) and repeat the walk: frets 5, 6, 7, 8 up, then 8, 7, 6, 5 down. Your fingers must arch a little more here so they do not touch strings 1 and 2 underneath.',
          chart: {
            id: 'l0-07-third-string-walk',
            title: 'Walk on the third string',
            bpm: 56,
            kind: 'notes',
            notes: [[3, 5, 2], [3, 6, 2], [3, 7, 2], [3, 8, 2], [3, 8, 2], [3, 7, 2], [3, 6, 2], [3, 5, 2]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Why do we practise the finger walk at frets 5 to 8 rather than frets 1 to 4?',
              options: ['The notes are prettier there', 'The frets are closer together, so the stretch is easier', 'The strings are thinner there'],
              answer: 1,
              explain: 'Frets get narrower towards the body. Starting at fret 5 lets all four fingers reach their own fret without strain.',
            },
            {
              q: 'How hard should you press a string?',
              options: ['As hard as you can, to be safe', 'Just enough for the note to ring clearly, and no more', 'It does not matter'],
              answer: 1,
              explain: 'Extra pressure only brings sore fingers and a slow, tired hand. The feather-touch experiment shows how little is needed.',
            },
          ],
        },
        {
          type: 'exercise',
          title: 'Let it ring',
          instructions:
            'Four long notes, four beats each, back down near the nut: string 3 fret 2 (finger 2), string 2 fret 1 (finger 1), string 1 fret 3 (finger 3), then string 2 fret 1 again. Keep each finger pressed for the whole four beats so the note sings until the next one. Count slowly: 1, 2, 3, 4.',
          chart: {
            id: 'l0-07-let-it-ring',
            title: 'Let it ring',
            bpm: 60,
            kind: 'notes',
            notes: [[3, 2, 4], [2, 1, 4], [1, 3, 4], [2, 1, 4]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
      ],
    },

    // ------------------------------------------------------------------------------------------
    {
      id: 'l0-08',
      title: 'Sore fingers, smart practice and your first tune',
      summary: 'What to expect from your fingertips, how to practise so that it actually works, and a real three-note tune to finish the level.',
      minutes: 15,
      goals: [
        'Know what fingertip soreness is normal and what is not',
        'Build a short daily practice habit',
        'Use Listen, Wait for me and Play in the right order',
        'Play the traditional tune "Hot Cross Buns" from start to finish',
      ],
      steps: [
        {
          type: 'text',
          title: 'About those fingertips',
          html: `
<p>Let us be honest about it: for the first two to four weeks, the fingertips of your fretting hand will feel tender. Steel strings are thin and firm, and your skin has never done this job before. Every guitarist you admire went through exactly this.</p>
<p>Your skin responds by building <strong>calluses</strong>, small patches of tougher skin. Once they form, the soreness disappears and stays away as long as you keep playing regularly.</p>
<ul>
<li><strong>Normal:</strong> tender tips, grooves from the strings, a slight tingling after playing, peeling skin after a week or two.</li>
<li><strong>Stop and rest:</strong> sharp pain, a blister, or broken skin. Take a day off. Never play through a blister.</li>
<li><strong>Not normal:</strong> pain in the wrist, thumb joint, forearm or shoulder. That comes from tension or posture, not from toughening up. Go back to the sitting checklist and the feather touch.</li>
</ul>
<p>Three things that help: play <strong>little and often</strong> instead of one long session, do not play straight after a long bath or washing up (soft wet skin blisters easily), and remember to press lightly and close to the fret.</p>
<p>If pressing the strings feels truly hard even near the first fret, the guitar itself may be part of the problem. A music shop can do a <strong>setup</strong>, which lowers the strings closer to the fretboard, and can fit lighter strings (ask for "extra light" or "custom light"). Both make a beginner's life much easier.</p>`,
        },
        {
          type: 'text',
          title: 'How to practise so that it works',
          html: `
<ul>
<li><strong>Short and daily beats long and rare.</strong> Fifteen to twenty minutes on most days does far more than two hours on Sunday. Your hands learn while you sleep, so give them something small to learn every day.</li>
<li><strong>Keep the guitar visible.</strong> On a stand or a wall hook, not zipped in its case under the bed. A guitar you can see is a guitar you pick up.</li>
<li><strong>Tune first.</strong> Always.</li>
<li><strong>Slow is fast.</strong> Play slowly enough to get it right. Fingers remember what they repeat, so repeat correct movements. Speed arrives by itself.</li>
<li><strong>Stop while it is still fun.</strong> End each session by playing something you like, even if it is only three notes.</li>
</ul>
<p>The <strong>Home</strong> screen builds a small practice plan for you each day: a warm-up, a quick review, the next lesson and a song. You can set how many minutes you have in Settings. The streak counter is there to cheer you on. If you miss a day, simply begin again. Nobody is keeping score.</p>`,
        },
        {
          type: 'text',
          title: 'The three-step way to learn any exercise',
          html: `
<p>Use this same routine for every exercise and song in the course:</p>
<ul>
<li><strong>1. Listen.</strong> Let the app play it once so the tune is in your ears.</li>
<li><strong>2. Wait for me.</strong> Play it with no time pressure until your fingers know where to go.</li>
<li><strong>3. Play.</strong> Switch to Play mode at a reduced speed, perhaps 60 or 70 percent. When that feels comfortable, raise the speed step by step.</li>
</ul>
<p>If something goes wrong three times in a row, that is your signal to slow down, not to try harder. And you never need three stars to move on. A pass is a pass.</p>`,
        },
        {
          type: 'quiz',
          questions: [
            {
              q: 'Your fingertips are tender after a week of playing. What does that mean?',
              options: ['You are doing something wrong', 'It is normal: the skin is toughening and the soreness will pass', 'You should give up steel strings'],
              answer: 1,
              explain: 'Tender fingertips are part of the first few weeks for everyone. Calluses form and the soreness fades. Short, regular sessions help most.',
            },
            {
              q: 'Which practice plan works best?',
              options: ['Two hours once a week', 'Fifteen to twenty minutes on most days', 'Only when you feel inspired'],
              answer: 1,
              explain: 'Frequent short sessions build skill and calluses much faster than rare long ones, and they are easier to fit into a busy life.',
            },
            {
              q: 'Your wrist aches while you play. What should you do?',
              options: ['Push through it, the wrist needs to toughen up', 'Stop, shake out, and check posture and how hard you are squeezing', 'Tune the guitar lower'],
              answer: 1,
              explain: 'Only fingertips need toughening. Aches in the wrist, thumb or arm come from tension or position, and both can be fixed.',
            },
            {
              q: 'An exercise keeps going wrong in Play mode. What is the best next step?',
              options: ['Repeat it faster to get it over with', 'Lower the speed or go back to Wait for me', 'Skip to the next level'],
              answer: 1,
              explain: 'Slowing down lets your fingers repeat the correct movement. That is what builds the skill.',
            },
          ],
        },
        {
          type: 'text',
          title: 'Your first tune: three notes',
          html: `
<p>You have earned a real tune. "Hot Cross Buns" is a traditional English song that needs only three notes, and two of them are open strings:</p>
<ul>
<li><strong>B</strong> — string 2, open (blue lane, number 0)</li>
<li><strong>A</strong> — string 3, fret 2, pressed with finger 2 (green lane, number 2)</li>
<li><strong>G</strong> — string 3, open (green lane, number 0)</li>
</ul>
<p>The only fretted note is A. Keep finger 2 hovering over its spot the whole time so it can drop down and lift off without searching.</p>`,
        },
        {
          type: 'figure',
          figure: 'fretboard',
          caption: 'The three notes of "Hot Cross Buns": B (string 2 open), A (string 3, fret 2) and G (string 3 open).',
          markers: [
            { string: 2, fret: 0, label: 'B' },
            { string: 3, fret: 2, label: 'A', pulse: true },
            { string: 3, fret: 0, label: 'G' },
          ],
        },
        {
          type: 'exercise',
          title: 'Warm-up: B, A, G',
          instructions:
            'Step down through the three notes, then back up: B (string 2 open), A (string 3 fret 2, finger 2), G (string 3 open). Take your time. The game waits for each note.',
          chart: {
            id: 'l0-08-b-a-g',
            title: 'B, A, G warm-up',
            bpm: 56,
            kind: 'notes',
            notes: [[2, 0, 2], [3, 2, 2], [3, 0, 4], [3, 0, 2], [3, 2, 2], [2, 0, 4], [2, 0, 2], [3, 2, 2], [3, 0, 4]],
          },
          passAccuracy: 0.6,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'Hot Cross Buns — learn it',
          instructions:
            'The whole tune, with the game waiting for you. It goes: B A G (long), B A G (long), then four Gs, four As, and B A G to finish. Press Listen first if you would like to hear it.',
          chart: {
            id: 'l0-08-hot-cross-buns-learn',
            title: 'Hot Cross Buns (learn it)',
            bpm: 60,
            kind: 'notes',
            notes: [
              [2, 0, 1], [3, 2, 1], [3, 0, 2],
              [2, 0, 1], [3, 2, 1], [3, 0, 2],
              [3, 0, 1], [3, 0, 1], [3, 0, 1], [3, 0, 1],
              [3, 2, 1], [3, 2, 1], [3, 2, 1], [3, 2, 1],
              [2, 0, 1], [3, 2, 1], [3, 0, 2],
            ],
          },
          passAccuracy: 0.65,
          startMode: 'wait',
        },
        {
          type: 'exercise',
          title: 'Hot Cross Buns — play it in time',
          instructions:
            'Now in Play mode, with the beat. After the count-in, play each note as it reaches the line. Turn the speed down if you like. When you get through it, you have played your first tune on the guitar. Well done. That is Level 0 complete.',
          chart: {
            id: 'l0-08-hot-cross-buns',
            title: 'Hot Cross Buns',
            bpm: 60,
            kind: 'notes',
            notes: [
              [2, 0, 1], [3, 2, 1], [3, 0, 2],
              [2, 0, 1], [3, 2, 1], [3, 0, 2],
              [3, 0, 1], [3, 0, 1], [3, 0, 1], [3, 0, 1],
              [3, 2, 1], [3, 2, 1], [3, 2, 1], [3, 2, 1],
              [2, 0, 1], [3, 2, 1], [3, 0, 2],
            ],
          },
          passAccuracy: 0.6,
          startMode: 'tempo',
        },
      ],
    },
  ],
};
