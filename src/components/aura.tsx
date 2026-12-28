import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { GlassSource, useCurrentId } from 'zmusic-engine';

import { easeOut, settle } from '@/motion';
import { useTheme } from '@/theme';
import { hash } from '@/utils/library';

const DRIFT = 700;
const TRAVEL = 1000;

/**
 * The background of each screen: two large discs in the colors of the artist that plays. Each song
 * sends them to a new place, and a wave in its color runs across from `source`. Their sharp edges are
 * what you see bend under the glass.
 */
export function Aura({ source = 0.85 }: { /** Where the wave starts, as a share of the height. */ source?: number }) {
  const { colors, isDark } = useTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.max(width, height) * 0.6;
  const id = useCurrentId();
  const reducedMotion = useReducedMotion();
  const isFocused = useIsFocused();
  const seed = id && !reducedMotion ? hash(id) : 0;
  const [wave, setWave] = useState({ id, count: 0 });
  // Not for the song that was loaded when the app opened, and not under another screen.
  if (id !== undefined && id !== wave.id) setWave({ id, count: wave.count + (wave.id && isFocused ? 1 : 0) });
  /** One of five steps from 0 to `far`. */
  const step = (shift: number, far: number) => (((seed >>> shift) % 5) / 4) * far * size;
  return (
    <GlassSource pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View aria-hidden style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <Wash color={colors.background} style={StyleSheet.absoluteFill} />
        <Disc color={colors.near} size={size} style={{ top: size * -0.36, right: size * -0.3, transform: [{ translateX: step(0, -0.45) }, { translateY: step(4, 0.3) }] }} />
        <Disc color={colors.far} size={size * 0.8} style={{ bottom: size * -0.2, left: size * -0.22, transform: [{ translateX: step(8, 0.5) }, { translateY: step(12, -0.25) }] }} />
        {wave.count > 0 && !reducedMotion && (
          <Wave
            key={wave.count}
            color={isDark ? colors.accent : colors.far}
            x={width / 2}
            y={height * source}
            reach={Math.hypot(width, height)}
          />
        )}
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
    />
  );
}

/** A circle that grows over the screen and fades. */
function Wave({ color, x, y, reach }: { color: string; x: number; y: number; reach: number }) {
  const grown = useSharedValue(0);
  useEffect(() => {
    grown.set(withTiming(1, { duration: TRAVEL, easing: settle }));
  }, [grown]);
  const grow = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - grown.get()), transform: [{ scale: grown.get() }] }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: x - reach,
          top: y - reach,
          width: 2 * reach,
          height: 2 * reach,
          borderRadius: reach,
          backgroundColor: color,
        },
        grow,
      ]}
    />
  );
}
