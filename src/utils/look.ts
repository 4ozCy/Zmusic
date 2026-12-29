import { themes, type ThemeName } from './palette.ts';

const round = { sm: 14, md: 20, key: 28, deck: 34, full: 999 };
const square = { sm: 0, md: 0, key: 0, deck: 0, full: 0 };

/**
 * What a style changes. The components that draw a look pick it by name: `Glass`, `Edge`, `Backdrop`
 * and `Shore`.
 *
 * Sizes in the app are for the narrow letters of Fira Sans. `scale` makes another font as wide as that,
 * so a title still fits its room.
 */
export const styles = {
  liquid: {
    title: 'Liquid',
    detail: 'Glass that bends what’s behind it',
    display: { family: 'Fira Sans Extra Condensed', scale: 1 },
    body: { family: 'Schibsted Grotesk', scale: 1 },
    // `key` sits inside `deck` with an even gap around it.
    radius: round,
    shore: 'waves',
    alwaysDark: false,
  },
  block: {
    title: 'Block',
    detail: 'Thick ink and hard shadows',
    display: { family: 'Archivo Black', scale: 0.68 },
    body: { family: 'Schibsted Grotesk', scale: 1 },
    radius: square,
    shore: 'flat',
    alwaysDark: false,
  },
  pixel: {
    title: 'Pixel',
    detail: 'Like a game from 1989',
    display: { family: 'Jersey 10', scale: 1.04 },
    body: { family: 'Jersey 10', scale: 1.22 },
    radius: square,
    shore: 'steps',
    alwaysDark: false,
  },
  neon: {
    title: 'Neon',
    detail: 'Glowing lines, dark at all hours',
    display: { family: 'Chakra Petch', scale: 0.78 },
    body: { family: 'Chakra Petch', scale: 0.96 },
    radius: { sm: 4, md: 6, key: 8, deck: 14, full: 10 },
    shore: 'waves',
    alwaysDark: true,
  },
  paper: {
    title: 'Paper',
    detail: 'Thin lines and a serif, like a sleeve',
    display: { family: 'DM Serif Display', scale: 0.84 },
    body: { family: 'Schibsted Grotesk', scale: 1 },
    radius: { sm: 2, md: 2, key: 2, deck: 4, full: 999 },
    shore: 'flat',
    alwaysDark: false,
  },
} as const;

export const modes = { auto: 'Auto', light: 'Light', dark: 'Dark' } as const;

export type StyleName = keyof typeof styles;
export type Mode = keyof typeof modes;
export type Look = { style: StyleName; theme: ThemeName; mode: Mode };

/** The look the phone saved. A name this version doesn't have becomes the first one. */
export function lookFrom(saved: Record<string, unknown>): Look {
  const pick = <T extends object>(from: T, name: unknown) =>
    (typeof name === 'string' && Object.hasOwn(from, name) ? name : Object.keys(from)[0]) as keyof T;
  return { style: pick(styles, saved.style), theme: pick(themes, saved.theme), mode: pick(modes, saved.mode) };
}
