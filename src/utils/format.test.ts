import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clock, decibels, duration, posterSize, posterWidth, songs } from './format.ts';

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

test('posterSize', () => {
  assert.equal(posterSize('Zinc', 371, 340), 168);
  // Two lines of 134 fit where three of 168 would push the artist off the screen.
  const kites = posterSize('99 Red Kites', 371, 340);
  assert.ok(kites >= 120 && kites * 2 <= 340);
  // No word may be wider than the box.
  assert.ok(posterSize('Counterclockwise', 371, 340) * 6.5 <= 371);
  assert.ok(posterSize('Yesterday’s Weather (Live at the Old Mill)', 371, 340) >= 60);
  assert.equal(posterSize('a'.repeat(200), 371, 340), 28);
});

test('a title fits two lines in the width it asks for', () => {
  for (const title of ['Amber', 'Bajo el puente', '99 Red Kites', 'Counterclockwise', 'A song with a much longer name than most']) {
    assert.ok(posterSize(title, posterWidth(title, 40), 80) >= 40, title);
  }
  assert.ok(posterWidth('Bajo el puente', 40) < posterWidth('Bajoelpuente', 40));
});
