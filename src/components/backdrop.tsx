import { useIsFocused } from 'expo-router';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { SceneryView } from 'zmusic-engine';

import { easeOut } from '@/motion';
import { useTheme } from '@/theme';
import type { StyleName } from '@/utils/look';
import { shapes as outlines } from '@/utils/shapes';

const DRIFT = 700;
export const TRAVEL = 1000;

type Props = {
  width: number;
  height: number;
  /** A new one moves the shapes to a new place. */
  seed: number;
};

/**
 * What's behind a screen, in the style's own shapes. Text sits right on it, so it only uses
 * `background`, `near` and `far`: `palette.test.ts` checks that text is readable on those three.
 */
export function Backdrop(props: Props) {
  const { colors, look } = useTheme();
  const Shapes = shapes[look];
  return (
    <>
      <Wash color={colors.background} style={StyleSheet.absoluteFill} />
      <Shapes {...props} />
    </>
  );
}

const shapes: Record<StyleName, (props: Props) => React.ReactNode> = {
  liquid: Discs,
  block: Bars,
  pixel: Sprites,
  neon: Horizon,
  paper: Grooves,
  christmas: Snowfall,
  halloween: Graveyard,
  summer: Beach,
  anime: Festival,
  scrapbook: Collage,
};

/** One of five steps from 0 to `far`. */
const step = (seed: number, shift: number, far: number) => (((seed >>> shift) % 5) / 4) * far;

/** Two large discs. Their sharp edges are what you see bend under the glass. */
function Discs({ width, height, seed }: Props) {
  const { colors } = useTheme();
  const size = Math.max(width, height) * 0.6;
  return (
    <>
      <Disc color={colors.near} size={size} style={{ top: size * -0.36, right: size * -0.3, transform: [{ translateX: step(seed, 0, -0.45 * size) }, { translateY: step(seed, 4, 0.3 * size) }] }} />
      <Disc color={colors.far} size={size * 0.8} style={{ bottom: size * -0.2, left: size * -0.22, transform: [{ translateX: step(seed, 8, 0.5 * size) }, { translateY: step(seed, 12, -0.25 * size) }] }} />
    </>
  );
}

function Disc({ size, style, ...props }: { color: string; size: number; style: ViewStyle }) {
  const { isDark } = useTheme();
  return (
    <Wash
      {...props}
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        // Away from the text's color in both modes, so it only adds contrast.
        experimental_backgroundImage: isDark
          ? 'linear-gradient(200deg, #00000000 30%, #00000073)'
          : 'linear-gradient(200deg, #FFFFFF00 30%, #FFFFFF80)',
        ...style,
      }}
    />
  );
}

/** Wide strips of tape across two corners. They slide along their length. */
function Bars({ width, height, seed }: Props) {
  const { colors } = useTheme();
  const long = Math.hypot(width, height);
  const bar = (color: string, y: number, thick: number, shift: number) => (
    <Wash
      color={color}
      style={{
        position: 'absolute',
        left: (width - long) / 2,
        top: height * y,
        width: long,
        height: long * thick,
        transform: [{ rotate: '-32deg' }, { translateX: long * 0.36 + step(seed, shift, long * 0.2) }],
      }}
    />
  );
  return (
    <>
      {bar(colors.near, 0.18, 0.17, 0)}
      {bar(colors.far, 0.42, 0.06, 4)}
      {bar(colors.far, 0.62, 0.12, 8)}
      {bar(colors.near, 0.8, 0.05, 12)}
    </>
  );
}

/** Half the width of each row of a sun, in pixels, from its top to its middle. */
const SUN = [3, 5, 6, 7, 8, 8, 9, 9, 9];
/** Rows of a cloud: where each starts and how long it is. */
const CLOUD = [[5, 6], [3, 11], [1, 17], [0, 20]];
const STARS = [[3, 4], [12, 9], [7, 21], [21, 27], [2, 34], [16, 41], [30, 36], [9, 52], [27, 49], [33, 58], [4, 63]];

