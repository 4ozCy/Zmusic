/** Outlines for `SceneryView`, as SVG path data on a grid 100 wide. A hole runs the other way round than what it's in. */

const TURN = 2 * Math.PI;
const spot = (radius: number, angle: number) => `${(50 + radius * Math.sin(angle)).toFixed(1)} ${(50 - radius * Math.cos(angle)).toFixed(1)}`;
const ring = (count: number, point: (i: number) => string) => Array.from({ length: count }, (_, i) => point(i)).join('');

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const hole = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${h}h${w}v${-h}z`;
const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** `inner` is how far in it goes between two points: near 1 makes a seal or a sun, near 0 thin rays. */
const star = (points: number, inner: number) =>
  `M${ring(points, (i) => `${i ? 'L' : ''}${spot(50, (i / points) * TURN)}L${spot(50 * inner, ((i + 0.5) / points) * TURN)}`)}z`;

/** Wedges from the middle, as wide as the gaps between them. */
const rays = (count: number) =>
  ring(count, (i) => `M50 50L${spot(50, (i / count) * TURN)}L${spot(50, ((i + 0.45) / count) * TURN)}z`);

const line = (x1: number, y1: number, x2: number, y2: number, thick: number) => {
  const long = Math.hypot(x2 - x1, y2 - y1);
  const [dx, dy] = [((y1 - y2) / long) * (thick / 2), ((x2 - x1) / long) * (thick / 2)];
  return `M${x1 + dx} ${y1 + dy}L${x2 + dx} ${y2 + dy}L${x2 - dx} ${y2 - dy}L${x1 - dx} ${y1 - dy}z`;
};

const flake = ring(6, (i) => {
  const at = (radius: number, turn = 0) => spot(radius, ((i + turn) / 6) * TURN).split(' ').map(Number) as [number, number];
  return line(50, 50, ...at(49), 7) + line(...at(26), ...at(43, 0.3), 6) + line(...at(26), ...at(43, -0.3), 6);
});

/** Paper with ragged ends, 100 by `high`. */
const torn = (high: number) => {
  const jag = (i: number) => ((i * 37) % 11) / 2;
  const across = Array.from({ length: 26 }, (_, i) => i);
  return `M${across.map((i) => `${i * 4} ${jag(i)}`).join('L')}L${across.map((i) => `${100 - i * 4} ${high - jag(i + 5)}`).join('L')}z`;
};

export const shapes = {
  flake,
  star: star(5, 0.45),
  seal: star(14, 0.87),
  sun: star(18, 0.74),
  rays: rays(28),
  paper: torn(64),
  /** Printed dots that get smaller toward the right. */
  halftone: ring(100, (i) => dot(5 + (i % 10) * 10, 5 + Math.floor(i / 10) * 10, 4.6 - (i % 10) * 0.42)),
  /** The sea: ten waves, 60 high. */
  sea: `M0 60V3${ring(10, () => 'q2.5 -3 5 0t5 0')}V60z`,
  pine: 'M50 0L72 34H62L84 68H70L98 108H57V130H43V108H2L30 68H16L38 34H28z',
  bat: 'M50 12L54 4L57 12C66 14 74 8 78 0C90 6 98 18 100 34C92 28 86 28 82 34C78 28 70 28 66 36C62 32 55 34 50 46C45 34 38 32 34 36C30 28 22 28 18 34C14 28 8 28 0 34C2 18 10 6 22 0C26 8 34 14 43 12L46 4z',
  house: `M0 110V62H8V50L20 34L32 50V58H40V30H36L50 4L64 30H60V46H70L82 28L94 46V110z${hole(16, 54, 8, 12)}${hole(46, 34, 8, 12)}${hole(78, 52, 8, 12)}${hole(46, 60, 8, 12)}${hole(44, 88, 14, 22)}`,
  pumpkin:
    'M50 18C20 8 0 28 0 54C0 80 22 92 50 88C78 92 100 80 100 54C100 28 80 8 50 18zM55 18C55 12 57 8 64 6L58 0C50 2 46 8 46 18z' +
    'M24 52L33 36L42 52zM58 52L67 36L76 52zM20 62L30 66L36 62L44 68L50 64L56 68L64 62L70 66L80 62C72 80 28 80 20 62z',
  palm:
    'M52 38C48 70 44 100 34 130H48C54 100 57 70 57 38z' +
    'M54 38C40 18 18 16 2 34C20 28 38 32 54 41zM54 38C36 30 14 44 8 68C22 50 38 44 54 41zM54 38C50 16 36 4 18 4C34 12 44 24 54 41z' +
    'M54 41C68 32 84 28 100 34C88 16 68 18 54 38zM54 41C68 44 86 50 98 68C94 44 72 30 54 38zM54 41C64 24 74 12 88 4C72 4 58 16 54 38z',
  gull: 'M0 20C14 0 34 4 50 24C66 4 86 0 100 20C84 12 64 16 50 36C36 16 16 12 0 20z',
  petal: 'M50 100C10 70 10 20 40 0L50 14L60 0C90 20 90 70 50 100z',
  cloud: 'M10 50C-4 50 -2 32 12 32C10 16 30 10 38 20C44 2 72 4 72 22C86 16 96 30 90 38C102 40 100 50 92 50z',
  fuji: 'M0 60C22 44 32 14 40 0H60C68 14 78 44 100 60z',
  fujiSnow: 'M40 0H60C63 7 66 14 70 22L62 17L56 25L50 17L43 25L37 17L30 22C34 14 37 7 40 0z',
  gate: `M0 2C30 9 70 9 100 2L97 17C70 21 30 21 3 17z${box(12, 32, 76, 7)}${box(20, 16, 9, 66)}${box(71, 16, 9, 66)}${box(46, 18, 8, 15)}`,
  heart: 'M50 90C10 60 0 40 0 26C0 4 34 -6 50 20C66 -6 100 4 100 26C100 40 90 60 50 90z',
  bunny: `M30 48C18 30 18 4 30 2C42 2 44 26 42 44zM58 44C56 26 58 2 70 2C82 4 82 30 70 48zM20 64C20 48 32 38 50 38C68 38 80 48 80 64C80 82 68 92 50 92C32 92 20 82 20 64z${dot(39, 64, 4)}${dot(61, 64, 4)}${dot(50, 73, 3)}`,
  bow: `M50 50L4 18C-1 38 -1 62 4 82zM50 50L96 82C101 62 101 38 96 18z${dot(50, 50, 13)}`,
};
