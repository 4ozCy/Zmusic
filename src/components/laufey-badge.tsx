import { useEffect } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { SceneryView, type Track } from 'zmusic-engine';

import { shapes } from '@/utils/shapes';

// Its own colors in each look, so you know it anywhere.
const WINE = '#6B1230';
const CREAM = '#FFF3E4';
const PINK = '#FF9DB8';

/** A bunny with a bow on a wine red seal, for songs by Laufey. Nothing for the rest. */
export function LaufeyBadge({ song, size, style }: { song: Pick<Track, 'laufey'>; size: number; style?: ViewStyle }) {
  if (!song.laufey) return null;
  const layer = (shape: string, fill: string, share: number, x = 0.5, y = 0.5) => (
    <SceneryView
      shape={shape}
      fill={fill}
      style={{ position: 'absolute', width: size * share, height: size * share, left: size * (x - share / 2), top: size * (y - share / 2) }}
    />
  );
  return (
    <View aria-hidden pointerEvents="none" style={[{ width: size, height: size, transform: [{ rotate: '10deg' }] }, style]}>
      {layer(shapes.seal, CREAM, 1)}
      {layer(shapes.seal, WINE, 0.88)}
      {layer(shapes.bunny, CREAM, 0.62, 0.5, 0.48)}
      {layer(shapes.bow, PINK, 0.3, 0.63, 0.44)}
    </View>
  );
}

/** The badge comes down on the page like a stamp. */
export function LaufeyStamp(props: { song: Pick<Track, 'laufey'>; size: number }) {
  const up = useSharedValue(useReducedMotion() ? 0 : 1);
  useEffect(() => {
    // After the title and the record.
    up.set(withDelay(650, withSpring(0, { duration: 520, dampingRatio: 0.45 })));
  }, [up]);
  const fall = useAnimatedStyle(() => ({
    opacity: Math.min(1, 2 * (1 - up.get())),
    transform: [{ rotate: `${up.get() * -50}deg` }, { scale: 1 + 2 * up.get() }],
  }));
  return (
    <Animated.View style={fall}>
      <LaufeyBadge {...props} />
    </Animated.View>
  );
}
