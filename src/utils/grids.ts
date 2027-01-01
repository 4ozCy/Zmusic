import type { Track } from 'zmusic-engine';

import { hash, wall, type Tile } from './library.ts';

export type Room = {
  /** How wide the wall is, and the space between two tiles. */
  room: number;
  gap: number;
  /** The height of a small poster. */
  unit: number;
  /** The height of a title and an artist, a line each. */
  caption: number;
  /** The width a song's title asks for. */
  need: (track: Track) => number;
};

/**
 * Where a tile starts on its way to the wall: `x` and `y` in its own widths and heights, the rest in degrees
 * or as a scale. `x`, `turn` and `flip` go to the side of the wall it's on.
 */
export type Deal = { x?: number; y?: number; turn?: number; tip?: number; flip?: number; scale?: number; tallness?: number };

type Lay = (tracks: Track[], room: Room) => { tiles: Tile[]; height: number };

/** Rows of cells of one size. `least` is the narrowest cell that may add a column past `columns`. */
const cells =
  (columns: number, least: number, tallness: (width: number, room: Room) => number): Lay =>
  (tracks, room) => {
    const count = Math.max(columns, Math.floor(room.room / least));
    const width = (room.room - room.gap * (count - 1)) / count;
    const height = tallness(width, room);
    const tiles = tracks.map((track, index) => {
      const y = Math.floor(index / count) * (height + room.gap);
      return { track, index, x: (index % count) * (width + room.gap), y, width, height, tall: false, top: y };
    });
    return { tiles, height: Math.ceil(tracks.length / count) * (height + room.gap) };
  };

/** A phone's width. A wider wall repeats a pattern side by side. */
const BAND = 400;

/** Squares that repeat: `[x, y, size]` in shares of a phone's width, as is `period`, the height of one round. */
const pattern =
  (squares: [number, number, number][], period: number): Lay =>
  (tracks, { room, gap }) => {
    const bands = Math.max(1, Math.round(room / BAND));
    // The gap belongs to each square, so shares add up to the whole width.
    const band = (room + gap) / bands;
    const tiles = tracks.map((track, index) => {
      const round = Math.floor(index / squares.length);
      const [left, down, share] = squares[index % squares.length];
      const y = (Math.floor(round / bands) * period + down) * band;
      const size = share * band - gap;
      return { track, index, x: ((round % bands) + left) * band, y, width: size, height: size, tall: false, top: y };
    });
    return { tiles, height: Math.max(0, ...tiles.map((tile) => tile.y + tile.height + gap)) };
  };

/** Records in rows that sit in the gaps of the row above. */
const honeycomb: Lay = (tracks, { room, gap, caption }) => {
  const count = Math.max(3, Math.floor(room / 130));
  const width = (room - gap * (count - 1)) / count;
  const height = width + caption;
  const tiles: Tile[] = [];
  let y = 0;
  for (let row = 0; tiles.length < tracks.length; row++) {
    const short = row % 2;
    tracks.slice(tiles.length, tiles.length + count - short).forEach((track, place) =>
      tiles.push({ track, index: tiles.length, x: (place + short / 2) * (width + gap), y, width, height, tall: false, top: y }),
    );
    y += height + gap;
  }
  return { tiles, height: y };
};

const MINUTE = 60_000;

/** Two columns or more, and the next song goes to the shortest one. A long song gets a tall poster. */
const skyline: Lay = (tracks, { room, gap, unit }) => {
  const count = Math.max(2, Math.floor(room / 190));
  const width = (room - gap * (count - 1)) / count;
  const ends = Array<number>(count).fill(0);
  const tiles = tracks.map((track, index) => {
    const column = ends.indexOf(Math.min(...ends));
    const y = ends[column];
    const height = unit * Math.min(2.8, Math.max(1.6, 0.8 + (0.4 * track.durationMs) / MINUTE));
    ends[column] += height + gap;
    return { track, index, x: column * (width + gap), y, width, height, tall: true, top: y };
  });
  return { tiles, height: Math.max(...ends) };
};

const SPINE = 48;
const BOARD = 236;

