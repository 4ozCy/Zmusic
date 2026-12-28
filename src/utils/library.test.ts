import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Track } from 'zmusic-engine';

import {
  albumsOf,
  artistsOf,
  byName,
  dailyMix,
  indexTracks,
  initial,
  letterOf,
  recentlyAdded,
  rowKeys,
  searchTracks,
  signature,
  wall,
} from './library.ts';

function track(id: number, title: string, artist = 'Artist', album = 'Album'): Track {
  return { id: String(id), title, artist, album, albumId: album, trackNumber: 0, durationMs: 1000, dateAdded: id, fileName: `${title}.mp3` };
}

test('the daily mix holds for a day, changes the next, and survives a deleted song', () => {
  const library = Array.from({ length: 200 }, (_, i) => track(i, `Song ${i}`));
  const friday = dailyMix(library, new Date(2026, 0, 2, 9));
  assert.equal(friday.name, 'Friday mix');
  assert.equal(friday.tracks.length, 25);
  assert.deepEqual(dailyMix(library, new Date(2026, 0, 2, 23)), friday);
  assert.notDeepEqual(dailyMix(library, new Date(2026, 0, 3)).tracks, friday.tracks);

  const without = dailyMix(library.filter((t) => t !== friday.tracks[3]), new Date(2026, 0, 2)).tracks;
  assert.deepEqual(without.slice(0, 24), friday.tracks.toSpliced(3, 1));
});

test('letters', () => {
  assert.equal(letterOf('élan'), 'E');
  assert.equal(letterOf('99 Problems'), '#');
  assert.equal(letterOf('Жук'), 'Ж');
  assert.equal(letterOf(''), '#');
});

test('the wall fills each row, gives long titles their own and keeps play order', () => {
  const list = ['Alpha', 'Beta', 'Édith', '1999', 'Endless', 'Zinc', 'Fern', 'Gold', 'Halo'].map((title, i) => track(i, title));
  const { rows, ordered, starts } = wall(list, 300, 10, ({ title }) => (title === 'Endless' ? 900 : 90));
  const titles = rows.map(({ columns }) => columns.map(({ tiles }) => tiles.map((tile) => tile.track.title)));
  assert.deepEqual(titles, [
    [['1999'], ['Alpha', 'Beta']],
    [['Édith']],
    [['Endless']],
    [['Fern']],
    [['Gold'], ['Halo', 'Zinc']],
  ]);
  assert.deepEqual(rows.map((row) => row.tall), [true, false, false, false, true]);
  assert.deepEqual(starts.slice(0, 5), [
    { letter: '#', row: 0 },
    { letter: 'A', row: 0 },
    { letter: 'B', row: 0 },
    { letter: 'E', row: 1 },
    { letter: 'F', row: 3 },
  ]);
  for (const { columns } of rows) {
    const width = columns.reduce((sum, column) => sum + column.width, 0) + 10 * (columns.length - 1);
    assert.equal(Math.round(width), 300);
  }
  const tiles = rows.flatMap(({ columns }) => columns.flatMap((column) => column.tiles));
  assert.deepEqual(tiles.map((tile) => tile.track), ordered);
  assert.deepEqual(tiles.map((tile) => tile.index), list.map((_, i) => i));
  assert.deepEqual(wall([], 300, 10, () => 90).rows, []);
  // More of them side by side on a wide screen.
  assert.deepEqual(wall(list, 800, 10, () => 90).rows.map(({ columns }) => columns.map((c) => c.tiles.length)), [[1, 2, 1, 2], [1, 1, 1]]);
});

test('search matches words in any field, without accents', () => {
  const index = indexTracks([track(1, 'Halo', 'Beyoncé'), track(2, 'Halo', 'Other')]);
  assert.deepEqual(searchTracks(index, ' beyonce HALO ').map((t) => t.id), ['1']);
  assert.deepEqual(searchTracks(index, '  '), []);
});

test('recent songs and artists', () => {
  const list = [track(1, 'a', 'X'), track(3, 'b', 'Y'), track(2, 'c', 'Y'), track(4, 'd', 'Unknown artist')];
  assert.deepEqual(recentlyAdded(list, 2).map((t) => t.id), ['4', '3']);
  assert.deepEqual(artistsOf(list).map((a) => [a.name, a.tracks.length]), [['Y', 2], ['X', 1]]);
  assert.deepEqual(byName(['b', 'Édith', 'A'], (name) => name), ['A', 'b', 'Édith']);
});

test('albums go from A to Z, their songs by number with the rest last', () => {
  const on = (id: number, album: string, trackNumber: number, artist = 'X') => ({ ...track(id, `s${id}`, artist, album), trackNumber });
  const albums = albumsOf([
    on(1, 'Two', 0),
    on(2, 'Two', 1002),
    on(3, 'Two', 1001),
    on(4, 'one', 0, 'X'),
    on(5, 'one', 0, 'Y'),
    on(6, 'Unknown album', 1),
  ]);
  assert.deepEqual(albums.map((a) => [a.title, a.artist]), [['one', null], ['Two', 'X']]);
  assert.deepEqual(albums[1].tracks.map((t) => t.id), ['3', '2', '1']);
  assert.deepEqual(albums[0].tracks.map((t) => t.id), ['4', '5']);
});

test('queue rows keep their key when the rows above them go, and repeats get their own', () => {
  assert.deepEqual(rowKeys(['a', 'b', 'a']), ['a-0', 'b-0', 'a-1']);
  assert.deepEqual(rowKeys(['b', 'c']), ['b-0', 'c-0']);
});

test('a song wears its artist, or itself when the artist is unknown', () => {
  assert.equal(signature(track(1, 'Amber', 'Tomás Rey')), 'Tomás Rey');
  assert.equal(signature(track(2, 'Recording 4', 'Unknown artist')), 'Recording 4');
});

test('the letter on a sleeve', () => {
  assert.equal(initial('The Fennel Street Band'), 'F');
  assert.equal(initial('theo'), 'T');
  assert.equal(initial('The'), 'T');
  assert.equal(initial('🎧 tape'), '🎧');
  assert.equal(initial(' '), '');
});
