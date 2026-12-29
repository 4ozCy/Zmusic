import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lookFrom } from './look.ts';

test('a saved look comes back, and names this version does not have fall back to the first', () => {
  const saved = { style: 'neon', theme: 'ocean', mode: 'dark' } as const;
  assert.deepEqual(lookFrom(saved), saved);
  const first = { style: 'liquid', theme: 'song', mode: 'auto' };
  assert.deepEqual(lookFrom({}), first);
  assert.deepEqual(lookFrom({ style: 'gone', theme: 'toString', mode: 3 }), first);
});