/** A sun, two clouds and a few stars, drawn in large pixels. */
function Sprites({ width, height, seed }: Props) {
  const { colors } = useTheme();
  const px = Math.max(width, height) / 72;
  const box = (key: string | number, x: number, y: number, w: number, color: string) => (
    // Half a unit taller than a row, or a gap shows between two rows.
    <View key={key} style={{ position: 'absolute', left: x * px, top: y * px, width: w * px, height: px + 0.5, backgroundColor: color }} />
  );
  const cloud = CLOUD.map(([x, w], y) => box(y, x, y, w, colors.far));
  const place = (x: number, y: number, shift: number): ViewStyle => ({
    position: 'absolute',
    left: x,
    top: y,
    transform: [{ translateX: Math.round(step(seed, shift, 8)) * px }],
  });
  return (
    <>
      {STARS.map(([x, y]) => box(`${x}`, x, y, 1, colors.near))}
      <Wash style={place(width - 19 * px, 3 * px, 0)}>
        {[...SUN, ...SUN.toReversed()].map((half, y) => box(y, 9 - half, y, half * 2, colors.near))}
      </Wash>
      <Wash style={place(width - 26 * px, 17 * px, 4)}>{cloud}</Wash>
      <Wash style={place(-5 * px, height - 26 * px, 8)}>{cloud}</Wash>
    </>
  );
}

const ROWS = [0, 1, 2, 3, 4, 5, 6];
const RAYS = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7];

/** A sun that sets behind a grid. It rises and sinks with the song. */
function Horizon({ width, height, seed }: Props) {
  const { colors } = useTheme();
  const level = height * 0.56;
  const deep = height - level;
  const size = Math.min(width, height) * 0.86;
  const line: ViewStyle = { position: 'absolute', backgroundColor: colors.near };
  return (
    <>
      <View style={{ height: level, overflow: 'hidden' }}>
        <Wash style={{ position: 'absolute', left: (width - size) / 2, bottom: size * -0.42, transform: [{ translateY: step(seed, 0, size * -0.3) }] }}>
          <View
            style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', experimental_backgroundImage: `linear-gradient(180deg, ${colors.far}, ${colors.near})` }}
          >
            {/* The gaps in the sun get wider toward the ground. */}
            {ROWS.map((row) => (
              <View key={row} style={{ position: 'absolute', left: 0, right: 0, top: size * (0.3 + row * 0.09), height: size * (0.008 + row * 0.006), backgroundColor: colors.background }} />
            ))}
          </View>
        </Wash>
      </View>
      <View style={{ height: deep, overflow: 'hidden' }}>
        {ROWS.map((row) => (
          <View key={row} style={[line, { left: 0, right: 0, top: deep * (row / ROWS.length) ** 2, height: 1.5 }]} />
        ))}
        {RAYS.map((ray) => {
          const away = ray * width * 0.24;
          return (
            <View
              key={ray}
              style={[line, { left: width / 2, top: 0, width: 1.5, height: Math.hypot(away, deep), transformOrigin: 'top', transform: [{ rotate: `${-Math.atan2(away, deep)}rad` }] }]}
            />
          );
        })}
      </View>
    </>
  );
}

const RINGS = [1, 0.88, 0.76, 0.64, 0.52];

/** The grooves of a record that runs off the page, in thin lines around its label. */
function Grooves({ width, height, seed }: Props) {
  const { colors } = useTheme();
  const size = Math.max(width, height) * 0.86;
  const ring = (share: number): ViewStyle => ({
    position: 'absolute',
    left: (size * (1 - share)) / 2,
    top: (size * (1 - share)) / 2,
    width: size * share,
    height: size * share,
    borderRadius: size / 2,
  });
  return (
    <Wash
      style={{ position: 'absolute', right: size * -0.42, top: size * -0.24, width: size, height: size, transform: [{ translateX: step(seed, 0, size * -0.2) }, { translateY: step(seed, 4, size * 0.3) }] }}
    >
      {RINGS.map((share) => (
        <View key={share} style={[ring(share), { borderWidth: 1, borderColor: colors.near }]} />
      ))}
      <Wash color={colors.near} style={ring(0.34)} />
      <Wash color={colors.background} style={ring(0.03)} />
    </Wash>
  );
}

/** One shape from `shapes.ts`, `size` wide. `ratio` is its height as a share of that. */
function Cutout({ shape, color, size, ratio = 1, style }: { shape: keyof typeof outlines; color: string; size: number; ratio?: number; style: ViewStyle }) {
  return (
    <Wash style={{ position: 'absolute', width: size, height: size * ratio, ...style }}>
      <SceneryView shape={outlines[shape]} fill={color} style={StyleSheet.absoluteFill} />
    </Wash>
  );
}

