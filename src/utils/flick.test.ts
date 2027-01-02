import assert from 'node:assert/strict';
import { test } from 'node:test';

import { give, goes } from './flick.ts';

test('a drag goes through by distance or by a flick, and a flick back stops it', () => {
  assert.equal(goes(130, 0, 360), true);
  assert.equal(goes(60, 0, 360), false);
  assert.equal(goes(20, 400, 360), true);
  assert.equal(goes(200, -600, 360), false);
});

test('past the end it gives less and less, the same to both sides', () => {
  assert.equal(give(0, 20), 0);
  assert.equal(give(20, 20), 10);
  assert.equal(give(-20, 20), -10);
  assert.ok(give(2000, 20) < 20);
});
