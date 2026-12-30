import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { landed } from '@/motion';

type Props = { order: number; style?: StyleProp<ViewStyle>; children: React.ReactNode };

/**
 * Brings the parts of a screen in one after the other as it opens. `entering` can't do this: on Android
 * it left views hidden when they mounted together with their screen.
 */
export function Rise({ order, style, children }: Props) {
  const away = useSharedValue(useReducedMotion() ? 0 : 1);
  useEffect(() => {
    away.set(withDelay(order * 60, withSpring(0, { duration: 620, dampingRatio: 0.78 })));
  }, [away, order]);
  const rise = useAnimatedStyle(() => ({
    opacity: 1 - Math.max(0, away.get()),
    // No scale: Android would draw the text again at each size.
    transform: [{ translateY: away.get() * 64 }],
    ...(away.get() === 0 && landed),
  }));
  return <Animated.View style={[style, rise]}>{children}</Animated.View>;
}
