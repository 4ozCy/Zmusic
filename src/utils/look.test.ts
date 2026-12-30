import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changeStyle, lookFrom } from './look.ts';

test('a saved look comes back, and names this version does not have fall back to the first', () => {
  const saved = { style: 'neon', theme: 'ocean', mode: 'dark', grid: 'shelf' } as const;
  assert.deepEqual(lookFrom(saved), saved);
  const first = { style: 'liquid', theme: 'song', mode: 'auto', grid: 'mosaic' };
  assert.deepEqual(lookFrom({}), first);
  assert.deepEqual(lookFrom({ style: 'gone', theme: 'toString', mode: 3, grid: 'gone' }), first);
});

test('a holiday brings its colors and takes them along, and yours stay', () => {
  const mine = { style: 'pixel', theme: 'ocean', mode: 'auto', grid: 'mosaic' } as const;
  assert.deepEqual(changeStyle(mine, 'paper'), { style: 'paper', theme: 'ocean' });
  const festive = { ...mine, ...changeStyle(mine, 'christmas') };
  assert.equal(festive.theme, 'christmas');
  assert.deepEqual(changeStyle(festive, 'halloween'), { style: 'halloween', theme: 'halloween' });
  assert.deepEqual(changeStyle(festive, 'pixel'), { style: 'pixel', theme: 'song' });
  assert.deepEqual(changeStyle({ ...festive, theme: 'gold' }, 'pixel'), { style: 'pixel', theme: 'gold' });
});
