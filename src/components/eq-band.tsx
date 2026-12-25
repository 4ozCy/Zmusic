import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/text';
import { radius, space, useTheme } from '@/theme';
import { decibels, signed } from '@/utils/format';

const LIMIT = 12;
const TRACK = 200;
const HANDLE = 12;
/** Pixels per dB. The handle stays inside the track at both ends. */
const SCALE = (TRACK - HANDLE) / (2 * LIMIT);

type Props = { frequency: string; db: number; onChange: (db: number) => void };

/** One frequency of the equalizer: drag up to boost, down to cut. */
export function EqBand({ frequency, db, onChange }: Props) {
  const { colors } = useTheme();
  const level = useSharedValue(db);
  const start = useSharedValue(db);
  const dragging = useSharedValue(false);

  // A preset or a reset moves the handle. During a drag the finger does.
  useEffect(() => {
    if (!dragging.get()) level.set(withTiming(db, { duration: 150 }));
  }, [db, dragging, level]);

  const step = (value: number) => {
    onChange(value);
    performAndroidHapticsAsync(value === 0 ? AndroidHaptics.Segment_Tick : AndroidHaptics.Segment_Frequent_Tick);
  };

  const pan = usePanGesture({
    // Small enough to win over the page's own scrolling, large enough to ignore a tap.
    activeOffsetY: [-4, 4],
    failOffsetX: [-24, 24],
    onActivate: () => {
      dragging.set(true);
      start.set(db);
    },
    onUpdate: (event) => {
      const raw = start.get() - event.translationY / SCALE;
      const next = Math.min(LIMIT, Math.max(-LIMIT, Math.round(raw * 2) / 2));
      if (next === level.get()) return;
      level.set(next);
      scheduleOnRN(step, next);
    },
    onFinalize: () => dragging.set(false),
  });

  const handle = useAnimatedStyle(() => ({ transform: [{ translateY: -level.get() * SCALE }] }));
  // Absolute and empty, so changing its height lays out nothing else.
  const fill = useAnimatedStyle(() => ({
    height: Math.abs(level.get()) * SCALE,
    transform: [{ translateY: level.get() > 0 ? -level.get() * SCALE : 0 }],
  }));

  const nudge = (by: number) => onChange(Math.min(LIMIT, Math.max(-LIMIT, db + by)));
  const hertz = frequency.endsWith('k') ? `${frequency.slice(0, -1)} kilohertz` : `${frequency} hertz`;

  return (
    <GestureDetector gesture={pan}>
      <View
        collapsable={false}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={hertz}
        accessibilityValue={{ text: decibels(db) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => nudge(nativeEvent.actionName === 'increment' ? 1 : -1)}
        style={{ flex: 1, alignItems: 'center', gap: space.sm }}
      >
        <Text variant="tiny" allowFontScaling={false}>
          {signed(db)}
        </Text>
        <View style={{ height: TRACK, width: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: 4, height: TRACK, borderRadius: 2, backgroundColor: colors.line }} />
          <Animated.View
            style={[{ position: 'absolute', top: TRACK / 2, width: 4, backgroundColor: colors.accent }, fill]}
          />
          <Animated.View
            style={[{ width: 24, height: HANDLE, borderRadius: radius.full, backgroundColor: colors.accent }, handle]}
          />
        </View>
        <Text variant="tiny" color="secondary" allowFontScaling={false}>
          {frequency}
        </Text>
      </View>
    </GestureDetector>
  );
}
