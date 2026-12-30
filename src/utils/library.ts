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

/** Laufey's songs with a title that's hers alone. A file without tags has nothing else to tell by. */
const LAUFEY = new Set([
  'street by street',
  'like the movies',
  'above the chinese restaurant',
  'dear soulmate',
  'what love will do to you',
  'just like chet',
  'everything i know about love',
  'falling behind',
  'dance with you tonight',
  'questions for the universe',
  'california and me',
  'from the start',
  'letter to my 13 year old self',
  'bewitched',
  'lover girl',
  'castle in hollywood',
  'cuckoo ballet',
  'mr eclectic',
  'a cautionary tale',
  'i wait i wait i wait',
  'i ll forget about you',
]);

/** Whether Laufey sings it, alone or with others. */
export function isLaufey({ title, artist }: { title: string; artist: string }): boolean {
  // Without "(Official Audio)" and the like.
  const plain = fold(title).replace(/[([].*/, '').replace(/[^a-z0-9]+/g, ' ').trim();
  return /\blaufey\b/.test(fold(`${artist} ${title}`)) || (artist === UNKNOWN_ARTIST && LAUFEY.has(plain));
}

/** The heading a title sits under: its first letter without accents, or # for the rest. */
export function letterOf(title: string): string {
  const first = fold(title.trim()).charAt(0).toUpperCase();
  return first >= 'A' && first <= 'Z' ? first : /\p{L}/u.test(first) ? first : '#';
}

/** The library from A to Z. The engine sends it sorted, and what starts with no letter goes first. */
export function fromAToZ(tracks: Track[]): Track[] {
  const groups = groupBy(tracks, (track) => letterOf(track.title));
  const letters = [...groups.keys()].sort((a, b) => (a === '#' ? -1 : b === '#' ? 1 : a < b ? -1 : 1));
  return letters.flatMap((letter) => groups.get(letter)!);
}

/** The library in the order you dragged it into. Songs that came later go first, where you see them. */
export function inOrder(tracks: Track[], ids: string[]): Track[] {
  const places = new Map(ids.map((id, i) => [id, i]));
  const place = ({ id }: Track) => places.get(id) ?? -1;
  return [...tracks].sort((a, b) => place(a) - place(b));
}

/** Takes the item at `from` out and puts it in at `to`. */
export function move<T>(items: T[], from: number, to: number): T[] {
  const moved = [...items];
  moved.splice(to, 0, ...moved.splice(from, 1));
  return moved;
}

export type Tile = {
  track: Track;
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  tall: boolean;
  /** Where its row begins. */
  top: number;
};

/** Songs per column. The wall goes round these, and takes a later one where titles need more room. */
const SHAPES = [[1, 2], [1, 1], [2, 1], [1]];
/** For a phone on its side, or a tablet. */
const WIDE_SHAPES = [[1, 2, 1, 2], [1, 1, 1], [2, 1, 2, 1], [1, 1]];
const WIDE = 560;
/** The narrowest column, as a share of a wall with two. */
const NARROW = 0.38;

/**
 * Songs as a mosaic, in the order they play. `need` is the width a song's title asks for, and `unit` the
 * height of a tile. A song alone in its column, next to a column with two, gets a tall one.
 */
export function wall(tracks: Track[], room: number, gap: number, unit: number, need: (track: Track) => number) {
  const wide = room > WIDE;
  const shapes = wide ? WIDE_SHAPES : SHAPES;
  const least = (room * NARROW) / (wide ? 2 : 1);
  const tiles: Tile[] = [];
  let y = 0;
  for (let turn = 0; tiles.length < tracks.length; turn++) {
    for (const shape of [shapes[turn % shapes.length], [1, 1], [1]]) {
      let end = tiles.length;
      const columns = shape.map((count) => {
        const from = end;
        end += count;
        const songs = tracks.slice(from, end);
        return { from, songs, need: Math.max(least, ...songs.map(need)) };
      });
      const space = room - gap * (columns.length - 1);
      const asked = columns.reduce((sum, column) => sum + column.need, 0);
      // One song alone gets the whole row, however long its title is.
      if (end > tracks.length || (columns.length > 1 && asked > space)) continue;
      const rowHeight = shape.includes(2) ? 2 * unit + gap : unit;
      let x = 0;
      for (const { from, songs, need } of columns) {
        const width = (need * space) / asked;
        const height = songs.length === 1 ? rowHeight : unit;
        songs.forEach((track, i) =>
          tiles.push({ track, index: from + i, x, y: y + i * (unit + gap), width, height, tall: height > unit, top: y }),
        );
        x += width + gap;
      }
      y += rowHeight + gap;
      break;
    }
  }
  return { tiles, height: y };
}

/** Where the row with each letter's first song begins, on a wall from A to Z. */
export function letterStarts(tiles: Tile[]): { letter: string; top: number }[] {
  // A drag can put a song between two with the same letter.
  const starts = new Map<string, number>();
  for (const { track, top } of tiles) {
    const letter = letterOf(track.title);
    if (!starts.has(letter)) starts.set(letter, top);
  }
  return [...starts].map(([letter, top]) => ({ letter, top }));
}

/** The tile at a point, or the one closest to it. */
export function tileAt(tiles: Tile[], x: number, y: number): Tile {
  const away = (tile: Tile) =>
    Math.hypot(Math.max(tile.x - x, 0, x - tile.x - tile.width), Math.max(tile.y - y, 0, y - tile.y - tile.height));
  return tiles.reduce((best, tile) => (away(tile) < away(best) ? tile : best));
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
