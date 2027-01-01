import { createContext, use, useEffect, useRef } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { settle } from '@/motion';

/** How often the button around it was pressed. `Press` counts. */
export const Presses = createContext(0);

/** `next` and `back` shoot out of one side and come in from the other. */
export type Move = 'next' | 'back' | 'spin' | 'flip';

const DASH = 44;

/** Moves an icon once for each press of its button. */
export function Kick({ move, children }: { move: Move; children: React.ReactNode }) {
  const presses = use(Presses);
  const seen = useRef(presses);
  const reducedMotion = useReducedMotion();
  const at = useSharedValue(1);
  useEffect(() => {
    if (seen.current === presses) return;
    seen.current = presses;
    if (reducedMotion) return;
    at.set(0);
    at.set(withTiming(1, { duration: move === 'next' || move === 'back' ? 460 : 700, easing: settle }));
  }, [presses, reducedMotion, move, at]);
  const go = useAnimatedStyle(() => {
    const t = at.get();
    if (move === 'spin') return { transform: [{ rotate: `${(t - 1) * 360}deg` }] };
    if (move === 'flip') return { transform: [{ perspective: 300 }, { rotateX: `${(t - 1) * 360}deg` }] };
    const side = move === 'next' ? 1 : -1;
    const x = t < 0.5 ? t * 2 : (t - 1) * 2;
    return { opacity: 1 - Math.abs(x), transform: [{ translateX: side * x * DASH }] };
  });
  return <Animated.View style={go}>{children}</Animated.View>;
}
