import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/text';
import { space, useTheme, type ColorName } from '@/theme';
import { give } from '@/utils/flick';

type Props = {
  label: string;
  /** What TalkBack reads as the value. */
  valueText: string;
  left: string;
  right: string;
  /** How full it is, from 0 to 1. */
  share: number;
  /** Stops the finger can choose from. Left out for any place. */
  stops?: number;
  /** On a page that scrolls: waits to see whether the finger scrolls. */
  inScroll?: boolean;
  disabled?: boolean;
  onDrag: (share: number) => void;
  onRelease?: (share: number) => void;
  /** TalkBack's way to change it: up (1) or down (-1). */
  onNudge: (by: 1 | -1) => void;
};

/** A key that fills from the left. Drag it, or tap a place on it. It stretches when the finger goes past an end. */
export function FillKey({ label, valueText, left, right, share, stops, inScroll, disabled, onDrag, onRelease, onNudge }: Props) {
  const { colors, radius } = useTheme();
  const width = useSharedValue(0);
  const full = useSharedValue(share);
  const dragging = useSharedValue(false);
  /** How far the finger has pulled an end out, to the left (-) or the right. */
  const stretch = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (!dragging.get()) full.set(share);
  }, [share, dragging, full]);

  const follow = (x: number) => {
    'worklet';
    if (width.get() === 0) return;
    const place = Math.min(1, Math.max(0, x / width.get()));
    if (!reducedMotion) stretch.set(give(x - place * width.get(), 26));
    const next = stops ? Math.round(place * stops) / stops : place;
    if (next === full.get()) return;
    full.set(next);
    scheduleOnRN(onDrag, next);
  };
  const grab = (x: number) => {
    'worklet';
    dragging.set(true);
    follow(x);
  };
  const letGo = () => {
    'worklet';
    if (!dragging.get()) return;
    dragging.set(false);
    stretch.set(withSpring(0, { duration: 500, dampingRatio: 0.45 }));
    if (onRelease) scheduleOnRN(onRelease, full.get());
  };
  const pan = usePanGesture({
    enabled: !disabled,
    minDistance: inScroll ? undefined : 0,
    activeOffsetX: inScroll ? [-6, 6] : undefined,
    failOffsetY: inScroll ? [-12, 12] : undefined,
    onBegin: (event) => {
      if (!inScroll) grab(event.x);
    },
    onActivate: (event) => grab(event.x),
    onUpdate: (event) => follow(event.x),
    onFinalize: letGo,
  });
  const tap = useTapGesture({
    enabled: !disabled && inScroll,
    onActivate: (event) => {
      grab(event.x);
      letGo();
    },
  });

  // The fill slides in from the left and its text slides back, so it stays put and changes color at the edge.
  const fill = useAnimatedStyle(() => ({
    // Until the width is known it would show as full.
    opacity: width.get() > 0 ? 1 : 0,
    transform: [{ translateX: (full.get() - 1) * width.get() }],
  }));
  const pulled = useAnimatedStyle(() => {
    const by = Math.abs(stretch.get()) / Math.max(1, width.get());
    // The other end stays where it is, and it gets thinner as it gets longer.
    return { transform: [{ translateX: stretch.get() / 2 }, { scaleX: 1 + by }, { scaleY: 1 - 2 * by }] };
  });
  const hold = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - full.get()) * width.get() }] }));

  const words = (color: ColorName) => (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: space.edge,
        paddingVertical: space.sm,
      }}
    >
      <Text variant="key" color={color}>
        {left}
      </Text>
      <Text variant="key" color={color}>
        {right}
      </Text>
    </View>
  );

  return (
    <GestureDetector gesture={useExclusiveGestures(pan, tap)}>
      <View
        collapsable={false}
        accessible
        accessibilityRole={disabled ? 'progressbar' : 'adjustable'}
        accessibilityLabel={label}
        accessibilityValue={{ text: valueText }}
        accessibilityActions={disabled ? undefined : [{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => onNudge(nativeEvent.actionName === 'increment' ? 1 : -1)}
        onLayout={(event) => width.set(event.nativeEvent.layout.width)}
      >
        <Animated.View style={[{ minHeight: 52, borderRadius: radius.key, overflow: 'hidden', backgroundColor: colors.pressed }, pulled]}>
          {words('text')}
          <Animated.View
            style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: radius.key, backgroundColor: colors.accent }, fill]}
          >
            <Animated.View style={[{ flex: 1 }, hold]}>{words('onAccent')}</Animated.View>
          </Animated.View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
