import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { GlassSource, useCurrentId } from 'zmusic-engine';

import { easeOut } from '@/motion';
import { useTheme } from '@/theme';
import { hash } from '@/utils/library';

const DRIFT = 700;
const TRAVEL = 1400;

/**
 * The background of each screen: two large discs in the colors of the artist that plays. Each song
 * sends them to a new place. Their sharp
 * edges are what you see bend under the glass.
 */
export function Aura() {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.max(width, height) * 0.6;
  const id = useCurrentId();
  const reducedMotion = useReducedMotion();
  const seed = id && !reducedMotion ? hash(id) : 0;
  /** One of five steps from 0 to `far`. */
  const step = (shift: number, far: number) => (((seed >>> shift) % 5) / 4) * far * size;
  return (
    <GlassSource pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View aria-hidden style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <Wash color={colors.background} style={StyleSheet.absoluteFill} />
        <Disc color={colors.near} size={size} style={{ top: size * -0.36, right: size * -0.3, transform: [{ translateX: step(0, -0.45) }, { translateY: step(4, 0.3) }] }} />
        <Disc color={colors.far} size={size * 0.8} style={{ bottom: size * -0.2, left: size * -0.22, transform: [{ translateX: step(8, 0.5) }, { translateY: step(12, -0.25) }] }} />
      </View>
    </GlassSource>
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
        // Away from the text's color in both themes, so it only adds contrast.
        experimental_backgroundImage: isDark
          ? 'linear-gradient(200deg, #00000000 30%, #00000073)'
          : 'linear-gradient(200deg, #FFFFFF00 30%, #FFFFFF80)',
        ...style,
      }}
    />
  );
}

function Wash({ color, style }: { color: string; style: ViewStyle }) {
  return (
    <Animated.View
      style={[
        style,
        {
          backgroundColor: color,
          transitionProperty: ['backgroundColor', 'transform'],
          transitionDuration: [DRIFT, TRAVEL],
          transitionTimingFunction: easeOut,
        },
      ]}
    />
  );
}
