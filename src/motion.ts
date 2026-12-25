import {
  cubicBezier,
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  LinearTransition,
  useReducedMotion,
} from 'react-native-reanimated';

// Fast at the start, so the app answers the finger at once, then a long settle.
const curve = [0.23, 1, 0.32, 1] as const;
export const easeOut = cubicBezier(...curve);
const settle = Easing.bezier(...curve);

const PRESS = 120;
const STATE = 200;
const MOVE = 320;
/** What arrives waits for what leaves, so two titles never sit on top of each other. */
const CLEAR = 80;
export const duration = { press: PRESS, state: STATE, move: MOVE } as const;

const moving = {
  appear: FadeIn.duration(STATE).easing(settle),
  leave: FadeOut.duration(CLEAR),
  riseIn: FadeInDown.duration(MOVE)
    .delay(CLEAR)
    .easing(settle)
    .withInitialValues({ opacity: 0, transform: [{ translateY: 28 }] }),
  dropIn: FadeInUp.duration(MOVE)
    .delay(CLEAR)
    .easing(settle)
    .withInitialValues({ opacity: 0, transform: [{ translateY: -28 }] }),
  /** Slides what stays on screen to its new place. */
  reflow: LinearTransition.duration(MOVE).easing(settle),
};
const still: Partial<typeof moving> = {};

/**
 * How views arrive, leave and make room. Empty when the phone asks for less motion: Reanimated 4.7 has
 * its own check for that, but on Android it left views hidden or in their old place.
 */
export function useMotion(): Partial<typeof moving> {
  return useReducedMotion() ? still : moving;
}
