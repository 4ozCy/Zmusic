import { grids, type GridName } from './grids.ts';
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
  christmas: {
    title: 'Christmas',
    detail: 'Snow, pine trees and candy canes',
    display: { family: 'Mountains of Christmas', scale: 0.98 },
    body: { family: 'Schibsted Grotesk', scale: 1 },
    radius: { sm: 12, md: 18, key: 24, deck: 30, full: 999 },
    shore: 'waves',
    alwaysDark: false,
  },
  halloween: {
    title: 'Halloween',
    detail: 'A haunted house under a full moon',
    display: { family: 'Creepster', scale: 1 },
    body: { family: 'Schibsted Grotesk', scale: 1 },
    radius: { sm: 4, md: 10, key: 14, deck: 20, full: 999 },
    shore: 'spikes',
    alwaysDark: false,
  },
  summer: {
    title: 'Summer',
    detail: 'Sun, sea and one palm tree',
    display: { family: 'Shrikhand', scale: 0.7 },
    body: { family: 'Schibsted Grotesk', scale: 1 },
    radius: { sm: 18, md: 28, key: 30, deck: 36, full: 999 },
    shore: 'waves',
    alwaysDark: false,
  },
  anime: {
    title: 'Anime',
    detail: 'Cherry petals, speed lines and Mount Fuji',
    display: { family: 'Dela Gothic One', scale: 0.63 },
    body: { family: 'Schibsted Grotesk', scale: 1 },
    radius: { sm: 6, md: 10, key: 12, deck: 18, full: 999 },
    shore: 'clouds',
    alwaysDark: false,
  },
  scrapbook: {
    title: 'Scrapbook',
    detail: 'Ransom-note titles on taped paper',
    // For the words on keys. `Ransom` cuts the titles out of all the fonts.
    display: { family: 'Special Elite', scale: 0.78 },
    body: { family: 'Special Elite', scale: 0.93 },
    radius: { sm: 2, md: 3, key: 4, deck: 6, full: 8 },
    shore: 'torn',
    alwaysDark: false,
  },
} as const;

export const modes = { auto: 'Auto', light: 'Light', dark: 'Dark' } as const;

export type StyleName = keyof typeof styles;
export type Mode = keyof typeof modes;
export type Look = { style: StyleName; theme: ThemeName; mode: Mode; grid: GridName };

/** Some styles have a theme of the same name. They bring it, and take it along when you pick the next style. */
export function changeStyle(look: Look, style: StyleName): Pick<Look, 'style' | 'theme'> {
  const own = (name: string) => (Object.hasOwn(themes, name) ? (name as ThemeName) : null);
  return { style, theme: own(style) ?? (look.theme === own(look.style) ? 'song' : look.theme) };
}

/** The look the phone saved. A name this version doesn't have becomes the first one. */
export function lookFrom(saved: Record<string, unknown>): Look {
  const pick = <T extends object>(from: T, name: unknown) =>
    (typeof name === 'string' && Object.hasOwn(from, name) ? name : Object.keys(from)[0]) as keyof T;
  return { style: pick(styles, saved.style), theme: pick(themes, saved.theme), mode: pick(modes, saved.mode), grid: pick(grids, saved.grid) };
}