/** Records on a shelf with their spines out. Thick ones and thin ones, and each full board is as wide as the wall. */
const shelf: Lay = (tracks, { room, gap }) => {
  const thick = (track: Track) => SPINE + (hash(track.id) % 14);
  const tiles: Tile[] = [];
  let y = 0;
  while (tiles.length < tracks.length) {
    const from = tiles.length;
    let end = from;
    let used = 0;
    while (end < tracks.length && used + thick(tracks[end]) <= room) used += thick(tracks[end++]);
    // The last board has room left.
    const stretch = end < tracks.length ? room / used : 1;
    let x = 0;
    for (const track of tracks.slice(from, end)) {
      const width = thick(track) * stretch;
      tiles.push({ track, index: tiles.length, x, y, width, height: BOARD, tall: true, top: y });
      x += width;
    }
    y += BOARD + gap;
  }
  return { tiles, height: y };
};

const THIRD = 1 / 3;
const spotlight = pattern(
  [
    [0, 0, 2], [2, 0, 1], [2, 1, 1],
    [0, 2, 1], [1, 2, 1], [2, 2, 1],
    [0, 3, 1], [1, 3, 2], [0, 4, 1],
    [0, 5, 1], [1, 5, 1], [2, 5, 1],
  ].map(([x, y, size]) => [x * THIRD, y * THIRD, size * THIRD]),
  2,
);

// Each circle fills its square. The test checks that no two of them touch.
const bubbles = pattern(
  [
    [0, 0, 0.58], [0.6, 0.06, 0.4], [0.62, 0.5, 0.36],
    [0.16, 0.6, 0.42], [0.42, 0.92, 0.56], [0, 1.06, 0.36],
  ],
  1.44,
);

/** The share of the way in that the last tile waits for. */
const WAIT = 0.45;

/** What a tile has left to go, from 1 to 0. `dealt` and `wait` run from 0 to 1. */
export function toGo(dealt: number, wait: number): number {
  'worklet';
  const at = Math.min(1, Math.max(0, (dealt - wait * WAIT) / (1 - WAIT))) - 1;
  // Goes a little past the end and comes back.
  return 1 - (1 + 2.2 * at ** 3 + 1.2 * at ** 2);
}

/** How the library shows its songs: where the tiles go, what each one is, and how they come in. */
export const grids = {
  mosaic: { title: 'Mosaic', detail: 'Posters, large and small', tile: 'poster', lay: (tracks, { room, gap, unit, need }) => wall(tracks, room, gap, unit, need), deal: { x: 0.5, y: 0.7, turn: 12, scale: 0.8 } },
  spotlight: { title: 'Spotlight', detail: 'Big covers among small ones', tile: 'photo', lay: spotlight, deal: { scale: 0.3, turn: -20 } },
  polaroids: { title: 'Polaroids', detail: 'Photos dropped on a table', tile: 'polaroid', lay: cells(2, 200, (width, { caption, gap }) => width + caption + gap), deal: { x: 0.7, y: -0.9, turn: 70, scale: 1.5 } },
  records: { title: 'Records', detail: 'Vinyl in a honeycomb', tile: 'record', lay: honeycomb, deal: { x: 1.8, turn: 300 } },
  shelf: { title: 'Shelf', detail: 'Spines out, as in a shop', tile: 'spine', lay: shelf, deal: { y: -0.3, flip: 90 } },
  cassettes: { title: 'Cassettes', detail: 'Labeled tapes with reels', tile: 'cassette', lay: cells(2, 200, (_, { caption }) => caption + 76), deal: { y: 0.2, tip: -95 } },
  bubbles: { title: 'Bubbles', detail: 'They float past each other', tile: 'bubble', lay: bubbles, deal: { y: 1.6, scale: 0.2 } },
  skyline: { title: 'Skyline', detail: 'The longer the song, the taller', tile: 'poster', lay: skyline, deal: { tallness: 0 } },
  tickets: { title: 'Tickets', detail: 'One stub for each song', tile: 'ticket', lay: cells(1, 380, (_, { unit }) => unit), deal: { x: 1 } },
  covers: { title: 'Covers', detail: 'Three in a row', tile: 'cover', lay: cells(3, 130, (width, { caption, gap }) => width + gap / 2 + caption), deal: { flip: 100, scale: 0.8 } },
} as const satisfies Record<string, { title: string; detail: string; tile: string; lay: Lay; deal: Deal }>;

export type GridName = keyof typeof grids;
export type TileKind = (typeof grids)[GridName]['tile'];
