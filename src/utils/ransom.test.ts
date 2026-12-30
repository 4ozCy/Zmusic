import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ransom } from './ransom.ts';

const read = (title: string) => ransom(title).map((word) => word.map(({ text }) => text));

test('a title falls apart into letters, and keeps its words', () => {
  const words = read("it's  Élan");
  assert.deepEqual(words.map((word) => word.join('').toLowerCase()), ["it's", 'élan']);
  assert.deepEqual(words.map((word) => word.length), [4, 4]);
  assert.deepEqual(read(''), []);
});

test('scripts whose letters join stay whole, and Japanese can break anywhere', () => {
  assert.deepEqual(read('حبيبي नमस्ते'), [['حبيبي'], ['नमस्ते']]);
  assert.deepEqual(read('夜に駆ける').length, 5);
});

test('two letters in a row never share a paper, and a title looks the same each time', () => {
  const scraps = ransom('Everything I Know About Love').flat();
  assert.ok(scraps.every(({ paper }, i) => paper !== scraps[i - 1]?.paper));
  assert.deepEqual(ransom('Fern'), ransom('Fern'));
});
