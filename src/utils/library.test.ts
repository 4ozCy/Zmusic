import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Track } from 'zmusic-engine';

import {
  dailyMix,
  groupByLetter,
  indexTracks,
  initial,
  letterOf,
  recentlyAdded,
  rowKeys,
  searchTracks,
  signature,
  topArtists,
} from './library.ts';

function track(id: number, title: string, artist = 'Artist', album = 'Album'): Track {
  return { id: String(id), title, artist, album, durationMs: 1000, dateAdded: id, fileName: `${title}.mp3` };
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

test('grouping keeps play order in line with the rows', () => {
  const { rows, ordered, starts } = groupByLetter([track(1, 'Alpha'), track(2, 'Beta'), track(3, 'Édith'), track(4, '1999')]);
  assert.deepEqual(ordered.map((t) => t.title), ['1999', 'Alpha', 'Beta', 'Édith']);
  assert.deepEqual(starts.map((s) => s.letter), ['#', 'A', 'B', 'E']);
  for (const { letter, row } of starts) assert.equal(rows[row].key, `letter-${letter}`);
  for (const row of rows) if (row.kind === 'song') assert.equal(ordered[row.index], row.track);
});

test('search matches words in any field, without accents', () => {
  const index = indexTracks([track(1, 'Halo', 'Beyoncé'), track(2, 'Halo', 'Other')]);
  assert.deepEqual(searchTracks(index, ' beyonce HALO ').map((t) => t.id), ['1']);
  assert.deepEqual(searchTracks(index, '  '), []);
});

test('recent songs and top artists', () => {
  const list = [track(1, 'a', 'X'), track(3, 'b', 'Y'), track(2, 'c', 'Y'), track(4, 'd', 'Unknown artist')];
  assert.deepEqual(recentlyAdded(list, 2).map((t) => t.id), ['4', '3']);
  assert.deepEqual(topArtists(list, 5), ['Y', 'X']);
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
