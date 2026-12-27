/** `share` of the first color laid over the second. */
export function mix(over: string, under: string, share: number): string {
  const channel = (color: string, i: number) => parseInt(color.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) => Math.round(channel(over, i) * share + channel(under, i) * (1 - share)))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

const WHITE = '#FFFFFF';
const BLACK = '#000000';

export type Palette = ReturnType<typeof light>;

function light(bright: string, deep: string, glow: string) {
  return {
    background: mix(bright, WHITE, 0.34),
    /** The two discs in the background. */
    near: bright,
    far: glow,
    glass: mix(bright, WHITE, 0.2),
    pressed: `${deep}1C`,
    ripple: `${deep}24`,
    line: `${deep}38`,
    text: deep,
    secondary: mix(deep, bright, 0.86),
    accent: deep,
    onAccent: mix(bright, WHITE, 0.4),
    danger: '#6E000E',
  };
}

function dark(bright: string, deep: string, glow: string): Palette {
  return {
    background: mix(deep, BLACK, 0.5),
    near: mix(bright, deep, 0.24),
    far: mix(glow, deep, 0.2),
    glass: mix(deep, BLACK, 0.7),
    pressed: `${WHITE}1F`,
    ripple: `${WHITE}24`,
    line: `${WHITE}33`,
    text: mix(bright, WHITE, 0.16),
    secondary: mix(mix(bright, WHITE, 0.24), deep, 0.84),
    accent: mix(bright, WHITE, 0.8),
    onAccent: deep,
    danger: '#FFD2CE',
  };
}

/** Two inks and a second bright one that goes with them. */
export const palettes = (
  [
    ['#FF7A59', '#130E3E', '#FFC24B'],
    ['#F5B81C', '#35093F', '#FF8F6B'],
    ['#FFA3BE', '#0A311C', '#FFC98A'],
    ['#8CCBF2', '#4A0D1B', '#BDB8FF'],
    ['#C9E265', '#063540', '#7FDCC0'],
    ['#C0A9F7', '#3A1A06', '#FFA9C9'],
    ['#E9DEC4', '#1B27A8', '#A9C8FF'],
    ['#7EDDB5', '#4B0B34', '#D6E86B'],
  ] as const
).map(([bright, deep, glow]) => ({ light: light(bright, deep, glow), dark: dark(bright, deep, glow) }));
