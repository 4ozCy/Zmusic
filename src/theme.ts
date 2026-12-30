import { createContext, use } from 'react';
import { PixelRatio, useColorScheme, type TextStyle } from 'react-native';

import { hash } from '@/utils/library';
import { lookFrom, styles, type Look } from '@/utils/look';
import { everyPalette, themes, type Palette } from '@/utils/palette';

export type ColorName = keyof Palette;

/** The style, theme and mode picked in Settings. */
export const LookContext = createContext<Look>(lookFrom({}));
/** Changes the look. The change spreads over the screen from `x` and `y`. */
export const WearContext = createContext<(change: Partial<Look>, x: number, y: number) => void>(() => {});

/** The colors of a part of the app: all of it wears the artist that plays, a `Painted` block its own. */
export const Paint = createContext<Palette | null>(null);

/** What the app wears until something plays. */
const HOUSE = 'Zmusic';

export function useTheme() {
  const { style: look, theme, grid } = use(LookContext);
  const style = styles[look];
  const isDark = useColorScheme() !== 'light' || style.alwaysDark;
  const { palettes } = themes[theme];
  /** The colors that belong to a name: an artist keeps the same ones on each screen. */
  const poster = (name: string, dark: boolean): Palette => palettes[hash(name) % palettes.length][dark ? 'dark' : 'light'];
  return { ...style, look, grid, isDark, poster, colors: use(Paint) ?? poster(HOUSE, isDark) };
}

/** The dark version of the colors here, for what sits on a block of `onAccent` in both themes. */
export function useInk(): Palette {
  const { colors } = useTheme();
  return everyPalette.find(({ light, dark }) => light === colors || dark === colors)!.dark;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, edge: 20, xl: 24, xxl: 32, xxxl: 48 } as const;

/** The smallest touch target Android recommends. */
export const touch = 48;

/** The variants in the style's title font. */
export const titles: readonly string[] = ['poster', 'display', 'title', 'key'];

// No tabular figures: this typeface's set widens the colon too, and times read like a typewriter.
export const type = {
  poster: { fontSize: 96, lineHeight: 90, fontWeight: '800', letterSpacing: -1 },
  display: { fontSize: 56, lineHeight: 64, fontWeight: '800', letterSpacing: -0.5 },
  title: { fontSize: 40, lineHeight: 46, fontWeight: '800' },
  key: { fontSize: 24, lineHeight: 28, fontWeight: '800' },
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
