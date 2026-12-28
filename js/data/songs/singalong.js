// data/songs/singalong.js — the songbook: songs to strum AND sing, with the words shown bar by bar and the
// tune played by the app (Listen mode, or on headphones) so it can be learned by ear.
//
// Everything here is free to publish:
//   * traditional songs whose words and melody are long out of copyright (the credit line of each says whose
//     they are); their tunes are the same note-for-note melodies as the single-note versions in
//     traditional.js / indian-traditional.js, moved to a key with easy open chords;
//   * WORDS: words and tunes written for this app's own original songs (Bollywood-style and pop). They are
//     applied to those songs in data/songs.js, so the songs keep their ids and the learner's scores.
//
// Rows are [chords of the bar, words of the bar, tune of the bar]; see part() in traditional.js.
import { part } from './traditional.js';

const ORIGINAL = 'Words and tune written for this app.';

// ---- Amazing Grace (G, 3/4). The tune as in trad-amazing-grace, a fourth lower. ----------------------
const graceVerse = (name, words, last) => part(name, 'sing-amazing-grace', 3, [
  ['G', words[0], 'C4:2 E4:.5 C4:.5'], ['G7', words[1], 'E4:2 D4'], ['C', words[2], 'C4:2 A3'], ['G', words[3], 'G3:2 G3'],
  ['G', words[4], 'C4:2 E4:.5 C4:.5'], ['Em', words[5], 'E4:2 D4'], ['D', words[6], 'G4:3'], ['D7', words[7], '~:2 E4'],
  ['G', words[8], 'G4:1.5 E4:.5 G4:.5 E4:.5'], ['G7', words[9], 'C4:2 G3'], ['C', words[10], 'A3:1.5 C4:.5 C4:.5 A3:.5'], ['G', words[11], 'G3:2 G3'],
  ['Em', words[12], 'C4:2 E4:.5 C4:.5'], ['D', words[13], 'E4:2 D4'], ['G', words[14], 'C4:3'], ['G', last ? '' : words[15], last ? '' : 'r:2 G3'],
], { shift: -5 });

// ---- Oh! Susanna (G). The tune as in trad-oh-susanna. ------------------------------------------------
const susannaHalf = (words, chordsEnd, tail, tailNotes) => [
  ['G', words[0], 'B3 D4 D4:1.5 E4:.5'], ['G', words[1], 'D4 B3 G3:1.5 A3:.5'], ['G', words[2], 'B3 B3 A3 G3'], ['D', words[3], 'A3:3 G3:.5 A3:.5'],
  ['G', words[4], 'B3 D4 D4:1.5 E4:.5'], ['G', words[5], 'D4 B3 G3:1.5 A3:.5'], [chordsEnd, words[6], 'B3 B3 A3 A3'], ['G', tail, tailNotes],
];

// ---- Skip to My Lou (D) ------------------------------------------------------------------------------
const louVerse = (name, a, b) => part(name, 'sing-skip-to-my-lou', 4, [
  ['D', a, 'F#4 F#4 D4 D4'], ['D', b, 'F#4 F#4 A4:2'], ['A', a, 'E4 E4 C#4 C#4'], ['A', b, 'E4 E4 G4:2'],
  ['D', a, 'F#4 F#4 D4 D4'], ['D', b, 'F#4 F#4 A4:2'], ['A', 'Skip to my Lou, my', 'E4 F#4:.5 G4:.5 F#4 E4'], ['D', 'darling.', 'D4:2 D4:2'],
]);

// ---- Drunken Sailor (A minor) ------------------------------------------------------------------------
const sailor = (name, a, b, tuneA, tuneB) => part(name, 'sing-drunken-sailor', 4, [
  ['Am', a, tuneA], ['Am', b, 'E4 A3 C4 E4'], ['G', a.toLowerCase(), tuneA.replace(/E4/g, 'D4')], ['G', b, 'D4 G3 B3 D4'],
  ['Am', a.toLowerCase(), tuneA], ['Am', b, 'E4 F#4 G4 A4'], ['G', 'early in the', 'G4 E4 D4 B3'], ['Am', 'morning.', 'A3:2 A3:2'],
]);

