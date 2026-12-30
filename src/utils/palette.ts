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
type Inks = readonly [bright: string, deep: string, glow: string];

const set = (title: string, inks: Inks[]) => ({
  title,
  palettes: inks.map((ink) => ({ light: light(...ink), dark: dark(...ink) })),
});

/** An artist gets one palette of the set, so a theme still tells them apart. */
export const themes = {
  song: set('Colors of the song', [
    ['#FF7A59', '#130E3E', '#FFC24B'],
    ['#F5B81C', '#35093F', '#FF8F6B'],
    ['#FFA3BE', '#0A311C', '#FFC98A'],
    ['#8CCBF2', '#4A0D1B', '#BDB8FF'],
    ['#C9E265', '#063540', '#7FDCC0'],
    ['#C0A9F7', '#3A1A06', '#FFA9C9'],
    ['#E9DEC4', '#1B27A8', '#A9C8FF'],
    ['#7EDDB5', '#4B0B34', '#D6E86B'],
  ]),
  midnight: set('Midnight', [
    ['#D5D8DE', '#121317', '#B4BAC6'],
    ['#C3CAD6', '#0D1118', '#DADDE3'],
    ['#DDD9D3', '#171412', '#BFBBB6'],
  ]),
  sunset: set('Sunset', [
    ['#FF8A5C', '#33082B', '#FFC24B'],
    ['#FFB347', '#450A22', '#FF9A8A'],
    ['#FF9EB0', '#340A3A', '#FFB35C'],
  ]),
  ocean: set('Ocean', [
    ['#6FD3E8', '#06263F', '#8FB8FF'],
    ['#8CC4FF', '#0A1F4D', '#7FE0D0'],
    ['#7FE3CF', '#053238', '#9CCBFF'],
  ]),
  forest: set('Forest', [
    ['#A8D672', '#12301A', '#E6D66B'],
    ['#8FD6A0', '#0D2F2A', '#CFE07A'],
    ['#D9CF8A', '#26300F', '#9FD6A8'],
  ]),
  candy: set('Candy', [
    ['#FF9FD0', '#3D0B45', '#B9A6FF'],
    ['#C7B0FF', '#2E0F55', '#FFA9C9'],
    ['#9FDCFF', '#2A1259', '#FFB3E0'],
  ]),
  gold: set('Gold', [
    ['#E8C46A', '#2A1A05', '#F0DDA8'],
    ['#F0D9A0', '#33170A', '#E0B070'],
    ['#DDB98A', '#1F1712', '#F2CF7A'],
  ]),
  christmas: set('Christmas', [
    ['#FF9184', '#0A2C1B', '#F2DCA2'],
    ['#93D6A0', '#52060F', '#FFC2B5'],
    ['#F3D06F', '#4D0A1A', '#A6DDB0'],
  ]),
  halloween: set('Halloween', [
    ['#FF9A3D', '#230A3C', '#C3A1FF'],
    ['#B99CFF', '#1C0A30', '#FFAE62'],
    ['#A9E25C', '#11281A', '#FFB765'],
  ]),
  summer: set('Summer', [
    ['#FFD23F', '#0A3556', '#79DFEA'],
    ['#74E2DE', '#560F2E', '#FFCB73'],
    ['#FFA48F', '#083746', '#FFDB70'],
  ]),
  anime: set('Anime', [
    ['#FF9EC4', '#2A1458', '#A3D6FF'],
    ['#90D1FF', '#3A0F4D', '#FFB8D4'],
    ['#C7B5FF', '#470B3A', '#FFD592'],
  ]),
  scrapbook: set('Scrapbook', [
    ['#FFD84D', '#1D1A3A', '#FFA9C0'],
    ['#8FD3FF', '#3B1020', '#FFE07A'],
    ['#FFA08D', '#10243F', '#BFE3A0'],
    ['#B9E38A', '#401038', '#FFC2D8'],
  ]),
};

export type ThemeName = keyof typeof themes;

export const everyPalette = Object.values(themes).flatMap(({ palettes }) => palettes);
