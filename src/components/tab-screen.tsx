import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { landed } from '@/motion';

const RISE = 36;

/** Keeps content clear of the status bar. It rises into place each time you open the tab. */
export function TabScreen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const y = useSharedValue(0);
  useFocusEffect(
    useCallback(() => {
      if (reducedMotion) return;
      y.set(RISE);
      y.set(withSpring(0, { duration: 460, dampingRatio: 0.8 }));
    }, [reducedMotion, y]),
  );
  const rise = useAnimatedStyle(() => ({
    opacity: Math.min(1, 1 - y.get() / RISE + 0.15),
    transform: [{ translateY: y.get() }],
    ...(y.get() === 0 && landed),
  }));
  return (
    <Animated.View
      style={[{ flex: 1, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }, rise]}
    >
      {children}
    </Animated.View>
  );
}
