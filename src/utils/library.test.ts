import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Track } from 'zmusic-engine';

import {
  albumsOf,
  artistsOf,
  byName,
  dailyMix,
  fromAToZ,
  indexTracks,
  inOrder,
  letterOf,
  letterStarts,
  move,
  recentlyAdded,
  rowKeys,
  searchTracks,
  signature,
  tileAt,
  wall,
  isLaufey,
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

const titled = (...titles: string[]) => titles.map((title, i) => track(i, title));

test('the wall fills each row, gives long titles their own and keeps play order', () => {
  const songs = fromAToZ(titled('Alpha', 'Beta', 'Édith', '1999', 'Endless', 'Zinc', 'Fern', 'Gold', 'Halo'));
  const { tiles, height } = wall(songs, 300, 10, 50, ({ title }) => (title === 'Endless' ? 900 : 90));
  assert.deepEqual(
    tiles.map((tile) => [tile.track.title, tile.x, tile.y, tile.width, tile.height, tile.tall]),
    [
      ['1999', 0, 0, 145, 110, true],
      ['Alpha', 155, 0, 145, 50, false],
      ['Beta', 155, 60, 145, 50, false],
      ['Édith', 0, 120, 300, 50, false],
      ['Endless', 0, 180, 300, 50, false],
      ['Fern', 0, 240, 300, 50, false],
      ['Gold', 0, 300, 145, 110, true],
      ['Halo', 155, 300, 145, 50, false],
      ['Zinc', 155, 360, 145, 50, false],
    ],
  );
  assert.equal(height, 420);
  assert.deepEqual(tiles.map((tile) => tile.index), songs.map((_, i) => i));
  assert.deepEqual(letterStarts(tiles).slice(0, 5), [
    { letter: '#', top: 0 },
    { letter: 'A', top: 0 },
    { letter: 'B', top: 0 },
    { letter: 'E', top: 120 },
    { letter: 'F', top: 240 },
  ]);
  assert.deepEqual(wall([], 300, 10, 50, () => 90).tiles, []);
  // More of them side by side on a wide screen.
  const wide = wall(songs, 800, 10, 50, () => 90).tiles;
  assert.equal(new Set(wide.filter((tile) => tile.y < 110).map((tile) => tile.x)).size, 4);
});

test('a song dropped on a tile takes its place', () => {
  const songs = titled('a', 'b', 'c', 'd');
  const { tiles } = wall(songs, 300, 10, 50, () => 90);
  // On the lower tile of the right column, in the gap closest to the upper one, and past the end.
  assert.equal(tileAt(tiles, 200, 90).index, 2);
  assert.equal(tileAt(tiles, 200, 53).index, 1);
  assert.equal(tileAt(tiles, 20, 900).index, 3);
  assert.deepEqual(move(songs, 3, 1).map((t) => t.title), ['a', 'd', 'b', 'c']);
  assert.deepEqual(move(songs, 0, 2).map((t) => t.title), ['b', 'c', 'a', 'd']);
});

test('your own order holds when songs come and go', () => {
  const songs = titled('a', 'b', 'c', 'd');
  // 1 is new and 9 is gone.
  assert.deepEqual(inOrder(songs, ['3', '9', '0', '2']).map((t) => t.id), ['1', '3', '0', '2']);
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

test('Laufey is found in the artist, in the title of a download, and by her titles when a file has no tags', () => {
  const by = (artist: string, title: string) => isLaufey({ artist, title });
  assert.ok(by('Laufey', 'Promise'));
  assert.ok(by('Laufey, beabadoobee', 'A Night To Remember'));
  assert.ok(by('Unknown artist', 'Laufey - Valentine (Official Audio)'));
  assert.ok(by('Unknown artist', 'From The Start (Lyrics)'));
  assert.ok(by('Unknown artist', "I'll Forget About You (In Time)"));
  assert.ok(!by('Unknown artist', 'Promise'));
  assert.ok(!by('Ella Fitzgerald', 'Bewitched'));
});
