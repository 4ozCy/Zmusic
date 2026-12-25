import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useEngine } from 'zmusic-engine';

import { duration, easeOut } from '@/motion';
import { useTheme } from '@/theme';

/**
 * Marks the current song in a list. The bars rise while it plays and drop when it's paused. They don't
 * loop: Reanimated would commit a new view tree each frame for as long as the music plays.
 */
export function PlayingBars() {
  const { colors } = useTheme();
  const isPlaying = useEngine('player')?.isPlaying ?? false;
  const reducedMotion = useReducedMotion();
  return (
    <View aria-hidden style={{ height: 14, flexDirection: 'row', gap: 2 }}>
      {[0.55, 1, 0.7, 0.4].map((level) => (
        <Animated.View
          key={level}
          style={{
            width: 3,
            height: 14,
            borderRadius: 1.5,
            backgroundColor: colors.accent,
            transformOrigin: 'bottom',
            transform: [{ scaleY: isPlaying ? level : 0.25 }],
            transitionProperty: 'transform',
            transitionDuration: reducedMotion ? 0 : duration.state,
            transitionTimingFunction: easeOut,
          }}
        />
      ))}
    </View>
  );
}
