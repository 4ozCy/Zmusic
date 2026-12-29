import { createContext, use } from 'react';
import { PixelRatio, useColorScheme, type TextStyle } from 'react-native';

import { hash } from '@/utils/library';
import { palettes, type Palette } from '@/utils/palette';

export type ColorName = keyof Palette;

/** The colors that belong to a name: an artist keeps the same ones on each screen. */
export function poster(name: string, isDark: boolean): Palette {
  return palettes[hash(name) % palettes.length][isDark ? 'dark' : 'light'];
}

/** The colors of a part of the app: all of it wears the artist that plays, a `Painted` block its own. */
export const Paint = createContext<Palette | null>(null);

/** What the app wears until something plays. */
const HOUSE = 'Zmusic';

export function useTheme() {
  const isDark = useColorScheme() !== 'light';
  return { isDark, colors: use(Paint) ?? poster(HOUSE, isDark) };
}

/** The dark version of the colors here, for what sits on a block of `onAccent` in both themes. */
export function useInk(): Palette {
  const { colors } = useTheme();
  return palettes.find(({ light, dark }) => light === colors || dark === colors)!.dark;
}

export const fontFamily = 'Schibsted Grotesk';
/** For titles. It has Cyrillic and Greek too. */
export const displayFamily = 'Fira Sans Extra Condensed';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, edge: 20, xl: 24, xxl: 32, xxxl: 48 } as const;

/** `key` sits inside `deck` with an even gap around it. */
export const radius = { sm: 14, md: 20, key: 28, deck: 34, full: 999 } as const;

/** The smallest touch target Android recommends. */
export const touch = 48;

// No tabular figures: this typeface's set widens the colon too, and times read like a typewriter.
export const type = {
  poster: { fontFamily: displayFamily, fontSize: 96, lineHeight: 90, fontWeight: '800', letterSpacing: -1 },
  display: { fontFamily: displayFamily, fontSize: 56, lineHeight: 64, fontWeight: '800', letterSpacing: -0.5 },
  title: { fontFamily: displayFamily, fontSize: 40, lineHeight: 46, fontWeight: '800' },
  key: { fontFamily: displayFamily, fontSize: 24, lineHeight: 28, fontWeight: '800' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  tiny: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
} as const satisfies Record<string, TextStyle>;

/** Poster lines sit closer than the letters and their accents are tall, and Android cuts off what leaves the text's box. */
export function overhang(fontSize: number) {
  // Whole pixels: with a rounding error Android takes the text for scrolled and clips it at the padding.
  const room = PixelRatio.roundToNearestPixel(fontSize / 4);
  return { padding: room, margin: -room };
}