const SONGBOOK = [
  {
    id: 'trad-skip-to-my-lou',
    title: 'Skip to My Lou',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 1,
    level: 2,
    bpm: 88,
    beatsPerBar: 4,
    kind: 'chords',
    pattern: 'DDDD',
    lyricsBy: 'Words and tune: traditional American play-party song (public domain).',
    sections: [
      louVerse('Chorus', 'Skip, skip,', 'skip to my Lou,'),
      louVerse('Verse 1', 'Lost my partner,', "what'll I do?"),
      louVerse('Chorus', 'Skip, skip,', 'skip to my Lou,'),
      louVerse('Verse 2', "I'll find another one,", 'prettier than you,'),
      louVerse('Chorus', 'Skip, skip,', 'skip to my Lou,'),
    ],
    about: `Your first whole song to strum and sing: two chords, D and A, two bars each, and a tune every bar of which you can predict. The words run along under the highway while you play; in Listen mode the app strums and a soft voice plays the tune, so you can learn how the words fit before you try both together.`,
    tips: [
      'Learn it in three passes: Listen and hum; then strum without singing; then strum and speak the words in rhythm before you sing them.',
      'Four down-strums in every bar, like a clock. The words bounce on top; the hand never changes.',
      'The change to A always comes after two bars. Start moving your fingers on the last strum of the second bar.',
    ],
  },
  {
    id: 'sing-drunken-sailor',
    title: 'Drunken Sailor (strum and sing)',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 2,
    level: 2,
    bpm: 92,
    beatsPerBar: 4,
    kind: 'chords',
    pattern: 'D-D-D-DU',
    lyricsBy: 'Words and tune: traditional sea shanty (public domain).',
    sections: [
      sailor('Verse 1', 'What shall we do with the', 'drunken sailor,', 'E4 E4:.5 E4:.5 E4 E4:.5 E4:.5'),
      sailor('Chorus', 'Way, hay and', 'up she rises,', 'E4:2 E4:1.5 E4:.5'),
      sailor('Verse 2', 'Put him in the long-boat', 'till he\'s sober,', 'E4 E4:.5 E4:.5 E4 E4:.5 E4:.5'),
      sailor('Chorus', 'Way, hay and', 'up she rises,', 'E4:2 E4:1.5 E4:.5'),
    ],
    about: `A work song for hauling ropes, so the beat is as steady as a march. It has just two chords, A minor and G, and the tune simply walks up each chord one note at a time. Sailors sang the same line three times and then all shouted the fourth together: do the same.`,
    tips: [
      'Stamp the beat. Shanties are sung by people pulling together, and the strum should feel like that pull: strong downs, with one small up-strum at the end of the bar.',
      'Am to G: every finger moves, so prepare early. Lift all three fingers together on the last up-strum.',
      'The chorus has the same chords as the verse. Sing it louder.',
    ],
  },
  {
    id: 'sing-oh-susanna',
    title: 'Oh! Susanna (strum and sing)',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 2,
    level: 2,
    bpm: 88,
    beatsPerBar: 4,
    kind: 'chords',
    pattern: 'D-DUD-DU',
    lyricsBy: 'Words and tune: Stephen Foster, 1848 (public domain).',
    sections: [
      part('Intro', 'sing-oh-susanna', 4, [['G', 'I', 'r:3 G3:.5 A3:.5']], { pattern: 'D-------' }),
      part('Verse', 'sing-oh-susanna', 4, [
        ...susannaHalf(['come from Alaba-', 'ma with my', 'banjo on my', 'knee, I\'m', 'going to Louisi-', 'ana, my', 'true love for to'], 'G D', 'see. It', 'G3:3 G3:.5 A3:.5'),
        ...susannaHalf(['rained all night the', 'day I left, the', 'weather it was', 'dry, the', 'sun so hot I', 'froze to death, Su-', 'sanna, don\'t you'], 'G D', 'cry.', 'G3:4'),
      ]),
      part('Chorus', 'sing-oh-susanna', 4, [
        ['C', 'Oh! Su-', 'C4:2 C4:2'], ['C', 'sanna, oh', 'E4 E4:2 E4'], ['G', 'don\'t you cry for', 'D4 D4 B3 G3'], ['D', 'me, for I', 'A3:3 G3:.5 A3:.5'],
        ['G', 'come from Alaba-', 'B3 D4 D4:1.5 E4:.5'], ['G', 'ma with my', 'D4 B3 G3:1.5 A3:.5'], ['G D', 'banjo on my', 'B3 B3 A3 A3'], ['G', 'knee.', 'G3:4'],
      ]),
    ],
    repeat: 2,
    about: `Stephen Foster's 1848 hit, and still one of the best first songs with three chords: G, C and D. The verse sits on G with a visit to D; the chorus opens on C, which is why it sounds like the sun coming out. The tune starts just before the first full bar, on the words "I come".`,
    tips: [
      'The singing starts one beat before the bar ("I come…"). The intro bar gives you one strum; come in on its last beat.',
      'Bar 7 of each line has two chords: G for two beats, D for two. Strum "down, down-up" on each.',
      'If singing and strumming together falls apart, go back to four plain down-strums per bar until the words are automatic, then bring the pattern back.',
    ],
  },
  {
    id: 'sing-jingle-bells',
    title: 'Jingle Bells (strum and sing)',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 2,
    level: 3,
    bpm: 96,
    beatsPerBar: 4,
    kind: 'chords',
    pattern: 'D-DUD-DU',
    lyricsBy: 'Words and tune: James Lord Pierpont, 1857 (public domain).',
    sections: [
      part('Chorus', 'sing-jingle-bells', 4, [
        ['G', 'Jingle bells,', 'E4 E4 E4:2'], ['G', 'jingle bells,', 'E4 E4 E4:2'], ['G', 'jingle all the', 'E4 G4 C4:1.5 D4:.5'], ['G', 'way!', 'E4:4'],
        ['C', 'Oh, what fun it', 'F4 F4 F4:1.5 F4:.5'], ['G', 'is to ride in a', 'F4 E4 E4 E4:.5 E4:.5'], ['A7', 'one-horse open', 'E4 D4 D4 E4'], ['D7', 'sleigh, hey!', 'D4:2 G4:2'],
        ['G', 'Jingle bells,', 'E4 E4 E4:2'], ['G', 'jingle bells,', 'E4 E4 E4:2'], ['G', 'jingle all the', 'E4 G4 C4:1.5 D4:.5'], ['G', 'way!', 'E4:4'],
        ['C', 'Oh, what fun it', 'F4 F4 F4:1.5 F4:.5'], ['G', 'is to ride in a', 'F4 E4 E4 E4:.5 E4:.5'], ['D7', 'one-horse open', 'G4 G4 F4 D4'], ['G', 'sleigh.', 'C4:4'],
      ], { shift: -5 }),
    ],
    repeat: 3,
    about: `The chorus everybody knows, in the key of G. Four bars of G give you time to settle the strum; then the chords start to move, and the pair A7 to D7 in the middle is the classic "we are coming back round" signal.`,
    tips: [
      'A7 then D7 then G: each of these chords pulls to the next. Listen for it: the same chain turns up in hundreds of songs.',
      'Keep the strum light and bouncy. This is a sleigh ride, not a march.',
      'The app plays the chorus three times. Sing it louder each time.',
    ],
  },
  {
    id: 'sing-happy-birthday',
    title: 'Happy Birthday (strum and sing)',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 2,
    level: 3,
    bpm: 84,
    beatsPerBar: 3,
    kind: 'chords',
    pattern: 'D-D-D-',
    lyricsBy: 'Tune: Mildred and Patty Hill, 1893; words traditional (public domain).',
    sections: [
      part('Song', 'sing-happy-birthday', 3, [
        ['G', 'Happy', 'r:2 G3:.5 G3:.5'], ['G', 'birthday to', 'A3 G3 C4'], ['D7', 'you, happy', 'B3:2 G3:.5 G3:.5'], ['D7', 'birthday to', 'A3 G3 D4'], ['G', 'you, happy', 'C4:2 G3:.5 G3:.5'],
        ['G', 'birthday, dear', 'G4 E4 C4'], ['C', '(name), happy', 'B3 A3 F4:.5 F4:.5'], ['G D7', 'birthday to', 'E4 C4 D4'], ['G', 'you.', 'C4:3'],
      ], { shift: -5 }),
    ],
    repeat: 2,
    about: `The most useful song a guitarist can know, and the reason to learn it now rather than at the party. It is a waltz: three beats in a bar, and the singing starts on beat three of the first bar ("Hap-py").`,
    tips: [
      'Three down-strums a bar: "ONE two three". The first of each bar is the strong one.',
      'Count the first bar aloud, "one, two, hap-py", so that everyone comes in together. That is the leader\'s job, and the leader is the one with the guitar.',
      'In the second-to-last bar the chord changes halfway through, from G to D7. Slow down there as much as you like: everybody does.',
    ],
  },
  {
    id: 'sing-silent-night',
    title: 'Silent Night (strum and sing)',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 2,
    level: 3,
    bpm: 84,
    beatsPerBar: 3,
    kind: 'chords',
    pattern: 'D-D-D-',
    lyricsBy: 'Tune: Franz Gruber, 1818. English words: John Freeman Young, 1859 (public domain).',
    sections: [
      part('Verse', 'sing-silent-night', 3, [
        ['D', 'Silent', 'A3:1.5 B3:.5 A3'], ['D', 'night,', 'F#3:3'], ['D', 'holy', 'A3:1.5 B3:.5 A3'], ['D', 'night,', 'F#3:3'],
        ['A7', 'all is', 'E4:2 E4'], ['A7', 'calm,', 'C#4:3'], ['D', 'all is', 'D4:2 D4'], ['D', 'bright', 'A3:3'],
        ['G', 'round yon', 'B3:2 B3'], ['G', 'virgin', 'D4:1.5 C#4:.5 B3'], ['D', 'mother and', 'A3:1.5 B3:.5 A3'], ['D', 'child,', 'F#3:3'],
        ['G', 'holy', 'B3:2 B3'], ['G', 'infant so', 'D4:1.5 C#4:.5 B3'], ['D', 'tender and', 'A3:1.5 B3:.5 A3'], ['D', 'mild,', 'F#3:3'],
        ['A7', 'sleep in', 'E4:2 E4'], ['A7', 'heavenly', 'G4:1.5 E4:.5 C#4'], ['D', 'peace,', 'D4:3'], ['D', '', 'F#4:3'],
        ['D', 'sleep in', 'D4 A3 F#3'], ['A7', 'heavenly', 'A3:1.5 G3:.5 E3'], ['D', 'peace.', 'D3:3'], ['D', '', '~:3'],
      ]),
    ],
    repeat: 2,
    about: `Written for guitar in 1818, because the church organ was broken. Three chords, D, G and A7, in a slow, rocking waltz. It is the gentlest song in the songbook: play it softly, and let each chord ring.`,
    tips: [
      'Strum softly near the fretboard with the pad of your thumb for a warm, quiet sound.',
      'Each chord lasts at least two bars, so there is no hurry anywhere.',
      'On "sleep in heavenly peace" the tune climbs to its highest note. Let the guitar grow a little louder with it, then settle.',
    ],
  },
  {
    id: 'sing-auld-lang-syne',
    title: 'Auld Lang Syne (strum and sing)',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 2,
    level: 3,
    bpm: 80,
    beatsPerBar: 4,
    kind: 'chords',
    pattern: 'D-DUD-DU',
    lyricsBy: 'Words: Robert Burns, 1788. Tune: traditional Scottish (public domain).',
    sections: [
      part('Intro', 'sing-auld-lang-syne', 4, [['G', 'Should', 'r:3 G3']], { pattern: 'D-------', shift: -5 }),
      part('Verse', 'sing-auld-lang-syne', 4, [
        ['G', 'auld acquaintance', 'C4:1.5 C4:.5 C4 E4'], ['D', 'be forgot, and', 'D4:1.5 C4:.5 D4 E4'], ['G', 'never brought to', 'C4:1.5 C4:.5 E4 G4'], ['C', 'mind? Should', 'A4:3 A4'],
        ['G', 'auld acquaintance', 'G4:1.5 E4:.5 E4 C4'], ['D', 'be forgot, and', 'D4:1.5 C4:.5 D4 E4:.5 D4:.5'], ['C D', 'auld lang', 'C4:1.5 A3:.5 A3 G3'], ['G', 'syne? For', 'C4:3 A4'],
      ], { shift: -5 }),
      part('Chorus', 'sing-auld-lang-syne', 4, [
        ['G', 'auld lang', 'G4:1.5 E4:.5 E4 C4'], ['D', 'syne, my dear, for', 'D4:1.5 C4:.5 D4 A4'], ['G', 'auld lang', 'G4:1.5 E4:.5 E4 G4'], ['C', 'syne, we\'ll', 'A4:3 A4'],
        ['G', 'take a cup of', 'G4:1.5 E4:.5 E4 C4'], ['D', 'kindness yet, for', 'D4:1.5 C4:.5 D4 E4:.5 D4:.5'], ['C D', 'auld lang', 'C4:1.5 A3:.5 A3 G3'], ['G', 'syne.', 'C4:4'],
      ], { shift: -5 }),
    ],
    repeat: 2,
    about: `The song the world sings at midnight on New Year's Eve. Rabindranath Tagore borrowed this very tune for a Bengali song about old friends, and its five-note scale is the one Indian music calls Raga Bhupali. Here it is in G with three chords, G, C and D.`,
    tips: [
      'The singing starts on the last beat of the intro bar ("Should…"). One strum, count "two, three", and sing on four.',
      'In the bar with two chords (C then D), play "down, down-up" on each.',
      'Verse and chorus use exactly the same chords. Once the verse is safe, you know the whole song.',
    ],
  },
  {
    id: 'trad-amazing-grace-chords',
    title: 'Amazing Grace (strum and sing)',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 2,
    level: 3,
    bpm: 84,
    beatsPerBar: 3,
    kind: 'chords',
    pattern: 'D-DUDU',
    lyricsBy: 'Words: John Newton, 1779. Tune: "New Britain", traditional American (public domain).',
    sections: [
      part('Intro', 'sing-amazing-grace', 3, [['G', 'A-', 'r:2 G3']], { pattern: 'D-----', shift: -5 }),
      graceVerse('Verse 1', ['mazing', 'grace! how', 'sweet the', 'sound, that', 'saved a', 'wretch like', 'me!', 'I', 'once was', 'lost, but', 'now am', 'found, was', 'blind, but', 'now I', 'see.', "'Twas"]),
      graceVerse('Verse 2', ['grace that', 'taught my', 'heart to', 'fear, and', 'grace my', 'fears re-', 'lieved;', 'how', 'precious', 'did that', 'grace ap-', 'pear the', 'hour I', 'first be-', 'lieved.', 'Through']),
      graceVerse('Verse 3', ['many', 'dangers,', 'toils and', 'snares, I', 'have al-', 'ready', 'come;', "'tis", 'grace hath', 'brought me', 'safe thus', 'far, and', 'grace will', 'lead me', 'home.', ''], true),
    ],
    about: `The whole hymn, three verses, in the key of G with the words on screen. The strum is the waltz pattern: one firm down-strum on beat one, then lighter "down-up, down-up". G7 pushes towards C, and D7 pulls back home to G: two of the most useful movements in all of song accompaniment.`,
    tips: [
      'Every line begins one beat early, on beat three of the bar before ("A-mazing", "that saved", "I once"). The words on screen are split by bar, so a word at the end of a box belongs to the next line.',
      'Let the first strum of each bar be the strongest. Keep beats two and three light, on the thinner strings.',
      'Verse three ends the song: slow the last two bars right down and let the final G ring.',
    ],
  },
  {
    id: 'trad-when-the-saints',
    title: 'When the Saints Go Marching In',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 2,
    level: 3,
    bpm: 100,
    beatsPerBar: 4,
    kind: 'chords',
    pattern: 'D-DU-UDU',
    lyricsBy: 'Words and tune: traditional American spiritual (public domain). The app shows the words only; the tune is not played for this one.',
    sections: [
      part('Intro', 'sing-when-the-saints', 4, [['G', 'Oh, when the', '']], { pattern: 'D-------' }),
      part('Verse', 'sing-when-the-saints', 4, [
        ['G', 'saints', ''], ['G', 'go marching', ''], ['G', 'in,', ''], ['G', 'oh, when the', ''],
        ['G', 'saints go', ''], ['G', 'marching', ''], ['D7', 'in,', ''], ['D7', 'oh Lord, I', ''],
        ['G', 'want to', ''], ['G7', 'be in that', ''], ['C', 'number,', ''], ['C', 'when the', ''],
        ['G', 'saints go', ''], ['D7', 'marching', ''], ['G', 'in.', ''], ['G', '(Oh, when the)', ''],
      ], { repeat: 3 }),
    ],
    about: `A New Orleans street-parade favourite, with the words under the highway. The first three words are sung before the first full bar; the intro bar gives you one strum to sing them over. Six bars of G at the start give you time to lock in the strum before the chords begin to move.`,
    tips: [
      'This one has words but no tune line: you know how it goes. Sing out.',
      'G7 is the signpost: when you hear it, C is next.',
      'Parade bands play it faster each time round. Try the second and third rounds a little louder instead.',
    ],
  },
  {
    id: 'sing-om-jai-jagdish-hare',
    title: 'Om Jai Jagdish Hare (strum and sing)',
    artist: 'Traditional',
    style: 'indian',
    arrangement: 'chords',
    difficulty: 2,
    level: 3,
    bpm: 76,
    beatsPerBar: 4,
    kind: 'chords',
    pattern: 'D-D-D-DU',
    lyricsBy: 'Words: Pandit Shardha Ram Phillauri, 1870s. Tune: traditional (public domain). The tune is the one in the single-note version of this aarti; the chords are this app\'s own simple accompaniment.',
    sections: [
      part('Aarti', 'sing-om-jai-jagdish-hare', 4, [
        ['G', 'Om Jai Jagdish Hare,', 'G3:2 G3:2'], ['G', '', 'G3 G3 G3 F#3'], ['G', '', 'G3:3 A3'],
        ['Am', 'Swami Jai Jagdish Hare,', 'A3 B3 C4:2'], ['G', '', 'D4 D4 E4:.5 D4:.5 C4'], ['G D', '', 'B3 C4 A3:2'],
        ['D', 'Bhakt janon ke sankat,', 'A3 B3 A3 B3'], ['C', '', 'C4 C4 B3 A3'], ['G', '', 'B3 A3 G3:2'],
        ['D', 'Daas janon ke sankat,', 'A3 B3 A3 B3'], ['C', '', 'C4 C4 B3 A3'], ['G', '', 'B3 A3 G3:2'],
        ['G D', 'Kshan mein door kare,', 'G3 G3 A3:2'], ['G', '', 'B3 A3 G3:2'], ['D Em', '', 'F#3:2 E3:2'],
        ['D', 'Om Jai Jagdish Hare.', 'A3:2 A3:2'], ['D', '', 'A3 A3 B3 A3'], ['G', '', 'G3 F#3 G3:2'],
      ]),
    ],
    repeat: 3,
    about: `The refrain of the aarti sung in homes and temples across North India, with guitar chords and the words on screen. The harmonium usually holds one drone under this melody; on the guitar, four open chords (G, C, D and A minor, with a touch of E minor) follow the tune's rise and fall. Each line of words is shown when it begins and stays up for its three bars.`,
    tips: [
      'Strum softly and evenly: three down-strums and a small "down-up" at the end of each bar. The voice leads; the guitar is the tanpura and the tabla together.',
      'Listen first. The app plays the tune over the chords so you can hear where each line begins.',
      'If the key is too low or too high for your voice, put a capo on and play the same shapes: every fret raises it by one step.',
    ],
  },
];

