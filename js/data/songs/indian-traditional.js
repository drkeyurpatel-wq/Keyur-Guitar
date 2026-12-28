// data/songs/indian-traditional.js — traditional Indian practice patterns (alankars), a traditional aarti,
// and original pieces composed in well-known ragas and taals. Nothing here is taken from a film or a
// copyrighted recording. Schema: docs/ARCHITECTURE.md → Content. Validated by tests/data.test.js.
//
// Sargam used in the notes below, with Sa placed on G (the open 3rd string):
//   Sa G · Re A · Ga B · Ma C · Pa D · Dha E · Ni F# · upper Sa G

import { tune } from './traditional.js';

export default [
  // ------------------------------------------------------------------------------------------------
  // Level 0 — open strings only
  // ------------------------------------------------------------------------------------------------
  {
    id: 'indian-dawn-alaap',
    title: 'Dawn Alaap (open strings)',
    artist: 'Original',
    style: 'indian',
    arrangement: 'melody',
    difficulty: 1,
    level: 0,
    bpm: 56,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('indian-dawn-alaap', 4, `
      G3:2 B3:2 | E4:4 | B3 G3 B3 E4 | B3:4 |
      G3:2 D3:2 | G3 B3 G3 D3 | A2:2 D3:2 | G3:4 |
      E4:2 B3:2 | G3 D3 G3 B3 | G3:2 D3:2 | E2:4`),
    about: `An alaap is the slow, unhurried opening of a raga, where the musician simply explores the notes. This one needs no fretting at all: the six open strings of a guitar happen to form a five-note scale, so you can make real music on day one using only your picking hand. Let every note ring into the next, like a tanpura drone.`,
    tips: [
      "Your fretting hand can rest. Put all your attention on plucking the correct string cleanly, with a relaxed downward stroke.",
      "The long notes last two or four beats. Do not touch the string again until the next note — silence and sustain are part of the music.",
      "The very last note is the thickest string. Pluck it firmly and feel the body of the guitar hum against you.",
    ],
  },

  // ------------------------------------------------------------------------------------------------
  // Levels 1–3 — sargam patterns (alankars) and a traditional aarti
  // ------------------------------------------------------------------------------------------------
  {
    id: 'indian-sargam-ladder',
    title: 'Sargam Ladder (Sa Re Ga Ma)',
    artist: 'Traditional',
    style: 'indian',
    arrangement: 'melody',
    difficulty: 1,
    level: 1,
    bpm: 66,
    beatsPerBar: 4,
    kind: 'notes',
    repeat: 2,
    notes: tune('indian-sargam-ladder', 4, `
      G3 A3 B3 C4 | D4 E4 F#4 G4 | G4 F#4 E4 D4 | C4 B3 A3 G3`),
    about: `Sa Re Ga Ma Pa Dha Ni Sa — the first thing every Indian music student sings, climbing up (aaroh) and coming back down (avroh). On the guitar it is exactly the G major scale, starting on the open 3rd string. Sing the note names as you play: connecting voice, ear and fingers is how melodies start to live in your hands.`,
    tips: [
      "Sa is the open G string. Re is fret 2 on the same string; Ga is the open B string; Ma and Pa are frets 1 and 3 on it; Dha is the open high e; Ni and upper Sa are frets 2 and 3.",
      "Use finger 2 for every fret-2 note, finger 1 for fret 1 and finger 3 for fret 3. The hand never moves.",
      "Say or sing \"Sa, Re, Ga, Ma…\" out loud while you play. If your voice and the guitar agree, your guitar is in tune and so are you.",
    ],
  },
  {
    id: 'indian-om-jai-jagdish-hare',
    title: 'Om Jai Jagdish Hare',
    artist: 'Traditional',
    style: 'indian',
    arrangement: 'melody',
    difficulty: 2,
    level: 2,
    bpm: 76,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('indian-om-jai-jagdish-hare', 4, `
      G3:2 G3:2 | G3 G3 G3 F#3 | G3:3 A3 |
      A3 B3 C4:2 | D4 D4 E4:.5 D4:.5 C4 | B3 C4 A3:2 |
      A3 B3 A3 B3 | C4 C4 B3 A3 | B3 A3 G3:2 |
      A3 B3 A3 B3 | C4 C4 B3 A3 | B3 A3 G3:2 |
      G3 G3 A3:2 | B3 A3 G3:2 | F#3:2 E3:2 |
      A3:2 A3:2 | A3 A3 B3 A3 | G3 F#3 G3:2`),
    about: `The refrain of the aarti sung in homes and temples across North India, written in the 1870s. The melody circles around Sa, dips to the note just below it, and rises only as far as Dha — a small, gentle range that sits entirely in open position. An aarti is sung freely by the people in the room, so the rhythm written here is one simple, steady way of playing it.`,
    tips: [
      "Six short lines: Om jai Jagdish hare · Swami jai Jagdish hare · Bhakt jano ke sankat · Das jano ke sankat · Kshan mein door kare · Om jai Jagdish hare. Lines three and four are identical.",
      "The dip below Sa goes to fret 4 on the 4th string (lower Ni). Use your little finger, or finger 3 if the stretch feels easier.",
      "Use Wait mode and sing or hum along. When the melody follows the words, the timing looks after itself.",
      "Line five ends on two low, long notes on the 4th string. Let them ring; they lead back into the final \"Om jai\".",
    ],
  },
  {
    id: 'indian-alankar-in-threes',
    title: 'Alankar in Threes',
    artist: 'Traditional',
    style: 'indian',
    arrangement: 'melody',
    difficulty: 2,
    level: 2,
    bpm: 72,
    beatsPerBar: 3,
    kind: 'notes',
    notes: tune('indian-alankar-in-threes', 3, `
      G3 A3 B3 | A3 B3 C4 | B3 C4 D4 | C4 D4 E4 | D4 E4 F#4 | E4 F#4 G4 |
      G4 F#4 E4 | F#4 E4 D4 | E4 D4 C4 | D4 C4 B3 | C4 B3 A3 | B3 A3 G3`),
    about: `An alankar ("ornament") is a pattern carried step by step through the scale. This one is the classic "Sa Re Ga, Re Ga Ma, Ga Ma Pa…": three notes up, drop back one, three notes up again. Teachers have used it for centuries because it trains fingers and ears at the same time — and because fast runs in film songs and guitar solos are made of exactly these shapes.`,
    tips: [
      "Each bar starts one note higher than the last on the way up, and one note lower on the way down. Once you see the rule you no longer need to read every note.",
      "Sing it: \"Sa Re Ga, Re Ga Ma, Ga Ma Pa, Ma Pa Dha, Pa Dha Ni, Dha Ni Sa\".",
      "Lean slightly on the first note of each group of three. That small accent turns an exercise into music.",
    ],
  },
  {
    id: 'indian-alankar-zigzag',
    title: 'Zigzag Alankar (Sa Ga, Re Ma)',
    artist: 'Traditional',
    style: 'indian',
    arrangement: 'melody',
    difficulty: 3,
    level: 3,
    bpm: 70,
    beatsPerBar: 4,
    kind: 'notes',
    repeat: 2,
    notes: tune('indian-alankar-zigzag', 4, `
      G3:.5 B3:.5 A3:.5 C4:.5 B3:.5 D4:.5 C4:.5 E4:.5 | D4:.5 F#4:.5 E4:.5 G4:.5 G4:2 |
      G4:.5 E4:.5 F#4:.5 D4:.5 E4:.5 C4:.5 D4:.5 B3:.5 | C4:.5 A3:.5 B3:.5 G3:.5 G3:2`),
    about: `The skipping alankar "Sa Ga, Re Ma, Ga Pa, Ma Dha, Pa Ni, Dha Sa" — up a third, back a step, all the way through the scale and down again. Skipping notes forces your picking hand to cross strings constantly, which is the single most useful skill for playing melodies cleanly.`,
    tips: [
      "Pick down-up-down-up without exception. When a skip lands on a new string, trust the pattern rather than starting again with a downstroke.",
      "Sing the pairs: \"Sa-Ga, Re-Ma, Ga-Pa, Ma-Dha, Pa-Ni, Dha-Sa\". The second note of each pair is always two scale steps above the first.",
      "This is harder than it looks. Start at 60% speed and raise it a little each day.",
    ],
  },
  {
    id: 'indian-keherwa-groove',
    title: 'Keherwa Groove (8-beat)',
    artist: 'Original',
    style: 'indian',
    arrangement: 'chords',
    difficulty: 3,
    level: 3,
    bpm: 92,
    beatsPerBar: 4,
    kind: 'chords',
    bars: ['Am', 'Am', 'Dm', 'Am', 'G', 'G', 'Am', 'Am', 'Am', 'Am', 'Dm', 'Am', 'G', 'Em', 'Am', 'Am'],
    pattern: 'D-xU-UxU',
    about: `Keherwa is the eight-count rhythm cycle behind most Hindi film songs, bhajans and qawwalis — the lilting "dha-ge-na-ti, na-ka-dhin-na" of the tabla and dholak. This is how a guitar plays it: a firm down-strum on one, then muted "chick" strums and light up-strums that copy the drum. Learn this groove and you can accompany a huge number of songs.`,
    tips: [
      "Count \"1 & 2 & 3 & 4 &\". Strum down on 1, mute on 2, up on the \"&\" after 2, up on the \"&\" after 3, mute on 4, up on the last \"&\".",
      "For the muted strum, relax your fretting fingers so they still touch the strings but stop pressing, and strum down: you should hear a dry \"chick\" with no notes in it.",
      "Your strumming hand never stops swinging down-up in eighth notes. The pattern is only a choice of which swings touch the strings.",
      "Clap the groove on your knee before you play it. If you can clap it, you can strum it.",
    ],
  },
  {
    id: 'indian-bhupali-evening',
    title: 'Bhupali Evening',
    artist: 'Original',
    style: 'indian',
    arrangement: 'melody',
    difficulty: 2,
    level: 3,
    bpm: 72,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('indian-bhupali-evening', 4, `
      G3 A3 B3:2 | A3 B3 D4:2 | B3 D4 E4 D4 | B3 A3 G3:2 |
      G3 A3 B3 D4 | E4:2 D4:2 | B3 D4 B3 A3 | G3:4 |
      D4 E4 G4:2 | G4 E4 D4:2 | E4 D4 B3 A3 | B3:2 A3:2 |
      G3 E3 D3 E3 | G3 A3 B3 D4 | B3:2 A3:2 | G3:4`),
    about: `An original melody in Raga Bhupali, the serene evening raga that uses only five notes: Sa, Re, Ga, Pa, Dha. Leave out Ma and Ni from the major scale and nothing can clash — which is why this same five-note scale (guitarists call it the major pentatonic) appears in folk music from Scotland to China, and in many of the sweetest old film melodies.`,
    tips: [
      "Only five notes: G, A, B, D and E. There is no fret-1 note and no F sharp anywhere, so if you play one, you have slipped out of the raga.",
      "Bhupali loves the phrase \"Ga Re Sa\" (B, A, G) as a way of coming home. Notice how many lines end with it.",
      "Bar 13 dips below Sa to the open 4th string and fret 2 on it. Low notes add warmth — play them gently.",
    ],
  },

  // ------------------------------------------------------------------------------------------------
  // Level 4 — six-beat feel and a pentatonic lament
  // ------------------------------------------------------------------------------------------------
  {
    id: 'indian-dadra-sway',
    title: 'Dadra Sway (6-beat)',
    artist: 'Original',
    style: 'indian',
    arrangement: 'chords',
    difficulty: 2,
    level: 4,
    bpm: 132,
    beatsPerBar: 6,
    kind: 'chords',
    bars: ['G', 'G', 'Em', 'Em', 'C', 'C', 'D', 'D', 'G', 'G', 'C', 'C', 'G', 'D', 'G', 'G'],
    pattern: 'D-DD-D',
    about: `Dadra is the six-count cycle of lullabies, lighter bhajans and swaying romantic songs: "dha-dhin-na, dha-tin-na". Western musicians would call it 6/8. The trick is to feel two big pulses in every bar — on counts one and four — with the other counts falling softly in between, like a swing moving forward and back.`,
    tips: [
      "Count \"ONE two three FOUR five six\". Strum down on 1, 3, 4 and 6, and make 1 and 4 clearly stronger.",
      "The tempo number counts the six small beats, so it looks fast. The feel is slow and rocking: two sways per bar.",
      "Aim the strong strums (1 and 4) at the bass strings and the light ones at the treble strings. Instantly it sounds like accompaniment rather than strumming.",
    ],
  },
  {
    id: 'indian-shivaranjani-lament',
    title: 'Shivaranjani Lament',
    artist: 'Original',
    style: 'indian',
    arrangement: 'melody',
    difficulty: 3,
    level: 4,
    bpm: 66,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('indian-shivaranjani-lament', 4, `
      A3 B3 C4:2 | E4:2 C4 B3 | C4 E4 F#4 E4 | C4:2 B3:2 |
      A3:2 B3 C4 | E4 F#4 A4:2 | F#4 E4 C4 B3 | A3:4 |
      E4 F#4 A4:2 | A4 F#4 E4:2 | F#4 E4 C4 B3 | C4:2 B3:2 |
      A3 F#3 E3 F#3 | A3 B3 C4 E4 | C4:2 B3:2 | A3:4`),
    about: `An original melody in Raga Shivaranjani — Bhupali's sorrowful twin. Change just one note of the bright five-note scale (lower Ga by one fret) and the mood turns to longing. Composers of sad film songs have reached for this raga for generations; once you know its sound you will recognise it everywhere. Here Sa is A, fret 2 of the 3rd string.`,
    tips: [
      "The five notes are A, B, C, E and F sharp. The C (string 2, fret 1) is the lowered \"komal Ga\" that gives the raga its ache — linger on it.",
      "The upper Sa is fret 5 on the high e string. Slide finger 3 or 4 up to it from fret 2 and slide back down afterwards; a slide (meend) is exactly right for this style.",
      "Play slowly and let notes overlap a little. This is a melody to be sung through the guitar, not picked out.",
    ],
  },

  // ------------------------------------------------------------------------------------------------
  // Level 7 — a raga with quick runs and a position shift
  // ------------------------------------------------------------------------------------------------
  {
    id: 'indian-yaman-dusk',
    title: 'Yaman at Dusk',
    artist: 'Original',
    style: 'indian',
    arrangement: 'melody',
    difficulty: 4,
    level: 7,
    bpm: 76,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('indian-yaman-dusk', 4, `
      F#3 A3 B3:2 | A3:2 G3:2 | F#3 A3 B3 C#4 | D4:2 B3:2 |
      B3 C#4 E4 F#4 | E4:2 D4:2 | C#4:.5 B3:.5 A3 B3 A3 | G3:4 |
      B3:.5 C#4:.5 E4 F#4:2 | G4:2 F#4 E4 | F#4:.5 E4:.5 D4 C#4 B3 | A3:2 G3:2 |
      F#3:.5 A3:.5 B3:.5 C#4:.5 E4:.5 F#4:.5 G4 | A4:2 G4:2 | F#4:.5 E4:.5 D4:.5 C#4:.5 B3 A3 | G3:4`),
    about: `An original composition in Raga Yaman, traditionally the first raga a student learns and the sound of early evening. Yaman is the major scale with one note raised — Ma becomes "tivra Ma", C sharp instead of C — which gives it a floating, hopeful quality. Its signature move is to begin phrases from the Ni below Sa ("Ni Re Ga") instead of from Sa itself.`,
    tips: [
      "Tivra Ma is C sharp: fret 2 on the B string, where you would normally play C at fret 1. If it sounds like an ordinary major scale, check that note first.",
      "Phrases start from the low Ni — fret 4 on the 4th string — and skip over Sa on the way up, as in the very first bar. That is the grammar of Yaman.",
      "The last line is a run of quick notes across three strings, ending on fret 5 of the high e. Use strict down-up picking and practise that single bar at half speed.",
      "Come to rest on Sa (the open G string) at the end of each section and let it ring before you move on.",
    ],
  },
];
