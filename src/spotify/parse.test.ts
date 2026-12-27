import assert from 'node:assert/strict';
import { test } from 'node:test';

import { imageUrl, isClientId, parsePlaylists, parseSaved, parseSearch, refusal, webLink } from './parse.ts';

const song = (name: string, extra = {}) => ({
  type: 'track',
  uri: `spotify:track:${name}`,
  name,
  artists: [{ name: 'Mara Lind' }, { name: 'Tomás Rey' }],
  album: { images: [{ url: 'big', width: 640 }, { url: 'middle', width: 300 }, { url: 'small', width: 64 }] },
  ...extra,
});

test('a playlist keeps the place of each song when it leaves entries out', () => {
  const page = parseSaved({
    offset: 50,
    limit: 50,
    next: 'https://api.spotify.com/…',
    items: [
      { item: song('a') },
      { item: null },
      { item: song('mine', { is_local: true }) },
      { item: { type: 'episode', uri: 'spotify:episode:x', name: 'Podcast' } },
      { track: song('b') },
    ],
  });
  assert.deepEqual(page.items.map((t) => [t.title, t.index]), [['a', 50], ['b', 54]]);
  assert.deepEqual(page.items[0], { uri: 'spotify:track:a', title: 'a', artist: 'Mara Lind, Tomás Rey', image: 'middle', index: 50 });
  assert.equal(page.next, 100);
});

test('the last page has no next one', () => {
  assert.equal(parseSearch({ tracks: { offset: 10, limit: 10, next: null, items: [song('a')] } }).next, null);
  assert.deepEqual(parseSearch({}), { items: [], next: null });
});

test('a playlist without a cover, a size or a count still shows', () => {
  const { items } = parsePlaylists({
    items: [
      null,
      { id: '1', uri: 'spotify:playlist:1', name: 'Empty', images: null, items: { total: 0 } },
      { id: '2', uri: 'spotify:playlist:2', name: 'Theirs', images: [{ url: 'x', width: null }] },
    ],
  });
  assert.deepEqual(items.map((p) => [p.name, p.image, p.count]), [['Empty', null, 0], ['Theirs', 'x', null]]);
});

test('a limit says how long to wait', () => {
  assert.match(refusal(429, '30'), /in 1 min\.$/);
  assert.match(refusal(429, '43200'), /in 12 hours\.$/);
  assert.match(refusal(429, null), /later\.$/);
  assert.match(refusal(500, null), /500/);
});

test('links, pictures and client ids', () => {
  assert.equal(webLink('spotify:track:4uLU'), 'https://open.spotify.com/track/4uLU');
  assert.equal(imageUrl('spotify:image:ab67616d'), 'https://i.scdn.co/image/ab67616d');
  assert.equal(imageUrl(null), null);
  assert.equal(isClientId('0123456789abcdef0123456789ABCDEF'), true);
  assert.equal(isClientId('0123456789abcdef'), false);
});
