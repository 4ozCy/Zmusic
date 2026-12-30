import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { settle } from '@/motion';
import { useTheme } from '@/theme';

type Props = {
  /** Where it starts. */
  x: number;
  y: number;
  color: string;
  /** It covers the screen: change what's under it now. */
  onCover: () => void;
  onGone: () => void;
};

/**
 * Spreads over the screen from a tap, then fades. A new look draws each screen again, which takes a
 * moment, and it does that under here.
 */
export function Curtain({ x, y, color, onCover, onGone }: Props) {
  const { width, height } = useWindowDimensions();
  const { radius } = useTheme();
  const [covered, setCovered] = useState(false);
  const grown = useSharedValue(0);
  const shown = useSharedValue(1);
  const reach = Math.hypot(width, height);

  useEffect(() => {
    const cover = () => {
      onCover();
      setCovered(true);
    };
    grown.set(withTiming(1, { duration: 420, easing: settle }, (done) => done && scheduleOnRN(cover)));
    // Only once: `onCover` and `onGone` change with each render of the parent.
  }, []);
  useEffect(() => {
    // After the new look has drawn.
    if (covered) shown.set(withTiming(0, { duration: 360 }, (done) => done && scheduleOnRN(onGone)));
  }, [covered]);

  const grow = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ scale: grown.get() }] }));
  return (
    // It takes the taps too, so nothing starts halfway through.
    <Animated.View aria-hidden style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: x - reach,
            top: y - reach,
            width: 2 * reach,
            height: 2 * reach,
            borderRadius: radius.full && reach,
            backgroundColor: color,
          },
          grow,
        ]}
      />
    </Animated.View>
  );
}
