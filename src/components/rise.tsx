import { useEffect, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { landed } from '@/motion';

type Props = {
  order: number;
  /** Comes in from the left (-1) or the right (1), not from below. */
  side?: number;
  /** In its place from the start. */
  still?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/**
 * Brings the parts of a screen in one after the other as it opens. `entering` can't do this: on Android
 * it left views hidden when they mounted together with their screen.
 */
export function Rise({ order, side, still, style, children }: Props) {
  const away = useSharedValue(useReducedMotion() || still ? 0 : 1);
  useEffect(() => {
    if (away.get() > 0) away.set(withDelay(order * 60, withSpring(0, { duration: 620, dampingRatio: 0.78 })));
  }, [away, order]);
  const rise = useAnimatedStyle(() => ({
    opacity: 1 - Math.max(0, away.get()),
    // No scale: Android would draw the text again at each size.
    transform: [side ? { translateX: side * away.get() * 160 } : { translateY: away.get() * 64 }],
    ...(away.get() === 0 && landed),
  }));
  return <Animated.View style={[style, rise]}>{children}</Animated.View>;
}

/** The rows of a list that rise as it opens. */
const FIRST = 9;

/** Tells which rows of a list stay still: those below the first ones, and all that mount later, as you scroll. */
export function useStillRows(): (index: number) => boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOpen(true), 1000);
    return () => clearTimeout(timer);
  }, []);
  return (index) => open || index >= FIRST;
}
