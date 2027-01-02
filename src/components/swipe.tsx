import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';
import { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { settle } from '@/motion';
import { give, goes } from '@/utils/flick';

/** How far the finger moves before it's a drag. By then a record has felt whether the finger turns it. */
const SLOP = 18;

type Props = {
  /** Goes from 0 to 1 as the finger moves `reach` up (-1) or down (1). */
  pull: SharedValue<number>;
  way: 1 | -1;
  reach: number;
  onPull: () => void;
  /** Left out where a drag to the side does nothing. */
  song?: {
    id: string;
    /** How far the finger has it to the side. */
    x: SharedValue<number>;
    hasNext: boolean;
    /** To the next song (1) or back (-1). */
    onTurn: (by: 1 | -1) => void;
  };
  /** Whether the finger has it. It ends when everything is back in its place. */
  onHold?: (held: boolean) => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/** Drag it to the side for another song, or up or down to open or close the player. Each has a button too. */
export function Swipe({ pull, way, reach, onPull, song, onHold, style, children }: Props) {
  const x = song?.x;
  const hasNext = song?.hasNext ?? false;
  const width = useSharedValue(0);
  const from = useSharedValue({ x: 0, y: 0, carried: 0 });
  const sideways = useSharedValue(false);

  const hold = (held: boolean) => onHold?.(held);
  const turn = (by: 1 | -1) => {
    performAndroidHapticsAsync(AndroidHaptics.Gesture_End);
    song?.onTurn(by);
  };
  const finish = () => {
    performAndroidHapticsAsync(AndroidHaptics.Gesture_End);
    onPull();
  };

  const id = song?.id;
  useEffect(() => {
    // The next song starts in its place, while the last one is still on its way out.
    x?.set(0);
    hold(false);
    // Not for each new `hold`.
  }, [id, x]);

  const pan = usePanGesture({
    activeOffsetX: x && [-SLOP, SLOP],
    failOffsetX: x ? undefined : [-SLOP, SLOP],
    activeOffsetY: way * SLOP,
    onBegin: (event) => from.set({ x: event.x, y: event.y, carried: 0 }),
    onActivate: (event) => {
      const start = from.get();
      sideways.set(x !== undefined && Math.abs(event.x - start.x) > Math.abs(event.y - start.y));
      from.set({ ...start, carried: x?.get() ?? 0 });
      scheduleOnRN(hold, true);
    },
    onUpdate: (event) => {
      if (!sideways.get()) return pull.set(Math.min(1, Math.max(0, (way * event.translationY) / reach)));
      const to = from.get().carried + event.translationX;
      // After the last song it only gives a little.
      x?.set(to < 0 && !hasNext ? give(to, 60) : to);
    },
    onDeactivate: (event) => {
      const back = { duration: 400, dampingRatio: 0.8 };
      const home = (done?: boolean) => {
        'worklet';
        if (done) scheduleOnRN(hold, false);
      };
      if (!sideways.get()) {
        const speed = way * event.velocityY;
        if (!event.canceled && goes(pull.get() * reach, speed, reach)) scheduleOnRN(finish);
        else pull.set(withSpring(0, { ...back, velocity: speed / reach }, home));
        return;
      }
      if (!x) return;
      // By where it's going: a quick flick has hardly moved yet.
      const side = x.get() + event.velocityX / 2 < 0 ? -1 : 1;
      if (!event.canceled && (side > 0 || hasNext) && goes(side * x.get(), side * event.velocityX, width.get())) {
        scheduleOnRN(turn, side < 0 ? 1 : -1);
        // Going back can start the same song over, which then returns. Going on never does.
        const wait = side > 0 ? 300 : 1500;
        x.set(withSequence(withTiming(side * width.get(), { duration: 220, easing: settle }), withDelay(wait, withSpring(0, back, home))));
      } else {
        x.set(withSpring(0, { ...back, velocity: event.velocityX }, home));
      }
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} onLayout={(event) => width.set(event.nativeEvent.layout.width)} style={style}>
        {children}
      </View>
    </GestureDetector>
  );
}

type CarriedProps = {
  x: SharedValue<number>;
  /** How much of the way it goes along. */
  share?: number;
  /** The radius of something round, which rolls. */
  wheel?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/** Goes to the side with a `Swipe`. */
export function Carried({ x, share = 1, wheel, style, children }: CarriedProps) {
  const carry = useAnimatedStyle(() => {
    const to = x.get() * share;
    return { transform: [{ translateX: to }, { rotate: `${wheel ? to / wheel : 0}rad` }] };
  });
  return <Animated.View style={[style, carry]}>{children}</Animated.View>;
}

/** Gets out of the way as a `Swipe` closes the screen. */
export function Fade({ pull, style, children }: { pull: SharedValue<number>; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const fade = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - 2 * pull.get()),
    transform: [{ translateY: 140 * pull.get() }],
  }));
  return <Animated.View style={[style, fade]}>{children}</Animated.View>;
}
