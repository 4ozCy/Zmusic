import type { Track } from 'zmusic-engine';

/** What the engine calls an artist the file doesn't name. */
const UNKNOWN_ARTIST = 'Unknown artist';
export const UNKNOWN_ALBUM = 'Unknown album';
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * 25 songs picked by the date, so the mix stays the same all day and changes at midnight.
 * Songs are ranked by a hash of day and id: adding or deleting one leaves the others in place.
 */
export function dailyMix(tracks: Track[], date: Date): { name: string; tracks: Track[] } {
  const day = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  const ranked = tracks.map((track) => ({ track, rank: hash(day + track.id) }));
  ranked.sort((a, b) => a.rank - b.rank);
  return { name: `${WEEKDAYS[date.getDay()]} mix`, tracks: ranked.slice(0, 25).map((r) => r.track) };
}

/** FNV-1a with a final mix, so ids that differ in the last digit don't land next to each other. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}

export function recentlyAdded(tracks: Track[], count: number): Track[] {
  return [...tracks].sort((a, b) => b.dateAdded - a.dateAdded).slice(0, count);
}

/** Whose colors a song wears: its artist's, or its own when the file doesn't name one. */
export function signature({ title, artist }: { title: string; artist: string }): string {
  return artist === UNKNOWN_ARTIST ? title : artist;
}

/** The letter on a sleeve. "The Fennel Street Band" gets an F. */
export function initial(name: string): string {
  return ([...name.trim().replace(/^the\s+/i, '')][0] ?? '').toUpperCase();
}

/** The heading a title sits under: its first letter without accents, or # for the rest. */
export function letterOf(title: string): string {
  const first = fold(title.trim()).charAt(0).toUpperCase();
  return first >= 'A' && first <= 'Z' ? first : /\p{L}/u.test(first) ? first : '#';
}

export type WallBrick =
  | { kind: 'letter'; letter: string; width: number }
  | { kind: 'song'; track: Track; index: number; width: number };
export type WallRow = { key: string; bricks: WallBrick[] };

type WallSizes = { room: number; gap: number; letter: number; song: (track: Track) => number };

/**
 * The library as rows of bricks from A to Z. A song gets the width it asks for, and the songs of a row
 * share what's left. A letter stands before its first song. `ordered` is the order on screen, which is
 * also the order it plays in, and `starts` has the row each letter is in.
 */
export function wall(tracks: Track[], sizes: WallSizes) {
  const { room, gap } = sizes;
  const groups = groupBy(tracks, (track) => letterOf(track.title));
  const letters = [...groups.keys()].sort((a, b) => (a === '#' ? -1 : b === '#' ? 1 : a < b ? -1 : 1));

  const rows: WallRow[] = [];
  const ordered: Track[] = [];
  const starts: { letter: string; row: number }[] = [];
  /** What's left of the last row. */
  let left = 0;
  const fill = () => {
    const songs = rows.at(-1)?.bricks.filter((brick) => brick.kind === 'song') ?? [];
    const total = songs.reduce((sum, { width }) => sum + width, 0);
    for (const brick of songs) brick.width += (left * brick.width) / total;
  };
  for (const letter of letters) {
    groups.get(letter)!.forEach((track, i) => {
      const bricks: WallBrick[] = i === 0 ? [{ kind: 'letter', letter, width: sizes.letter }] : [];
      const before = i === 0 ? sizes.letter + gap : 0;
      const width = Math.min(sizes.song(track), room - before);
      bricks.push({ kind: 'song', track, index: ordered.length, width });
      if (rows.length === 0 || gap + before + width > left) {
        fill();
        rows.push({ key: track.id, bricks });
        left = room - before - width;
      } else {
        rows[rows.length - 1].bricks.push(...bricks);
        left -= gap + before + width;
      }
      if (i === 0) starts.push({ letter, row: rows.length - 1 });
      ordered.push(track);
    });
  }
  fill();
  return { rows, ordered, starts };
}

/** A key per queue row. A song can be queued twice, so its second row gets its own. */
export function rowKeys(ids: string[]): string[] {
  const seen = new Map<string, number>();
  return ids.map((id) => {
    const count = seen.get(id) ?? 0;
    seen.set(id, count + 1);
    return `${id}-${count}`;
  });
}

/** Lower case, accents removed: "Beyoncé" is found by "beyonce". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export type SearchIndex = { track: Track; text: string }[];

export function indexTracks(tracks: Track[]): SearchIndex {
  return tracks.map((track) => ({ track, text: fold(`${track.title}\n${track.artist}\n${track.album}`) }));
}

/** Songs where each word typed appears in the title, artist or album. */
export function searchTracks(index: SearchIndex, query: string): Track[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return index.filter(({ text }) => words.every((word) => text.includes(word))).map(({ track }) => track);
}

export type Artist = { name: string; tracks: Track[] };

/** The artists the files name, the one with the most songs first. */
export function artistsOf(tracks: Track[]): Artist[] {
  const groups = groupBy(tracks, (track) => track.artist);
  groups.delete(UNKNOWN_ARTIST);
  return [...groups].map(([name, tracks]) => ({ name, tracks })).sort((a, b) => b.tracks.length - a.tracks.length);
}

export type Album = { id: string; title: string; /** null when its songs have different ones. */ artist: string | null; tracks: Track[] };

const LAST = 1e9;

/** The albums from A to Z. Songs without a number come last on theirs. */
export function albumsOf(tracks: Track[]): Album[] {
  const groups = groupBy(tracks, (track) => track.albumId);
  return byName(
    [...groups]
      .map(([id, songs]) => ({
        id,
        title: songs[0].album,
        artist: songs.every((song) => song.artist === songs[0].artist) ? songs[0].artist : null,
        tracks: [...songs].sort((a, b) => (a.trackNumber || LAST) - (b.trackNumber || LAST)),
      }))
      .filter((album) => album.title !== UNKNOWN_ALBUM),
    (album) => album.title,
  );
}

/** From A to Z, whatever the case and accents. */
export function byName<T>(items: T[], name: (item: T) => string): T[] {
  return items
    .map((item) => ({ item, key: fold(name(item)) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map(({ item }) => item);
}

function groupBy(tracks: Track[], key: (track: Track) => string): Map<string, Track[]> {
  const groups = new Map<string, Track[]>();
  for (const track of tracks) {
    const group = groups.get(key(track));
    if (group) group.push(track);
    else groups.set(key(track), [track]);
  }
  return groups;
}
