import { useState } from 'react';
import { Pressable, type AccessibilityState, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { duration, easeOut } from '@/motion';

type Props = {
  label: string;
  onPress: () => void;
  state?: AccessibilityState;
  disabled?: boolean;
  hitSlop?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/** A button that gives a little under the finger. List rows ripple instead. */
export function Press({ label, onPress, state, disabled, hitSlop, style, children }: Props) {
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ ...state, disabled }}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
    >
      <Animated.View
        style={[
          style,
          {
            opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
            transform: [{ scale: pressed && !reducedMotion ? 0.97 : 1 }],
            transitionProperty: ['transform', 'opacity', 'borderRadius'],
            transitionDuration: [duration.press, duration.press, duration.state],
            transitionTimingFunction: easeOut,
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}