/** Many small ones in the air. `room` is how much of the screen each has to itself, in dp each way. */
function Drift({ shape, room, width, height, ...props }: Props & { shape: keyof typeof outlines; room: number } & Pick<React.ComponentProps<typeof SceneryView>, 'grain' | 'windX' | 'windY' | 'flaps'>) {
  const { colors } = useTheme();
  return (
    <SceneryView
      {...props}
      shape={outlines[shape]}
      fill={colors.near}
      count={Math.ceil((width * height) / room ** 2)}
      style={StyleSheet.absoluteFill}
    />
  );
}

/** Baubles from the top, and pine trees on a hill in the snow. */
function Snowfall(props: Props) {
  const { width, height, seed } = props;
  const { colors } = useTheme();
  const long = Math.max(width, height);
  const bauble = (size: number, right: number, drop: number, color: string, shift: number) => (
    <Wash style={{ position: 'absolute', right, top: -long * 0.2, alignItems: 'center', transform: [{ translateY: step(seed, shift, long * 0.08) }] }}>
      <View style={{ width: 2, height: long * 0.2 + drop, backgroundColor: color }} />
      <View style={{ width: size * 0.26, height: size * 0.14, backgroundColor: color }} />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </Wash>
  );
  const pine = (x: number, size: number, shift: number) => (
    <Cutout shape="pine" color={colors.near} size={size} ratio={1.3} style={{ left: x * width - size / 2, bottom: height * 0.2, transform: [{ translateX: step(seed, shift, width * 0.12) }] }} />
  );
  return (
    <>
      {bauble(long * 0.15, long * 0.03, long * 0.07, colors.near, 0)}
      {bauble(long * 0.09, long * 0.2, long * 0.03, colors.far, 4)}
      {pine(0.02, long * 0.17, 8)}
      {pine(0.3, long * 0.11, 12)}
      {pine(0.86, long * 0.2, 16)}
      <Disc color={colors.far} size={long * 1.6} style={{ left: (width - long * 1.6) / 2, top: height * 0.76 }} />
      <Drift {...props} shape="flake" room={130} grain={long * 0.026} windX={5} windY={34} />
    </>
  );
}

/** A full moon with bats, a haunted house on a hill and pumpkins in front of it. */
function Graveyard(props: Props) {
  const { width, height, seed } = props;
  const { colors } = useTheme();
  const long = Math.max(width, height);
  const moon = long * 0.3;
  const house = long * 0.24;
  return (
    <>
      <Disc color={colors.near} size={moon} style={{ right: moon * -0.12, top: moon * 0.1, transform: [{ translateX: step(seed, 0, -moon * 0.5) }, { translateY: step(seed, 4, moon * 0.4) }] }} />
      <Cutout shape="house" color={colors.far} size={house} ratio={1.1} style={{ left: width * 0.06, top: height * 0.72 - house * 1.05, transform: [{ translateX: step(seed, 8, width * 0.3) }] }} />
      <Disc color={colors.far} size={long * 1.4} style={{ left: long * -0.7, top: height * 0.7 }} />
      <Cutout shape="pumpkin" color={colors.near} size={long * 0.11} ratio={0.9} style={{ right: width * 0.06, bottom: height * 0.2, transform: [{ rotate: '6deg' }] }} />
      <Cutout shape="pumpkin" color={colors.near} size={long * 0.07} ratio={0.9} style={{ right: width * 0.06 + long * 0.1, bottom: height * 0.195, transform: [{ rotate: '-8deg' }] }} />
      <Drift {...props} shape="bat" room={230} grain={long * 0.075} windX={-26} windY={-5} flaps />
    </>
  );
}

/** The sun over the sea, a palm tree and gulls. */
function Beach(props: Props) {
  const { width, height, seed } = props;
  const { colors } = useTheme();
  const long = Math.max(width, height);
  const sun = long * 0.36;
  const sea = long * 1.3;
  const wave = (color: string, y: number, shift: number) => (
    <Cutout shape="sea" color={color} size={sea} ratio={0.6} style={{ left: 0, top: height * y, transform: [{ translateX: step(seed, shift, width - sea) }] }} />
  );
  return (
    <>
      <Cutout shape="sun" color={colors.near} size={sun} style={{ right: sun * -0.25, top: sun * -0.2, transform: [{ translateY: step(seed, 0, sun * 0.4) }, { rotate: `${step(seed, 4, 160)}deg` }] }} />
      {wave(colors.far, 0.7, 8)}
      <Cutout shape="palm" color={colors.near} size={long * 0.3} ratio={1.3} style={{ left: long * -0.08, top: height * 0.76 - long * 0.36, transform: [{ rotate: `${step(seed, 12, 8) - 2}deg` }] }} />
      {wave(colors.near, 0.76, 16)}
      <Drift {...props} shape="gull" room={300} grain={long * 0.06} windX={20} windY={-3} flaps />
    </>
  );
}