export default SONGBOOK;

// ---------------------------------------------------------------------------------------------
// Words and tunes for the app's own original songs
// ---------------------------------------------------------------------------------------------

const paperBoats = (name, w) => part(name, 'pop-paper-boats', 4, [
  ['Em', w[0], 'E4 E4 D4 B3'], ['Am', w[1], 'C4 B3 A3:2'], ['Em', w[2], 'E4 E4 D4 B3'], ['Am', w[3], 'C4 D4 E4:2'],
  ['Em', w[4], 'G4 G4 E4 E4'], ['Em', w[5], 'E4:2 B3:2'], ['Am', w[6], 'A3 C4 E4:2'], ['Am', w[7], 'E4 D4 C4:2'],
  ['Em', w[8], 'E4 E4 D4 B3'], ['Am', w[9], 'C4 B3 A3:2'], ['Em', w[10], 'E4 E4 D4 B3'], ['Am', w[11], 'C4 D4 E4:2'],
  ['Am', w[12], 'E4 E4 C4:2'], ['Am', w[13], 'A3:4'], ['Em', w[14], 'B3 G3 E3:2'], ['Em', '', ''],
]);

const bicycleEnd = [
  ['G', 'Past the bakery,', 'G3 B3 D4:.5 D4:.5 D4'], ['G', 'past the park,', 'D4 B3 G3:2'], ['C', 'wave to the dog', 'E4 E4 E4 C4'], ['G', 'who loves to bark.', 'D4 D4 B3 G3'],
  ['G', 'Home is where the', 'B3 B3 D4 D4'], ['D', 'wheels will roll:', 'D4 C4 A3:2'], ['G', 'Sunday, Sunday,', 'B3 A3 B3 A3'], ['G', 'good for the soul.', 'B3 A3 A3 G3'],
];
const bicycle = (name, w) => part(name, 'pop-sunday-bicycle', 4, [
  ['G', w[0], 'D4 D4 B3 B3'], ['G', w[1], 'B3 A3 G3:2'], ['C', w[2], 'E4 E4 E4 C4'], ['G', w[3], 'D4 B3 G3:2'],
  ['G', w[4], 'D4 D4 B3 B3'], ['G', w[5], 'B3 B3 D4:2'], ['D', w[6], 'A3 D4 D4 A3'], ['D', w[7], 'A3 B3 A3:2'],
  ...bicycleEnd,
]);

