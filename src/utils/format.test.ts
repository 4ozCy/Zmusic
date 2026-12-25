import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clock, decibels, duration, songs, widestWord } from './format.ts';

test('clock', () => {
  assert.equal(clock(0), '0:00');
  assert.equal(clock(205_900), '3:25');
  assert.equal(clock(3_725_000), '1:02:05');
  assert.equal(clock(-5), '0:00');
});

test('duration', () => {
  assert.equal(duration(20_000), '1 min');
  assert.equal(duration(6_120_000), '1 hr 42 min');
  assert.equal(duration(7_200_000), '2 hr');
});

test('songs and decibels', () => {
  assert.equal(songs(1), '1 song');
  assert.equal(songs(1248), '1,248 songs');
  assert.equal(decibels(0), '0 dB');
  assert.equal(decibels(2.5), '+2.5 dB');
  assert.equal(decibels(-3), '−3 dB');
});

test('the widest word, checked against the font: Seventeen is 4.08 and Amber 2.53', () => {
  assert.ok(Math.abs(widestWord('Seventeen Bridges') - 4.08) < 0.25);
  assert.ok(Math.abs(widestWord('Amber') - 2.53) < 0.15);
  assert.equal(widestWord('夜に'), 2);
});