/** Speed lines from behind the title, Mount Fuji with a gate and a cloud, and petals in the wind. */
function Festival(props: Props) {
  const { width, height, seed } = props;
  const { colors } = useTheme();
  const long = Math.max(width, height);
  const lines = long * 1.3;
  const fuji = long * 0.62;
  return (
    <>
      <Cutout shape="rays" color={colors.near} size={lines} style={{ right: lines * -0.42, top: lines * -0.42, transform: [{ rotate: `${step(seed, 0, 51)}deg` }] }} />
      <Disc color={colors.background} size={long * 0.32} style={{ right: lines * 0.08 - long * 0.16, top: lines * 0.08 - long * 0.16 }} />
      <Wash style={{ position: 'absolute', left: width * 0.5 - fuji * 0.62, top: height * 0.8 - fuji * 0.6, transform: [{ translateX: step(seed, 4, width * 0.3) }] }}>
        <Cutout shape="fuji" color={colors.far} size={fuji} ratio={0.6} style={{ left: 0, top: 0 }} />
        <Cutout shape="fujiSnow" color={colors.background} size={fuji} ratio={0.6} style={{ left: 0, top: 0 }} />
      </Wash>
      <Cutout shape="cloud" color={colors.near} size={long * 0.26} ratio={0.5} style={{ left: long * -0.06, top: height * 0.62, transform: [{ translateX: step(seed, 8, width * 0.4) }] }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: height * 0.8, bottom: 0, backgroundColor: colors.far }} />
      <Cutout shape="gate" color={colors.near} size={long * 0.17} ratio={0.82} style={{ right: width * 0.08, top: height * 0.82 - long * 0.139 }} />
      <Drift {...props} shape="petal" room={150} grain={long * 0.022} windX={-22} windY={30} />
    </>
  );
}

/** Torn paper, printed dots and stickers. Each song shuffles them. */
function Collage({ width, height, seed }: Props) {
  const { colors } = useTheme();
  const long = Math.max(width, height);
  const tilt = (degrees: number, shift: number): ViewStyle => ({
    transform: [{ translateX: step(seed, shift, long * 0.06) }, { rotate: `${degrees + step(seed, shift + 4, 14)}deg` }],
  });
  return (
    <>
      <Cutout shape="paper" color={colors.near} size={long * 0.52} ratio={0.64} style={{ right: long * -0.12, top: long * -0.05, ...tilt(-14, 0) }} />
      <Cutout shape="halftone" color={colors.far} size={long * 0.26} style={{ left: long * -0.07, top: height * 0.24, ...tilt(12, 4) }} />
      <Cutout shape="star" color={colors.far} size={long * 0.12} style={{ right: width * 0.08, top: long * 0.05, ...tilt(8, 8) }} />
      <Cutout shape="paper" color={colors.far} size={long * 0.6} ratio={0.64} style={{ left: long * -0.16, top: height * 0.62, ...tilt(10, 12) }} />
      <Cutout shape="heart" color={colors.near} size={long * 0.15} style={{ left: width * 0.1, top: height * 0.67, ...tilt(-16, 16) }} />
      <Cutout shape="halftone" color={colors.near} size={long * 0.24} style={{ right: long * -0.06, top: height * 0.56, ...tilt(170, 20) }} />
      <Cutout shape="sun" color={colors.near} size={long * 0.1} style={{ right: width * 0.16, top: height * 0.44, ...tilt(0, 2) }} />
    </>
  );
}

/** A shape that glides to a new place and fades to a new color. */
function Wash({ color, style, children }: { color?: string; style: ViewStyle; children?: React.ReactNode }) {
  // Under another screen, moving it is work that nobody sees.
  const isFocused = useIsFocused();
  return (
    <Animated.View
      style={[
        style,
        {
          backgroundColor: color,
          transitionProperty: ['backgroundColor', 'transform'],
          transitionDuration: isFocused ? [DRIFT, TRAVEL] : 0,
          transitionTimingFunction: easeOut,
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