export const WORDS = {
  'bolly-pehli-baarish': {
    lyricsBy: ORIGINAL,
    repeat: 2,
    sections: [
      part('Verse 1', 'bolly-pehli-baarish', 4, [
        ['Em', 'Pehli baarish', 'B3 B3 A3 G3'], ['Em', 'aayi hai,', 'G3 A3 B3:2'], ['Am', 'khidki pe', 'C4 C4 A3:2'], ['Am', 'boondein hain.', 'A3 B3 C4:2'],
        ['Em', 'Bheegi si', 'B3 B3 G3:2'], ['Em', 'yeh shaam hai,', 'G3 A3 B3:2'], ['Am', 'dil mein tera', 'C4 B3 A3 A3'], ['Em', 'naam hai.', 'G3:2 E3:2'],
      ]),
      part('Verse 2', 'bolly-pehli-baarish', 4, [
        ['Em', 'Thandi hawa', 'B3 B3 A3 G3'], ['Em', 'gaati hai,', 'G3 A3 B3:2'], ['Am', 'mitti ki', 'C4 C4 A3:2'], ['Am', 'khushboo hai.', 'A3 B3 C4:2'],
        ['Em', 'Chai ki pyaali', 'B3 B3 A3 G3'], ['Em', 'haathon mein,', 'G3 A3 B3:2'], ['Am', 'yaad teri', 'C4 B3 A3:2'], ['Em', 'saath hai.', 'G3:2 E3:2'],
      ]),
    ],
  },
  'bolly-chai-on-the-terrace': {
    lyricsBy: ORIGINAL,
    sections: [
      part('Verse 1', 'bolly-chai-on-the-terrace', 4, [
        ['G', 'Chhat pe baithe', 'B3 B3 A3 G3'], ['G', 'hum dono,', 'B3 A3 D4:2'], ['Em', 'haathon mein', 'E4 D4 B3:2'], ['Em', 'chai ki pyaali.', 'B3 B3 A3 G3'],
        ['C', 'Dheere dheere', 'E4 E4 D4 C4'], ['C', 'shaam dhali,', 'C4 D4 E4:2'], ['D', 'baatein teri', 'D4 D4 C4 A3'], ['D', 'pyaari pyaari.', 'A3 A3 B3 A3'],
        ['G', 'Door kahin', 'B3 B3 D4:2'], ['G', 'ek taara', 'D4 E4 D4:2'], ['Em', 'dekhe humko,', 'E4 E4 D4 B3'], ['Em', 'muskuraaye.', 'B3 A3 G3 G3'],
        ['C', 'Kehna tha jo', 'C4 C4 D4 E4'], ['D', 'keh na paaye,', 'D4 C4 B3 A3'], ['G', 'chai thandi', 'G3 A3 B3:2'], ['G', 'ho jaaye.', 'B3 A3 G3:2'],
      ]),
      part('Verse 2', 'bolly-chai-on-the-terrace', 4, [
        ['G', 'Subah hogi,', 'B3 B3 A3 G3'], ['G', 'phir milenge,', 'B3 B3 D4 D4'], ['Em', 'yahi chhat aur', 'E4 D4 B3 B3'], ['Em', 'yahi kahaani.', 'B3:.5 B3:.5 A3 G3 G3'],
        ['C', 'Tum hanso to', 'E4 E4 D4 C4'], ['C', 'din khile,', 'C4 D4 E4:2'], ['D', 'meri duniya', 'D4 D4 C4:.5 C4:.5 A3'], ['D', 'tumse roshan.', 'A3 A3 B3 A3'],
        ['G', 'Kal ka kya hai,', 'B3 B3 D4 D4'], ['G', 'kisne jaana?', 'D4 E4 D4 D4'], ['Em', 'Aaj ka pal', 'E4 D4 B3:2'], ['Em', 'apna hai.', 'B3 A3 G3:2'],
        ['C', 'Thaam lo yeh', 'C4 D4 E4:2'], ['D', 'haath mera,', 'D4 C4 A3:2'], ['G', 'chai phir se', 'G3 A3 B3:2'], ['G', 'ban jaaye.', 'B3 A3 G3:2'],
      ]),
    ],
  },
  'bolly-dil-ki-dhun': {
    lyricsBy: ORIGINAL,
    repeat: 2,
    sections: [
      part('Verse', 'bolly-dil-ki-dhun', 4, [
        ['Em', 'Raat ki khaamoshi mein', 'B3 B3:.5 A3:.5 G3:.5 A3:.5 B3'], ['C', 'ek dhun si aati hai,', 'C4 C4:.5 D4:.5 E4:.5 D4:.5 C4'], ['G', 'jaane kahaan se yeh', 'D4 D4:.5 B3:.5 G3:.5 A3:.5 B3'], ['D', 'dil ko bulaati hai.', 'A3 A3:.5 B3:.5 C4:.5 B3:.5 A3'],
        ['Em', 'Aankhen band karoon to', 'B3 B3:.5 A3:.5 G3:.5 A3:.5 B3'], ['C', 'tera chehra dikhta hai,', 'C4:.5 C4:.5 C4:.5 D4:.5 E4:.5 D4:.5 C4'], ['G', 'saanson ki taal pe', 'D4 D4:.5 B3:.5 G3 B3'], ['D', 'koi geet likhta hai.', 'A3 A3:.5 B3:.5 C4:.5 B3:.5 A3'],
        ['Em', 'Shehar so gaya hai', 'B3 B3:.5 A3:.5 G3:.5 A3:.5 B3'], ['C', 'par main jaaga hoon,', 'C4 C4:.5 D4:.5 E4 C4'], ['G', 'teri hi yaadon ke', 'D4 D4:.5 B3:.5 G3:.5 A3:.5 B3'], ['D', 'peeche bhaaga hoon.', 'A3 A3:.5 B3:.5 C4 A3'],
        ['Em', 'Ab toh sun le', 'E4 E4 D4 B3'], ['C', 'meri yeh sadaa:', 'C4 C4:.5 D4:.5 E4 E4'], ['D', 'dil ki dhun', 'D4 E4 F#4:2'], ['D', 'hai teri adaa.', 'F#4 E4:.5 D4:.5 C4 A3'],
      ]),
      part('Chorus', 'bolly-dil-ki-dhun', 4, [
        ['G', 'Dil ki dhun,', 'B3 D4 G4:2'], ['D', 'dil ki dhun,', 'A3 D4 F#4:2'], ['Em', 'tu hi meri', 'G4 G4 E4 E4'], ['C', 'dil ki dhun.', 'E4 D4 C4:2'],
        ['G', 'Har dhadkan mein', 'B3 D4 D4 B3'], ['D', 'tera naam,', 'A3 D4 D4:2'], ['Em', 'subah ho ya', 'E4 E4 G4 E4'], ['C', 'dhalti shaam.', 'E4 D4 C4:2'],
        ['G', 'Dil ki dhun,', 'B3 D4 G4:2'], ['D', 'dil ki dhun,', 'A3 D4 F#4:2'], ['Em', 'gaaye yeh', 'G4 G4 E4:2'], ['C', 'saara jahaan.', 'E4 D4 C4 E4'],
        ['G', 'Tu jo sune', 'D4 D4 B3 G3'], ['D', 'toh mile sukoon:', 'A3 A3:.5 B3:.5 C4 A3'], ['G', 'dil ki dhun.', 'B3 A3 G3:2'], ['G', '', ''],
      ]),
    ],
  },
  'pop-paper-boats': {
    lyricsBy: ORIGINAL,
    sections: [
      paperBoats('Verse 1', ['Paper boats on', 'puddle seas,', 'sailing past the', 'fallen leaves.', 'I folded one', 'for you', 'and watched it', 'drift from view.', "Paper boats don't", 'ask for more', 'than a little', 'rain to pour.', 'So let it', 'rain,', 'let it rain.']),
      paperBoats('Verse 2', ['Summer comes and', 'puddles dry,', 'paper sails turn', 'into sky.', 'I kept the one', 'you made;', 'its colours', 'never fade.', "Paper boats don't", 'need the sea,', 'just a hand to', 'set them free.', 'So let them', 'go,', 'let them go.']),
    ],
  },
  'pop-sunday-bicycle': {
    lyricsBy: ORIGINAL,
    repeat: 1,
    sections: [
      bicycle('Verse 1', ['Sunday morning,', 'sleepy town,', 'bicycle bell', 'ringing down.', 'Empty road and', 'open sky,', 'nowhere to be,', 'so am I.']),
      bicycle('Verse 2', ["Monday's coming,", 'let it wait.', 'Chai is hot on', "someone's gate.", 'Two more corners,', 'then the hill,', 'feet up high and', 'time stands still.']),
    ],
  },
  'pop-postcard-summer': {
    lyricsBy: ORIGINAL,
    repeat: 2,
    sections: [
      part('Verse', 'pop-postcard-summer', 4, [
        ['G', 'You sent a postcard', 'B3:.5 B3:.5 B3 D4 D4'], ['D', 'from the sea:', 'A3 A3 D4:2'], ['Em', 'blue umbrellas,', 'E4 E4 D4 B3'], ['C', 'you and me.', 'C4 D4 E4:2'],
        ['G', 'Written sideways', 'D4 D4 B3 G3'], ['D', 'round the stamp,', 'A3 B3 A3:2'], ['Em', '"Wish you were here', 'G4 G4 E4 E4'], ['C', 'by the lamp."', 'E4 D4 C4:2'],
      ]),
      part('Bridge', 'pop-postcard-summer', 4, [
        ['Am', 'And the summer', 'A3 A3 C4 C4'], ['C', 'folds away', 'E4 D4 C4:2'], ['G', 'like a letter', 'B3 B3 D4 D4'], ['D', 'in a drawer,', 'D4 C4 A3:2'],
        ['Am', 'but I read it', 'A3 A3 C4 E4'], ['C', 'every day', 'E4 E4 G4:2'], ['D', "and I'm", 'F#4:2 D4:2'], ['D', 'back on the shore.', 'A3 B3 C4 D4'],
      ]),
      part('Chorus', 'pop-postcard-summer', 4, [
        ['G', 'Postcard summer,', 'G4 G4 D4 D4'], ['D', 'paper sun,', 'F#4 E4 D4:2'], ['Em', 'every evening', 'E4 E4 G4 G4'], ['C', 'just begun.', 'E4 D4 C4:2'],
        ['G', 'Postcard summer,', 'G4 G4 D4 D4'], ['D', 'stay with me', 'F#4 E4 D4:2'], ['C', 'till the tide comes', 'E4 E4 D4 C4'], ['G', 'back to the sea.', 'B3 A3 A3 G3'],
      ]),
    ],
  },
};
