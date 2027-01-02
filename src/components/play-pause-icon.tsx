import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { duration, easeOut } from '@/motion';
import type { ColorName } from '@/theme';

/** Shows what a tap does. The two icons trade places, so the change is easy to catch. */
export function PlayPauseIcon({ isPlaying, size, color }: { isPlaying: boolean; size: number; color: ColorName }) {
  const reducedMotion = useReducedMotion();
  return (
    <View style={{ width: size, height: size }}>
      {(['play', 'pause'] as const).map((name) => {
        const shown = (name === 'pause') === isPlaying;
        return (
          <Animated.View
            key={name}
            style={{
              position: 'absolute',
              opacity: shown ? 1 : 0,
              transform: [
                { scale: shown || reducedMotion ? 1 : 0.6 },
                // Both turn the same way: one leaves as the other comes in behind it.
                { rotate: shown || reducedMotion ? '0deg' : name === 'play' ? '-90deg' : '90deg' },
              ],
              transitionProperty: ['opacity', 'transform'],
              transitionDuration: duration.state,
              transitionTimingFunction: easeOut,
            }}
          >
            <Icon name={name} size={size} color={color} />
          </Animated.View>
        );
      })}
    </View>
  );
}
