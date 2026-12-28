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

export type WallTile = { track: Track; index: number };
/** Side by side. A column with one tile next to a column with two makes that one tall. */
export type WallRow = { key: string; tall: boolean; columns: { width: number; tiles: WallTile[] }[] };

/** Songs per column. The wall goes round these, and takes a later one where titles need more room. */
const SHAPES = [[1, 2], [1, 1], [2, 1], [1]];
/** For a phone on its side, or a tablet. */
const WIDE_SHAPES = [[1, 2, 1, 2], [1, 1, 1], [2, 1, 2, 1], [1, 1]];
const WIDE = 560;
/** The narrowest column, as a share of a wall with two. */
const NARROW = 0.38;

/**
 * The library from A to Z as a mosaic. `need` is the width a song's title asks for. `ordered` is the
 * order on screen, which is also the order it plays in, and `starts` has the row each letter begins in.
 */
export function wall(tracks: Track[], room: number, gap: number, need: (track: Track) => number) {
  const groups = groupBy(tracks, (track) => letterOf(track.title));
  const letters = [...groups.keys()].sort((a, b) => (a === '#' ? -1 : b === '#' ? 1 : a < b ? -1 : 1));
  const ordered = letters.flatMap((letter) => groups.get(letter)!);
  const wide = room > WIDE;
  const shapes = wide ? WIDE_SHAPES : SHAPES;
  const least = (room * NARROW) / (wide ? 2 : 1);
  const needs = ordered.map((track) => Math.max(need(track), least));

  const rows: WallRow[] = [];
  const starts: { letter: string; row: number }[] = [];
  for (let next = 0, turn = 0; next < ordered.length; turn++) {
    for (const shape of [shapes[turn % shapes.length], [1, 1], [1]]) {
      let end = next;
      const columns = shape.map((count) => {
        const from = end;
        end += count;
        const tiles = ordered.slice(from, end).map((track, i) => ({ track, index: from + i }));
        return { width: Math.max(...needs.slice(from, end)), tiles };
      });
      const space = room - gap * (columns.length - 1);
      const asked = columns.reduce((sum, { width }) => sum + width, 0);
      // One song alone gets the whole row, however long its title is.
      if (end > ordered.length || (columns.length > 1 && asked > space)) continue;
      for (const column of columns) column.width *= space / asked;
      for (const { track } of columns.flatMap(({ tiles }) => tiles)) {
        const letter = letterOf(track.title);
        if (starts.at(-1)?.letter !== letter) starts.push({ letter, row: rows.length });
      }
      rows.push({ key: ordered[next].id, tall: end - next > columns.length, columns });
      next = end;
      break;
    }
  }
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
