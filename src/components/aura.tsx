import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { GlassSource, useCurrentId } from 'zmusic-engine';

import { Backdrop, TRAVEL } from '@/components/backdrop';
import { settle } from '@/motion';
import { useTheme } from '@/theme';
import { hash } from '@/utils/library';

/**
 * The background of each screen. Each song moves its shapes, and a wave in the song's color runs across
 * from `source`.
 */
export function Aura({ source = 0.85 }: { /** Where the wave starts, as a share of the height. */ source?: number }) {
  const { colors, isDark } = useTheme();
  const { width, height } = useWindowDimensions();
  const id = useCurrentId();
  const reducedMotion = useReducedMotion();
  const isFocused = useIsFocused();
  const [wave, setWave] = useState({ id, count: 0 });
  // Not for the song that was loaded when the app opened, and not under another screen.
  if (id !== undefined && id !== wave.id) setWave({ id, count: wave.count + (wave.id && isFocused ? 1 : 0) });
  return (
    <GlassSource pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View aria-hidden style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <Backdrop width={width} height={height} seed={id && !reducedMotion ? hash(id) : 0} />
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

/** A circle, or a square in a style without round corners, that grows over the screen and fades. */
function Wave({ color, x, y, reach }: { color: string; x: number; y: number; reach: number }) {
  const { radius } = useTheme();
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
          borderRadius: radius.full && reach,
          backgroundColor: color,
        },
        grow,
      ]}
    />
  );
}
