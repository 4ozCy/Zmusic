import { useIsFocused } from 'expo-router';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { easeOut } from '@/motion';
import { useTheme } from '@/theme';
import type { StyleName } from '@/utils/look';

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
