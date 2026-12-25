import { createContext, use } from 'react';
import { useColorScheme, type TextStyle } from 'react-native';

import { hash } from '@/utils/library';

// Black and white until something plays. Color comes from the music: see `poster`.
const dark = {
  background: '#101113',
  surface: '#1C1D21',
  pressed: '#25272B',
  ripple: '#F3F3F124',
  line: '#2C2E33',
  text: '#F3F3F1',
  secondary: '#A3A5AA',
  accent: '#F3F3F1',
  onAccent: '#101113',
  danger: '#FF8A80',
};

const light: typeof dark = {
  background: '#F7F7F8',
  surface: '#FFFFFF',
  pressed: '#E9E9EC',
  ripple: '#17181B1F',
  line: '#DCDCE0',
  text: '#17181B',
  secondary: '#5C6066',
  accent: '#17181B',
  onAccent: '#FFFFFF',
  danger: '#B3261E',
};

export type ColorName = keyof typeof dark;

/** A poster is printed in two inks. In the dark theme they trade places, so the paper is the dark one. */
const posters = (
  [
    ['#FF7A59', '#130E3E'],
    ['#F5B81C', '#35093F'],
    ['#FFA3BE', '#0A311C'],
    ['#8CCBF2', '#4A0D1B'],
    ['#C9E265', '#063540'],
    ['#C0A9F7', '#3A1A06'],
    ['#E9DEC4', '#1B27A8'],
    ['#7EDDB5', '#4B0B34'],
  ] as const
).map(([bright, deep]) => ({ light: print(bright, deep), dark: print(deep, bright) }));

function print(paper: string, ink: string): typeof dark {
  return {
    background: paper,
    surface: paper,
    pressed: mix(ink, paper, 0.12),
    ripple: `${ink}24`,
    line: mix(ink, paper, 0.22),
    text: ink,
    secondary: mix(ink, paper, 0.84),
    accent: ink,
    onAccent: paper,
    danger: ink,
  };
}

/** `share` of the first color laid over the second. */
function mix(over: string, under: string, share: number): string {
  const channel = (color: string, i: number) => parseInt(color.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) => Math.round(channel(over, i) * share + channel(under, i) * (1 - share)))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

/** The colors that belong to a name: an artist keeps the same two on each screen. */
export function poster(name: string, isDark: boolean): typeof dark {
  return posters[hash(name) % posters.length][isDark ? 'dark' : 'light'];
}

/** Set by `Painted`: what's inside a painted block takes its colors from the block. */
export const Paint = createContext<typeof dark | null>(null);

export function useTheme() {
  const isDark = useColorScheme() !== 'light';
  return { isDark, colors: use(Paint) ?? (isDark ? dark : light) };
}

/** The app's own colors, with the accent of whoever is playing. */
export function useTinted(name: string | null) {
  const { isDark, colors } = useTheme();
  if (name === null) return colors;
  const { accent, onAccent } = poster(name, isDark);
  return { ...colors, accent, onAccent };
}

export const fontFamily = 'Schibsted Grotesk';
/** For titles. It has Cyrillic and Greek too. */
export const displayFamily = 'Fira Sans Extra Condensed';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, edge: 20, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 28, full: 999 } as const;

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

/** Poster lines sit closer than the letters are tall, and Android cuts off what leaves the text's box. */
export function overhang(fontSize: number) {
  return { padding: fontSize / 8, margin: -fontSize / 8 };
}
