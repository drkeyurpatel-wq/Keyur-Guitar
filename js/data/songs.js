// data/songs.js — aggregates the built-in song library and resolves custom songs from the store.
import traditional from './songs/traditional.js';
import indianTraditional from './songs/indian-traditional.js';
import bollywoodStyle from './songs/bollywood-style.js';
import popRockStyle from './songs/pop-rock-style.js';
import songbook, { WORDS } from './songs/singalong.js';
import store from '../core/store.js';

/** Every built-in song (compact chart + metadata), in library order. */
/** An original song with the words and tune written for it (sections replace its plain bar list). */
function withWords(song) {
  const extra = WORDS[song.id];
  if (!extra) return song;
  const { bars: _bars, repeat: _repeat, ...rest } = song;
  return { ...rest, ...extra };
}

// The songbook versions (with words and tune) take the place of the older chords-only charts of the same songs.
const inSongbook = new Set(songbook.map((s) => s.id));

export const SONGS = [...traditional.filter((s) => !inSongbook.has(s.id)), ...songbook, ...indianTraditional, ...bollywoodStyle, ...popRockStyle].map(withWords);

/** The learner's own charts from My Songs. */
export function customSongs() {
  return store.get().customSongs;
}

/** A built-in song or a custom song by id; undefined when there is no such song. */
export function getSong(id) {
  return SONGS.find((s) => s.id === id) ?? customSongs().find((s) => s.id === id);
}
