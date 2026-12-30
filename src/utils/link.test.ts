import assert from 'node:assert/strict';
import { test } from 'node:test';

import { linkIn } from './link.ts';

test('finds the link in what was pasted', () => {
  const link = 'https://youtu.be/jNQXAC9IVRw?si=a&t=3';
  assert.equal(linkIn(link), link);
  assert.equal(linkIn(`Listen to Flickermood by Forss\n${link} `), link);
  assert.equal(linkIn(' www.youtube.com/watch?v=jNQXAC9IVRw '), 'https://www.youtube.com/watch?v=jNQXAC9IVRw');
  for (const none of ['', 'flickermood', 'forss flickermood', 'youtube.com', 'a b.com/c']) assert.equal(linkIn(none), null, none);
});
