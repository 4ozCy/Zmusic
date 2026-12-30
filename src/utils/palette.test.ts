import assert from 'node:assert/strict';
import { test } from 'node:test';

import { everyPalette, mix, themes } from './palette.ts';
import { papers } from './ransom.ts';

const luminance = (color: string) =>
  [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);

const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** How much the glass covers what's behind it. Keep these in step with `Glass`. */
const CLEAR = { light: 0.4, dark: 0.5 };
const THICK = 0.68;
const sides = ['light', 'dark'] as const;

test('text is readable on the background, on its two colors, and on a pane over them', () => {
  for (const [i, palette] of everyPalette.entries()) {
    for (const theme of sides) {
      const colors = palette[theme];
      const plain = [colors.background, colors.near, colors.far];
      const glass = plain.map((color) => mix(colors.glass, color, CLEAR[theme]));
      // Only liquid glass is clear.
      for (const behind of [...plain, ...glass, colors.glass]) {
        for (const ink of ['text', 'secondary', 'accent', 'danger'] as const) {
          const ratio = contrast(colors[ink], behind);
          assert.ok(ratio >= 4.5, `palette ${i} ${theme}: ${ink} on ${behind} is ${ratio.toFixed(2)}`);
        }
      }
      assert.ok(contrast(colors.onAccent, colors.accent) >= 4.5, `palette ${i} ${theme}: onAccent`);
    }
  }
});

test('the song and the tabs are readable on their block of ink', () => {
  for (const [i, { dark }] of everyPalette.entries()) {
    for (const ink of ['text', 'secondary', 'accent'] as const) {
      const ratio = contrast(dark[ink], dark.onAccent);
      assert.ok(ratio >= 4.5, `palette ${i}: ${ink} is ${ratio.toFixed(2)}`);
    }
  }
});

test('text on thick glass is readable over a cover of any color', () => {
  for (const [i, palette] of everyPalette.entries()) {
    for (const theme of sides) {
      const { glass, text, secondary } = palette[theme];
      const worst = mix(glass, theme === 'light' ? '#000000' : '#FFFFFF', THICK);
      assert.ok(contrast(text, worst) >= 4.5, `palette ${i} ${theme}: text`);
      assert.ok(contrast(secondary, worst) >= 3, `palette ${i} ${theme}: secondary`);
    }
  }
});

test('the text of the loading screen is readable on each of its rings, and on the splash screen’s colors', () => {
  const { palettes } = themes.song;
  const [{ light, dark }] = palettes;
  assert.ok(contrast(light.text, '#F7F7F8') >= 4.5);
  assert.ok(contrast(dark.text, '#101113') >= 4.5);
  for (const ring of palettes) {
    assert.ok(contrast(light.text, ring.light.near) >= 4.5, `light on ${ring.light.near}`);
    assert.ok(contrast(dark.text, ring.light.accent) >= 4.5, `dark on ${ring.light.accent}`);
  }
});

test('cut-out letters are readable on their paper', () => {
  for (const [paper, ink] of papers) assert.ok(contrast(ink, paper) >= 4.5, `${ink} on ${paper}`);
});
