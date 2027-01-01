import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Track } from 'zmusic-engine';

import { grids, toGo, type GridName } from './grids.ts';

const songs = Array.from(
  { length: 61 },
  (_, i) => ({ id: String(i), title: `Song ${i}`, durationMs: (i % 9) * 60_000 }) as Track,
);

for (const name of Object.keys(grids) as GridName[]) {
  test(`${name} keeps each song on the wall, in order and clear of the others`, () => {
    for (const room of [300, 372, 820]) {
      for (const count of [0, 1, 2, 7, 61]) {
        const { tiles, height } = grids[name].lay(songs.slice(0, count), { room, gap: 8, unit: 104, caption: 42, need: () => 120 });
        assert.deepEqual(tiles.map((tile) => [tile.track.id, tile.index]), songs.slice(0, count).map((song, i) => [song.id, i]));
        tiles.forEach((a, i) => {
          assert.ok(a.x >= -0.01 && a.x + a.width <= room + 0.01 && a.y >= 0 && a.y + a.height <= height + 0.01, `${a.index} of ${count} in ${room}`);
          // A finger needs 48.
          assert.ok(a.width >= 48 && a.height >= 48);
          for (const b of tiles.slice(i + 1, i + 30)) {
            const across = a.x + a.width / 2 - b.x - b.width / 2;
            const down = a.y + a.height / 2 - b.y - b.height / 2;
            const clear =
              grids[name].tile === 'bubble'
                ? Math.hypot(across, down) >= (a.width + b.width) / 2
                : Math.abs(across) >= (a.width + b.width) / 2 - 0.01 || Math.abs(down) >= (a.height + b.height) / 2 - 0.01;
            assert.ok(clear, `${a.index} and ${b.index} in ${room}`);
          }
        });
      }
    }
  });
}

test('each tile starts away from its place and ends in it', () => {
  for (const wait of [0, 0.5, 1]) {
    assert.ok(Math.abs(toGo(0, wait) - 1) < 1e-9);
    assert.equal(toGo(1, wait), 0);
  }
  assert.ok(toGo(0.4, 0) < toGo(0.4, 1));
});
