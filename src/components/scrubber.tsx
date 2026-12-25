import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { engine } from 'zmusic-engine';

import { Text } from '@/components/text';
import { radius, space, useTheme, type ColorName } from '@/theme';
import { clock } from '@/utils/format';

const STEP = 10_000;

type Props = { id: string; durationMs: number; isPlaying: boolean };

/** The top key of the player's deck. It fills as the song plays, and you drag it to seek. */
export function Scrubber({ id, durationMs, isPlaying }: Props) {
  const { colors } = useTheme();
  const [position, setPosition] = useState(0);
  /** Where the finger is. The song keeps playing from its old place until the finger lifts. */
  const [dragged, setDragged] = useState<number | null>(null);
  const [song, setSong] = useState(id);
  if (song !== id) {
    setSong(id);
    setPosition(0);
    setDragged(null);
  }

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    // Each read waits for the last one, so they can't pile up on a slow phone.
    const read = async () => {
      const ms = await engine.getPosition();
      if (!mounted) return;
      setPosition(ms);
      // Paused, the position only moves by a seek from outside (a headset, the notification).
      timer = setTimeout(read, isPlaying ? 500 : 1000);
    };
    read();
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [id, isPlaying]);

  const length = Math.max(durationMs, 1);
  const width = useSharedValue(0);
  const share = useSharedValue(0);
  const dragging = useSharedValue(false);
  useEffect(() => {
    if (!dragging.get()) share.set(Math.min(1, position / length));
  }, [position, length, dragging, share]);

  const seek = (ms: number) => {
    const target = Math.min(length, Math.max(0, ms));
    engine.seek(target);
    setPosition(target);
    setDragged(null);
  };

  const follow = (x: number) => {
    'worklet';
    if (width.get() === 0) return;
    share.set(Math.min(1, Math.max(0, x / width.get())));
    scheduleOnRN(setDragged, share.get() * length);
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (event) => {
      dragging.set(true);
      follow(event.x);
    },
    onUpdate: (event) => follow(event.x),
    onFinalize: () => {
      dragging.set(false);
      scheduleOnRN(seek, share.get() * length);
    },
  });

  // The fill slides in from the left and its times slide back, so they stay put and change color at its edge.
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: (share.get() - 1) * width.get() }] }));
  const hold = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - share.get()) * width.get() }] }));

  const shown = Math.min(dragged ?? position, durationMs);
  const times = (color: ColorName) => (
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
        {clock(shown)}
      </Text>
      <Text variant="key" color={color}>
        {clock(durationMs)}
      </Text>
    </View>
  );

  return (
    <GestureDetector gesture={pan}>
      <View
        collapsable={false}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Position in the song"
        accessibilityValue={{ text: `${clock(shown)} of ${clock(durationMs)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) =>
          seek(position + (nativeEvent.actionName === 'increment' ? STEP : -STEP))
        }
        onLayout={(event) => width.set(event.nativeEvent.layout.width)}
        style={{ minHeight: 52, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.pressed }}
      >
        {times('text')}
        <Animated.View
          style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: colors.accent }, fill]}
        >
          <Animated.View style={[{ flex: 1 }, hold]}>{times('onAccent')}</Animated.View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
