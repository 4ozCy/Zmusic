import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { Text } from '@/components/text';
import { space, useTheme } from '@/theme';

/** Its width. */
export const RAIL = 28;

type Props = { letters: string[]; bottom: number; onLetter: (index: number) => void };

/**
 * Drag down the edge of the library to jump through the alphabet. For TalkBack it's a slider, one step
 * per letter.
 */
export function LetterRail({ letters, bottom, onLetter }: Props) {
  const { colors, radius } = useTheme();
  const height = useRef(1);
  const last = useRef(-1);
  const [held, setHeld] = useState<number | null>(null);
  const [stop, setStop] = useState(0);
  const step = (by: number) => {
    const index = Math.min(letters.length - 1, Math.max(0, stop + by));
    setStop(index);
    onLetter(index);
  };

  const move = (y: number) => {
    const index = Math.min(letters.length - 1, Math.max(0, Math.floor((y / height.current) * letters.length)));
    if (index === last.current) return;
    last.current = index;
    setHeld(index);
    onLetter(index);
    performAndroidHapticsAsync(AndroidHaptics.Segment_Frequent_Tick);
  };

  const pan = usePanGesture({
    // Jumping the list is JS work, so the gesture runs there too.
    runOnJS: true,
    minDistance: 0,
    onBegin: (event) => move(event.y),
    onUpdate: (event) => move(event.y),
    onFinalize: () => {
      last.current = -1;
      setHeld(null);
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        collapsable={false}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Jump to a letter"
        accessibilityValue={{ text: letters[Math.min(stop, letters.length - 1)] }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => step(nativeEvent.actionName === 'increment' ? 1 : -1)}
        onLayout={(event) => {
          height.current = event.nativeEvent.layout.height;
        }}
        style={{ width: RAIL, marginTop: space.sm, marginBottom: bottom }}
      >
        {letters.map((letter, i) => (
          <View key={letter} style={{ flex: 1, justifyContent: 'center', overflow: 'hidden' }}>
            <Text
              variant="tiny"
              color={i === held ? 'accent' : 'secondary'}
              allowFontScaling={false}
              style={{ textAlign: 'center' }}
            >
              {letter}
            </Text>
          </View>
        ))}
        {held !== null && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: 44,
              top: `${(held / letters.length) * 100}%`,
              width: 64,
              height: 64,
              marginTop: -space.xl,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.md,
              backgroundColor: colors.text,
            }}
          >
            <Text variant="title" color="background" allowFontScaling={false}>
              {letters[held]}
            </Text>
          </View>
        )}
      </View>
    </GestureDetector>
  );
}
