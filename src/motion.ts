import {
  cubicBezier,
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useReducedMotion,
  withDelay,
  withSpring,
  withTiming,
  ZoomOut,
} from 'react-native-reanimated';

// Fast at the start, so the app answers the finger at once, then a long settle.
const curve = [0.23, 1, 0.32, 1] as const;
export const easeOut = cubicBezier(...curve);
/** For what crosses the screen. */
export const easeInOut = cubicBezier(0.77, 0, 0.175, 1);
/** Goes past its end and comes back. */
export const spring = cubicBezier(0.34, 1.7, 0.5, 1);
/** `easeOut` for `withTiming`. */
export const settle = Easing.bezier(...curve);

const PRESS = 120;
const STATE = 200;
const MOVE = 320;
const ROLL = 760;
/** What arrives waits for what leaves, so two titles never sit on top of each other. */
const CLEAR = 80;
export const duration = { press: PRESS, state: STATE, move: MOVE, arm: 620 } as const;

const moving = {
  appear: FadeIn.duration(STATE).easing(settle),
  leave: FadeOut.duration(CLEAR),
  /** Text comes from below (1) or above (-1). `step` staggers its lines. */
  arrive: (side: number, step = 0) =>
    FadeInDown.duration(MOVE + step * 60)
      .delay(CLEAR + step * 70)
      .easing(settle)
      .withInitialValues({ opacity: 0, transform: [{ translateY: side * (28 + step * 10) }] }),
  /** A word of a title swings in from below (1) or above (-1). `step` is its place in the title. */
  swing: (side: number, step: number) => () => {
    'worklet';
    const wait = CLEAR + step * 70;
    const swing = { duration: 640, dampingRatio: 0.55 };
    return {
      initialValues: { opacity: 0, transform: [{ translateY: side * 44 }, { rotate: `${side * 14}deg` }] },
      animations: {
        opacity: withDelay(wait, withTiming(1, { duration: STATE })),
        transform: [
          { translateY: withDelay(wait, withSpring(0, swing)) },
          { rotate: withDelay(wait, withSpring('0deg', swing)) },
        ],
      },
    };
  },
  /** A record rolls in from the right (1) or the left (-1). */
  rollIn: (side: number) => (values: { windowWidth: number }) => {
    'worklet';
    const timing = { duration: ROLL, easing: settle };
    return {
      initialValues: { transform: [{ translateX: side * values.windowWidth }, { rotate: `${side * 240}deg` }] },
      animations: {
        transform: [
          { translateX: withDelay(CLEAR, withTiming(0, timing)) },
          { rotate: withDelay(CLEAR, withTiming('0deg', timing)) },
        ],
      },
    };
  },
  shrink: ZoomOut.duration(260).easing(settle),
  /** Slides what stays on screen to its new place. */
  reflow: LinearTransition.duration(MOVE).easing(settle),
};
const still: Partial<typeof moving> = {};

/**
 * Add it to an animated style that moves buttons, once they're in place. While a style only moves and
 * fades, Reanimated leaves React Native's own layout as it was (see `package.json`), and a press checks
 * the finger against that layout. A size in the style updates it.
 */
export const landed = { minHeight: 0 };

/**
 * How views arrive, leave and make room. Empty when the phone asks for less motion: Reanimated 4.7 has
 * its own check for that, but on Android it left views hidden or in their old place.
 */
export function useMotion(): Partial<typeof moving> {
  return useReducedMotion() ? still : moving;
}
