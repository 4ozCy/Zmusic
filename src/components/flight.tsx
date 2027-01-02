import { useLayoutEffect, useRef } from 'react';
import type { HostInstance } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

type Place = { x: number; y: number; width: number };
let start: Place | null = null;

/** Call as you leave a screen: the next `Flight` starts where `view` is now. */
export function takeOff(view: HostInstance | null) {
  view?.measureInWindow((x, y, width) => (start = { x, y, width }));
}

/**
 * Flies its child from the place in the last `takeOff` to its own, so a record in a bar grows into the
 * one on the next screen. `pull` takes it back there as it goes to 1.
 */
export function Flight({ pull, children }: { pull?: SharedValue<number>; children: React.ReactNode }) {
  const view = useRef<HostInstance>(null);
  const reducedMotion = useReducedMotion();
  const away = useSharedValue(1);
  const from = useSharedValue({ x: 0, y: 0, scale: 0.8 });
  useLayoutEffect(() => {
    if (reducedMotion) return away.set(0);
    view.current?.measureInWindow((x, y, width, height) => {
      if (start && width > 0) {
        from.set({
          x: start.x + start.width / 2 - x - width / 2,
          y: start.y + start.width / 2 - y - height / 2,
          scale: start.width / width,
        });
        start = null;
      }
      away.set(withSpring(0, { duration: 700, dampingRatio: 0.82 }));
    });
  }, [away, from, reducedMotion]);
  const fly = useAnimatedStyle(() => {
    const { x, y, scale } = from.get();
    const left = away.get() + (pull?.get() ?? 0);
    return {
      // Hidden until it knows where to start.
      opacity: away.get() === 1 ? 0 : 1,
      transform: [{ translateX: x * left }, { translateY: y * left }, { scale: 1 + (scale - 1) * left }],
    };
  });
  return (
    <Animated.View ref={view} collapsable={false} style={fly}>
      {children}
    </Animated.View>
  );
}
