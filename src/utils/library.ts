import type { Track } from 'zmusic-engine';

/** What the engine calls an artist the file doesn't name. */
const UNKNOWN_ARTIST = 'Unknown artist';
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

export type LibraryRow =
  | { kind: 'letter'; key: string; letter: string }
  | { kind: 'song'; key: string; track: Track; index: number };

/**
 * The library as list rows with a heading per letter. `ordered` is the order on screen, which is
 * also the order it plays in, and `starts` has the row each letter begins at.
 */
export function groupByLetter(tracks: Track[]) {
  const groups = new Map<string, Track[]>();
  for (const track of tracks) {
    const letter = letterOf(track.title);
    const group = groups.get(letter);
    if (group) group.push(track);
    else groups.set(letter, [track]);
  }
  const letters = [...groups.keys()].sort((a, b) => (a === '#' ? -1 : b === '#' ? 1 : a < b ? -1 : 1));

  const rows: LibraryRow[] = [];
  const ordered: Track[] = [];
  const starts: { letter: string; row: number }[] = [];
  for (const letter of letters) {
    starts.push({ letter, row: rows.length });
    rows.push({ kind: 'letter', key: `letter-${letter}`, letter });
    for (const track of groups.get(letter)!) {
      rows.push({ kind: 'song', key: track.id, track, index: ordered.length });
      ordered.push(track);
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

export function topArtists(tracks: Track[], count: number): string[] {
  const counts = new Map<string, number>();
  for (const { artist } of tracks) {
    if (artist !== UNKNOWN_ARTIST) counts.set(artist, (counts.get(artist) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, count).map(([artist]) => artist);
}
