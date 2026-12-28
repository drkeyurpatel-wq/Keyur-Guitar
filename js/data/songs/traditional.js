// data/songs/traditional.js — traditional / public-domain Western tunes (melodies, chord charts, fingerstyle).
// Schema: docs/ARCHITECTURE.md → Content (Song = compact chart + metadata). Validated by tests/data.test.js.
//
// This file also exports the two small authoring helpers used by all four song files:
//   tune()      writes a melody as note names ("E4 E4 F4 G4 | G4:2 r:2") and turns it into [string, fret, beats]
//   arpeggio()  turns a chord list + a picking pattern into single-note events (fingerstyle pieces)
// Both collect authoring mistakes in TUNE_PROBLEMS instead of throwing, so a typo can never break the app;
// the content validation script asserts that the list is empty.

import { getChord } from '../../core/music.js';

const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const OPEN_MIDI = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
const NOTE_TOKEN = /^([A-G])([#b]?)(\d)(?:@([1-6]))?(?::(\d*\.?\d+))?$/;
const REST_TOKEN = /^([r~])(?::(\d*\.?\d+))?$/;

/** Authoring mistakes found while building the song library (empty when everything is right). */
export const TUNE_PROBLEMS = [];

/**
 * Melody shorthand → compact chart notes.
 *   "E4"      a quarter-note E4 (1 beat)        "E4:.5"  an eighth note        "G3:3"  three beats
 *   "r:2"     a two-beat rest                   "~:2"    hold the previous note two beats longer (a tie)
 *   "A4@2"    play this A4 on string 2 (otherwise the note is placed in open position: the lowest fret)
 *   "|"       bar line — every bar must add up to beatsPerBar
 * `shift` moves the whole tune by that many semitones (a tune written in C, sung in G: shift -5).
 */
export function tune(label, beatsPerBar, src, shift = 0) {
  const notes = [];
  src.split('|').forEach((barSrc, barIndex) => {
    let total = 0;
    for (const tok of barSrc.trim().split(/\s+/).filter(Boolean)) {
      const rest = REST_TOKEN.exec(tok);
      if (rest) {
        const beats = Number(rest[2] ?? 1);
        total += beats;
        const last = notes[notes.length - 1];
        if (rest[1] === '~' && last && last[0] !== 'r') last[2] += beats;
        else notes.push(['r', beats]);
        continue;
      }
      const m = NOTE_TOKEN.exec(tok);
      if (!m) {
        TUNE_PROBLEMS.push(`${label}: bar ${barIndex + 1}: cannot read "${tok}"`);
        continue;
      }
      const midi = 12 * (Number(m[3]) + 1) + LETTER_PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + shift;
      const string = m[4] ? Number(m[4]) : [1, 2, 3, 4, 5, 6].find((s) => OPEN_MIDI[s] <= midi);
      const fret = string ? midi - OPEN_MIDI[string] : -1;
      const beats = Number(m[5] ?? 1);
      total += beats;
      if (!string || fret < 0 || fret > 15) {
        TUNE_PROBLEMS.push(`${label}: bar ${barIndex + 1}: "${tok}" cannot be played there`);
        continue;
      }
      notes.push([string, fret, beats]);
    }
    if (Math.abs(total - beatsPerBar) > 1e-6) {
      TUNE_PROBLEMS.push(`${label}: bar ${barIndex + 1} has ${total} beats, expected ${beatsPerBar}`);
    }
  });
  return notes;
}

/**
 * Fingerstyle shorthand → single-note events picked out of chord shapes.
 *   bars     one chord name per bar, or [chordA, chordB] to split a bar in half
 *   pattern  [[beatOffset, role], …] where role is 'b' (the chord's bass string), 'b2' (the alternate bass
 *            string a thumb would play next) or a string number 1..6
 */
export function arpeggio(label, beatsPerBar, bars, pattern) {
  const events = [];
  bars.forEach((entry, barIndex) => {
    const names = Array.isArray(entry) ? entry : [entry];
    pattern.forEach(([offset, role], k) => {
      const name = names[Math.min(names.length - 1, Math.floor((offset * names.length) / beatsPerBar))];
      const shape = getChord(name);
      if (!shape) {
        TUNE_PROBLEMS.push(`${label}: bar ${barIndex + 1}: chord "${name}" is not in the chord database`);
        return;
      }
      const bass = [6, 5, 4, 3, 2, 1].find((s) => shape.frets[6 - s] >= 0);
      const string = role === 'b' ? bass : role === 'b2' ? (bass === 6 ? 4 : bass - 1) : role;
      const fret = shape.frets[6 - string];
      if (!(fret >= 0)) {
        TUNE_PROBLEMS.push(`${label}: bar ${barIndex + 1}: string ${string} is not played in ${name}`);
        return;
      }
      const next = k + 1 < pattern.length ? pattern[k + 1][0] : beatsPerBar;
      const finger = role === 'b' || role === 'b2' || string >= 4 ? 'p' : 'ima'[3 - string];
      events.push({ t: barIndex * beatsPerBar + offset, dur: next - offset, type: 'note', string, fret, finger, hold: name });
    });
  });
  return events;
}

/**
 * One section of a strum-and-sing song, written bar by bar:
 *   part('Verse 1', 'song-id', 4, [['G', 'A-ma-zing', 'B3:2 D4'], ['G D', 'grace', 'B3:4'], ['C', '', '']], { pattern, repeat, shift })
 * Each row is [chords of the bar ('G' or 'G D' for two), the words sung in that bar, the tune of that bar in the
 * tune() shorthand ('' = the tune rests)]. → { name, bars, lyrics, melody, pattern?, repeat? } for chart.sections.
 */
export function part(name, label, beatsPerBar, rows, { pattern, repeat, shift = 0 } = {}) {
  const bars = rows.map(([chords]) => {
    const list = String(chords).trim().split(/\s+/).filter(Boolean);
    return list.length === 1 ? list[0] : list;
  });
  const lyrics = rows.map((row) => row[1] || '');
  const src = rows.map((row) => (row[2] && row[2].trim() ? row[2] : `r:${beatsPerBar}`)).join(' | ');
  const out = { name, bars };
  if (lyrics.some(Boolean)) out.lyrics = lyrics;
  if (rows.some((row) => row[2] && row[2].trim())) out.melody = tune(`${label} (${name})`, beatsPerBar, src, shift);
  if (pattern) out.pattern = pattern;
  if (repeat > 1) out.repeat = repeat;
  return out;
}

export default [
  // ------------------------------------------------------------------------------------------------
  // Level 1 — first melodies on the top three strings
  // ------------------------------------------------------------------------------------------------
  {
    id: 'trad-mary-had-a-little-lamb',
    title: 'Mary Had a Little Lamb',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 1,
    level: 1,
    bpm: 70,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('trad-mary-had-a-little-lamb', 4, `
      B3 A3 G3 A3 | B3 B3 B3:2 | A3 A3 A3:2 | B3 D4 D4:2 |
      B3 A3 G3 A3 | B3 B3 B3 B3 | A3 A3 B3 A3 | G3:4`),
    about: `The gentlest possible first tune: four notes, two strings, and a melody you have known since childhood, so your ear will tell you instantly when a note is wrong. It lives on the open B string, the open G string, and frets 2 and 3.`,
    tips: [
      "Use finger 2 for fret 2 on the G string and finger 3 for fret 3 on the B string. One finger per fret is a habit worth starting today.",
      "Press just behind the metal fret, not in the middle of the gap. That is where the note rings clearly with the least effort.",
      "Start in Wait mode. The app holds still until it hears the right note, so there is no rush at all.",
    ],
  },
  {
    id: 'trad-twinkle-twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 1,
    level: 1,
    bpm: 76,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('trad-twinkle-twinkle', 4, `
      G3 G3 D4 D4 | E4 E4 D4:2 | C4 C4 B3 B3 | A3 A3 G3:2 |
      D4 D4 C4 C4 | B3 B3 A3:2 | D4 D4 C4 C4 | B3 B3 A3:2 |
      G3 G3 D4 D4 | E4 E4 D4:2 | C4 C4 B3 B3 | A3 A3 G3:2`),
    about: `An eighteenth-century French melody that the whole world knows. Every note is played twice, which gives your fretting hand time to find the next one. It uses six notes across the top three strings and walks neatly down the G major scale.`,
    tips: [
      "Every pair of notes is the same note twice: pluck, pluck, then move. Let your eyes go to the next note during the second pluck.",
      "The long notes at the end of each line last two beats. Count \"one, two\" in your head and let them ring.",
      "Keep your thumb resting lightly behind the neck, roughly opposite your middle finger. A relaxed thumb means relaxed fingers.",
    ],
  },
  {
    id: 'trad-ode-to-joy',
    title: 'Ode to Joy',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 2,
    level: 1,
    bpm: 72,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('trad-ode-to-joy', 4, `
      E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:.5 D4:2 |
      E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2 |
      D4 D4 E4 C4 | D4 E4:.5 F4:.5 E4 C4 | D4 E4:.5 F4:.5 E4 D4 | C4 D4 G3:2 |
      E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2`),
    about: `Beethoven's famous theme from his Ninth Symphony (1824). It moves almost entirely by step — one note to its neighbour — which makes it the perfect piece for learning where the notes sit on strings 1 and 2. You will also meet your first quick notes (eighth notes) in the third line.`,
    tips: [
      "Frets 1 and 3 on the high e string are fingers 1 and 3. On the B string, C is fret 1 (finger 1) and D is fret 3 (finger 3). Your hand never needs to move.",
      "The dotted rhythm at the end of each line is \"long — short, long\". Say \"joy — to the world\" in your head if counting feels awkward.",
      "Line three has pairs of quick notes. Slow the speed to 70% until they feel easy, then bring it back up.",
    ],
  },
  {
    id: 'trad-frere-jacques',
    title: 'Frère Jacques',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 2,
    level: 1,
    bpm: 84,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('trad-frere-jacques', 4, `
      G3 A3 B3 G3 | G3 A3 B3 G3 | B3 C4 D4:2 | B3 C4 D4:2 |
      D4:.5 E4:.5 D4:.5 C4:.5 B3 G3 | D4:.5 E4:.5 D4:.5 C4:.5 B3 G3 |
      G3 D3 G3:2 | G3 D3 G3:2`),
    about: `A French nursery round in which every phrase is played twice — so you only have to learn four short ideas. It introduces the open D string (string 4) for the "ding, dang, dong" at the end, and a run of quick eighth notes in the third phrase.`,
    tips: [
      "Because each bar repeats, treat the first time as practice and the second time as the performance.",
      "The quick run (D-E-D-C) crosses from the B string to the open high e and back. Keep your picking hand close to the strings so the jump is small.",
      "The final low note is the open 4th string. Look at your picking hand for that one jump, then look back.",
    ],
  },
  {
    id: 'trad-jingle-bells',
    title: 'Jingle Bells',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 2,
    level: 1,
    bpm: 92,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('trad-jingle-bells', 4, `
      E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 |
      F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 | D4:2 G4:2 |
      E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 |
      F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 | C4:4`),
    about: `The chorus of James Pierpont's 1857 sleigh song. Half of it is the open high e string, so you can concentrate entirely on rhythm: short-short-long, short-short-long. A lovely one to have ready every December.`,
    tips: [
      "The first two bars are just the open first string. Use them to settle into the beat before any fretting starts.",
      "\"E — G — C… D\" in bar 3 jumps from string 1 to string 2. Fret the C (string 2, fret 1) with finger 1 and keep it curved so the open e string is not muted.",
      "Use downstrokes of the pick for the long notes and try down-up for the two quick notes at the end of bar 6.",
    ],
  },

  // ------------------------------------------------------------------------------------------------
  // Level 2 — longer melodies, pickups, first chord songs
  // ------------------------------------------------------------------------------------------------
  {
    id: 'trad-oh-susanna',
    title: 'Oh! Susanna',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 2,
    level: 2,
    bpm: 88,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('trad-oh-susanna', 4, `
      r:3 G3:.5 A3:.5 |
      B3 D4 D4:1.5 E4:.5 | D4 B3 G3:1.5 A3:.5 | B3 B3 A3 G3 | A3:3 G3:.5 A3:.5 |
      B3 D4 D4:1.5 E4:.5 | D4 B3 G3:1.5 A3:.5 | B3 B3 A3 A3 | G3:4 |
      C4:2 C4:2 | E4 E4:2 E4 | D4 D4 B3 G3 | A3:3 G3:.5 A3:.5 |
      B3 D4 D4:1.5 E4:.5 | D4 B3 G3:1.5 A3:.5 | B3 B3 A3 A3 | G3:4`),
    about: `Stephen Foster's 1848 banjo tune, and one of the most cheerful melodies ever written. It starts with a "pickup" — two quick notes that lead into the first full bar — and it uses only five notes of the G major pentatonic scale, the same five notes behind countless folk and film melodies.`,
    tips: [
      "The tune starts on beat 4. Listen to the count-in, wait through three beats of the pickup bar, then come in with the two quick notes.",
      "The pattern \"long — short\" (a dotted note followed by a quick one) appears in almost every bar. Bounce it like a skip, do not march it.",
      "Bars 9 and 10 (the chorus) have long notes. Hold them for their full length — that is what makes the chorus sound broad.",
    ],
  },
  {
    id: 'trad-happy-birthday',
    title: 'Happy Birthday to You',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 2,
    level: 2,
    bpm: 84,
    beatsPerBar: 3,
    kind: 'notes',
    notes: tune('trad-happy-birthday', 3, `
      r:2 G3:.5 G3:.5 | A3 G3 C4 | B3:2 G3:.5 G3:.5 | A3 G3 D4 | C4:2 G3:.5 G3:.5 |
      G4 E4 C4 | B3 A3 F4:.5 F4:.5 | E4 C4 D4 | C4:3`),
    about: `The melody dates from 1893 and is now in the public domain, so you may play it at every birthday for the rest of your life. It is in 3/4 time — three beats in a bar, like a waltz — and each line begins with the two quick "hap-py" notes just before the bar line.`,
    tips: [
      "Count \"one, two, three\" steadily. The two quick \"hap-py\" notes share beat three. Once it is easy, lengthen the first and shorten the second for the familiar skipping lilt.",
      "The big leap in line three goes from the open G string up to fret 3 on the high e string. Place finger 3 early — it is the note everyone is waiting for.",
      "Real parties slow down at the end. Once you can play it in time, try Wait mode and stretch the last line as much as you like.",
    ],
  },
  {
    id: 'trad-drunken-sailor',
    title: 'Drunken Sailor',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 2,
    level: 2,
    bpm: 96,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('trad-drunken-sailor', 4, `
      E4 E4:.5 E4:.5 E4 E4:.5 E4:.5 | E4 A3 C4 E4 | D4 D4:.5 D4:.5 D4 D4:.5 D4:.5 | D4 G3 B3 D4 |
      E4 E4:.5 E4:.5 E4 E4:.5 E4:.5 | E4 F#4 G4 A4 | G4 E4 D4 B3 | A3:2 A3:2 |
      E4:2 E4:1.5 E4:.5 | E4 A3 C4 E4 | D4:2 D4:1.5 D4:.5 | D4 G3 B3 D4 |
      E4:2 E4:1.5 E4:.5 | E4 F#4 G4 A4 | G4 E4 D4 B3 | A3:2 A3:2`),
    about: `A sea shanty sailors sang to keep time while hauling ropes. It has a dark, driving sound because it is built on two chords a step apart — A minor and G — which is also the engine of a great deal of rock and Hindi film music. The first half is the verse, the second half the "way, hay" chorus.`,
    tips: [
      "The repeated-note rhythm is \"long, short-short, long, short-short\". Pick down for the long notes and down-up for the short pairs.",
      "Bar 2 outlines an A minor chord (A, C, E) and bar 4 outlines G major (G, B, D). You are playing chords one note at a time.",
      "The climb in bar 6 ends on fret 5 of the high e string. Reach with your little finger, or slide your whole hand up two frets for that one bar.",
    ],
  },
  {
    id: 'trad-amazing-grace',
    title: 'Amazing Grace',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 2,
    level: 2,
    bpm: 80,
    beatsPerBar: 3,
    kind: 'notes',
    notes: tune('trad-amazing-grace', 3, `
      r:2 G3 |
      C4:2 E4:.5 C4:.5 | E4:2 D4 | C4:2 A3 | G3:2 G3 |
      C4:2 E4:.5 C4:.5 | E4:2 D4 | G4:3 | ~:2 E4 |
      G4:1.5 E4:.5 G4:.5 E4:.5 | C4:2 G3 | A3:1.5 C4:.5 C4:.5 A3:.5 | G3:2 G3 |
      C4:2 E4:.5 C4:.5 | E4:2 D4 | C4:3`),
    about: `The hymn tune "New Britain", first printed in 1829. The whole melody uses just five notes — the major pentatonic scale — which is why it feels so open and singable. It is in 3/4 time with long, patient notes; let every one of them ring.`,
    tips: [
      "Most bars are \"long note, then a short step\". Count \"one-two\" on the long note and move on \"three\".",
      "The highest note (fret 3, string 1) is held for five beats. Keep pressing so that it sustains — do not let the finger relax early.",
      "Play it softly. Pick closer to the soundhole and with less force, and notice how the tone becomes rounder.",
    ],
  },

  // ------------------------------------------------------------------------------------------------
  // Level 3 — strumming songs, 3/4 time, dotted rhythms
  // ------------------------------------------------------------------------------------------------
  {
    id: 'trad-auld-lang-syne',
    title: 'Auld Lang Syne',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 3,
    level: 3,
    bpm: 80,
    beatsPerBar: 4,
    kind: 'notes',
    notes: tune('trad-auld-lang-syne', 4, `
      r:3 G3 |
      C4:1.5 C4:.5 C4 E4 | D4:1.5 C4:.5 D4 E4 | C4:1.5 C4:.5 E4 G4 | A4:3 A4 |
      G4:1.5 E4:.5 E4 C4 | D4:1.5 C4:.5 D4 E4:.5 D4:.5 | C4:1.5 A3:.5 A3 G3 | C4:3 A4 |
      G4:1.5 E4:.5 E4 C4 | D4:1.5 C4:.5 D4 A4 | G4:1.5 E4:.5 E4 G4 | A4:3 A4 |
      G4:1.5 E4:.5 E4 C4 | D4:1.5 C4:.5 D4 E4:.5 D4:.5 | C4:1.5 A3:.5 A3 G3 | C4:4`),
    about: `The Scottish farewell song sung around the world at New Year. It is purely pentatonic — five notes — and that is no coincidence: Rabindranath Tagore borrowed this very tune for a Bengali song about old friends, and its five-note scale is the same one Indian musicians call Raga Bhupali. A melody that feels at home everywhere.`,
    tips: [
      "Nearly every bar begins \"long — short\". Feel the first note lean into the second.",
      "The top note, A, is fret 5 on the high e string. Reach it with your little finger while finger 3 stays near fret 3 — a small stretch that gets easier every day.",
      "The second half (from bar 9) is the chorus and sits higher. Play it a little louder than the verse so the tune has a shape.",
    ],
  },
  {
    id: 'trad-silent-night',
    title: 'Silent Night',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 3,
    level: 3,
    bpm: 84,
    beatsPerBar: 3,
    kind: 'notes',
    notes: tune('trad-silent-night', 3, `
      A3:1.5 B3:.5 A3 | F#3:3 | A3:1.5 B3:.5 A3 | F#3:3 |
      E4:2 E4 | C#4:3 | D4:2 D4 | A3:3 |
      B3:2 B3 | D4:1.5 C#4:.5 B3 | A3:1.5 B3:.5 A3 | F#3:3 |
      B3:2 B3 | D4:1.5 C#4:.5 B3 | A3:1.5 B3:.5 A3 | F#3:3 |
      E4:2 E4 | G4:1.5 E4:.5 C#4 | D4:3 | F#4:3 |
      D4 A3 F#3 | A3:1.5 G3:.5 E3 | D3:3 | ~:3`),
    about: `Franz Gruber wrote this carol in 1818 — for guitar, because the church organ in his Austrian village was broken. This version is in D major and reaches down onto the 4th string, giving you a full tour of four strings in open position at a calm, rocking tempo.`,
    tips: [
      "The rocking figure \"long — short — medium\" opens most lines. Think of a cradle swinging: lean, flick, settle.",
      "F sharp on the 4th string is at fret 4. Use your little finger, or let your hand shift up slightly — both are fine at this speed.",
      "C sharp (string 2, fret 2) is new if you have mostly played in C and G. Use finger 2 and keep D (fret 3) for finger 3.",
    ],
  },
  {
    id: 'trad-greensleeves',
    title: 'Greensleeves',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 3,
    level: 3,
    bpm: 96,
    beatsPerBar: 3,
    kind: 'notes',
    notes: tune('trad-greensleeves', 3, `
      r:2 A3 |
      C4:2 D4 | E4:1.5 F#4:.5 E4 | D4:2 B3 | G3:1.5 A3:.5 B3 |
      C4:2 A3 | A3:1.5 G#3:.5 A3 | B3:2 G#3 | E3:2 A3 |
      C4:2 D4 | E4:1.5 F#4:.5 E4 | D4:2 B3 | G3:1.5 A3:.5 B3 |
      C4:1.5 B3:.5 A3 | G#3:1.5 F#3:.5 G#3 | A3:3 | A3:3 |
      G4:3 | G4:1.5 F#4:.5 E4 | D4:2 B3 | G3:1.5 A3:.5 B3 |
      C4:2 A3 | A3:1.5 G#3:.5 A3 | B3:2 G#3 | E3:3 |
      G4:3 | G4:1.5 F#4:.5 E4 | D4:2 B3 | G3:1.5 A3:.5 B3 |
      C4:1.5 B3:.5 A3 | G#3:1.5 F#3:.5 G#3 | A3:3 | A3:3`),
    about: `An English ballad from the 1500s and one of the most beautiful minor-key melodies there is. It drifts between a sad sound (A minor) and a brighter one (G and C major), then pulls home through G sharp — the "leading note" that makes a minor key ache. A real piece of music you can play for people.`,
    tips: [
      "The tune swings in three. The characteristic rhythm is \"long — short — medium\" — the short note is a quick flick into the next beat.",
      "G sharp is fret 1 on the G string, and the low F sharp is fret 4 on the D string. They are the only awkward notes; isolate bars 6 and 14 and loop them slowly.",
      "The second half begins on a held high G. Let it sing for all three beats before you come down.",
    ],
  },

  // ------------------------------------------------------------------------------------------------
  // Level 4 — capo and song craft
  // ------------------------------------------------------------------------------------------------
  {
    id: 'trad-canon-progression',
    title: 'Canon Progression (after Pachelbel)',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'chords',
    difficulty: 3,
    level: 4,
    bpm: 80,
    beatsPerBar: 4,
    capo: 2,
    kind: 'chords',
    bars: ['C', 'G', 'Am', 'Em', 'F', 'C', 'F', 'G'],
    pattern: 'D-DU-UDU',
    repeat: 3,
    about: `Johann Pachelbel's Canon in D (around 1700) is built on eight chords that repeat from the first bar to the last — and songwriters have been borrowing the sequence ever since for wedding songs, pop ballads and film themes. The original key of D needs barre chords, so here is the capo trick in action: capo at fret 2, play easy C-family shapes, and the music sounds in D.`,
    tips: [
      "Put the capo just behind the 2nd fret, close to the metal, and check your tuning afterwards — a capo can pull strings slightly sharp.",
      "The chords fall in pairs that share fingers: C to G, Am to Em, F to C, F to G. Practise each pair as a two-chord loop first.",
      "This song uses the small F (top four strings only). Squeeze finger 1 flat across strings 1 and 2 and strum from the 4th string.",
    ],
  },

  // ------------------------------------------------------------------------------------------------
  // Level 6 — fingerstyle
  // ------------------------------------------------------------------------------------------------
  {
    id: 'trad-house-of-the-rising-sun',
    title: 'House of the Rising Sun',
    artist: 'Traditional',
    style: 'fingerstyle',
    arrangement: 'fingerstyle',
    difficulty: 3,
    level: 6,
    bpm: 132,
    beatsPerBar: 6,
    kind: 'events',
    events: arpeggio('trad-house-of-the-rising-sun', 6,
      ['Am', 'C', 'D', 'F', 'Am', 'C', 'E', 'E', 'Am', 'C', 'D', 'F', 'Am', 'E', 'Am', 'E'],
      [[0, 'b'], [1, 3], [2, 2], [3, 1], [4, 2], [5, 3]]),
    about: `A traditional American folk ballad of unknown origin, sung in many versions long before it was ever recorded. Each chord is played as an arpeggio — one string at a time, rolling up from the bass note and back down — in a slow six-count. Hold each chord shape down and let all the notes ring into one another.`,
    tips: [
      "Count six even notes per bar: thumb (p) on the bass string, then index, middle, ring, middle, index (i-m-a-m-i) on strings 3, 2, 1, 2, 3.",
      "The bass string changes with the chord: string 5 for Am and C, string 4 for D and F, string 6 for E. Aim your thumb before each bar starts.",
      "Fret the whole chord before the bar begins, not note by note. The tempo number counts the six small beats, so the piece is slower than it looks.",
      "You can also play it with a pick: the same strings in the same order.",
    ],
  },

  // ------------------------------------------------------------------------------------------------
  // Level 7 — classical themes for the picking hand
  // ------------------------------------------------------------------------------------------------
  {
    id: 'trad-minuet-in-g',
    title: 'Minuet in G',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 4,
    level: 7,
    bpm: 92,
    beatsPerBar: 3,
    kind: 'notes',
    notes: tune('trad-minuet-in-g', 3, `
      D4 G3:.5 A3:.5 B3:.5 C4:.5 | D4 G3 G3 | E4 C4:.5 D4:.5 E4:.5 F#4:.5 | G4 G3 G3 |
      C4 D4:.5 C4:.5 B3:.5 A3:.5 | B3 C4:.5 B3:.5 A3:.5 G3:.5 | F#3 G3:.5 A3:.5 B3:.5 G3:.5 | A3:3 |
      D4 G3:.5 A3:.5 B3:.5 C4:.5 | D4 G3 G3 | E4 C4:.5 D4:.5 E4:.5 F#4:.5 | G4 G3 G3 |
      C4 D4:.5 C4:.5 B3:.5 A3:.5 | B3 C4:.5 B3:.5 A3:.5 G3:.5 | A3 B3:.5 A3:.5 G3:.5 F#3:.5 | G3:3`),
    about: `The famous minuet from the notebook Johann Sebastian Bach kept for his wife Anna Magdalena (the piece is now credited to Christian Petzold, around 1725). It is really the G major scale turned into a dance: runs of four quick notes that climb or fall by step, answered by calm quarter notes. Superb training for alternate picking.`,
    tips: [
      "Pick strictly down-up-down-up on the runs of quick notes, starting each run with a downstroke.",
      "Every run is a piece of the G major scale. If you have practised the scale in open position, your fingers already know the way.",
      "Bars 2, 4, 10 and 12 drop to the open G string twice. Use those easy beats to relax your hand and look ahead.",
      "A minuet is a graceful dance in three. Lean gently on beat one of each bar.",
    ],
  },
  {
    id: 'trad-fur-elise',
    title: 'Für Elise (opening theme)',
    artist: 'Traditional',
    style: 'traditional',
    arrangement: 'melody',
    difficulty: 4,
    level: 7,
    bpm: 108,
    beatsPerBar: 3,
    kind: 'notes',
    repeat: 2,
    notes: tune('trad-fur-elise', 3, `
      r:2 E4:.5 D#4:.5 |
      E4:.5 D#4:.5 E4:.5 B3:.5 D4:.5 C4:.5 | A3 r:.5 C3:.5 E3:.5 A3:.5 | B3 r:.5 E3:.5 G#3:.5 B3:.5 |
      C4 r:.5 E3:.5 E4:.5 D#4:.5 |
      E4:.5 D#4:.5 E4:.5 B3:.5 D4:.5 C4:.5 | A3 r:.5 C3:.5 E3:.5 A3:.5 | B3 r:.5 E3:.5 C4:.5 B3:.5 |
      A3:2 r:1`),
    about: `The opening of Beethoven's best-known piano piece (1810), arranged as a single line one octave below the original so that it sits in open position. The trembling E–D sharp figure is played by alternating the open first string with fret 4 on the second string, and the answering phrases climb through A minor and E major chords one note at a time.`,
    tips: [
      "The opening alternates the open high e string with fret 4 on the B string (little finger). Keep the little finger hovering close — it comes back three times.",
      "After each long note there is a short silence, then three rising notes starting low on strings 5 and 4. Those are the chords A minor (A, C, E) and E major (E, G sharp, B) spelled out.",
      "The beat here is the short note value: three counts per bar. Begin in Wait mode, then try 60% speed before full tempo.",
      "Play the rising answers a little more quietly than the main tune. Contrast is what makes it sound like Beethoven.",
    ],
  },
];
