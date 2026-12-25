import { useColorScheme, type TextStyle } from 'react-native';

const dark = {
  background: '#101113',
  surface: '#1C1D21',
  pressed: '#25272B',
  ripple: '#F3F3F124',
  line: '#2C2E33',
  text: '#F3F3F1',
  secondary: '#A3A5AA',
  accent: '#FFA45C',
  onAccent: '#1D1206',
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
  accent: '#A34E00',
  onAccent: '#FFFFFF',
  danger: '#B3261E',
};

export type ColorName = keyof typeof dark;

export function useTheme() {
  const isDark = useColorScheme() !== 'light';
  return { isDark, colors: isDark ? dark : light };
}

export const fontFamily = 'Schibsted Grotesk';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, edge: 20, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { md: 12, full: 999 } as const;

/** The smallest touch target Android recommends. */
export const touch = 48;

// No tabular figures: this typeface's set widens the colon too, and times read like a typewriter.
export const type = {
  poster: { fontSize: 64, lineHeight: 66, fontWeight: '800', letterSpacing: -2 },
  display: { fontSize: 44, lineHeight: 48, fontWeight: '800', letterSpacing: -1.2 },
  title: { fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.7 },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  tiny: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
} as const satisfies Record<string, TextStyle>;
