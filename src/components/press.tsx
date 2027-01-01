import { useState } from 'react';
import {
  Pressable,
  type AccessibilityActionInfo,
  type AccessibilityState,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Presses } from '@/components/kick';
import { duration, easeOut, spring } from '@/motion';

type Props = {
  label: string;
  onPress: (event: GestureResponderEvent) => void;
  onLongPress?: () => void;
  /** What TalkBack offers for a gesture it can't make. */
  actions?: AccessibilityActionInfo[];
  onAction?: (name: string) => void;
  state?: AccessibilityState;
  disabled?: boolean;
  hitSlop?: number;
  /** Takes the full height of its parent, as keys in a row do. */
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/** A button that gives a little under the finger. List rows ripple instead. */
export function Press({ label, onPress, onLongPress, actions, onAction, state, disabled, hitSlop, fill, style, children }: Props) {
  const [pressed, setPressed] = useState(false);
  const [presses, setPresses] = useState(0);
  const reducedMotion = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ ...state, disabled }}
      accessibilityActions={actions}
      onAccessibilityAction={onAction && (({ nativeEvent }) => onAction(nativeEvent.actionName))}
      disabled={disabled}
      hitSlop={hitSlop}
      style={fill && { flexGrow: 1 }}
      onPress={(event) => {
        setPresses((count) => count + 1);
        onPress(event);
      }}
      onLongPress={onLongPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
    >
      <Animated.View
        style={[
          fill && { flexGrow: 1 },
          style,
          {
            opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
            transform: [{ scale: pressed && !reducedMotion ? 0.92 : 1 }],
            transitionProperty: ['transform', 'opacity', 'borderRadius', 'backgroundColor'],
            transitionDuration: [pressed ? duration.press : duration.move, duration.press, duration.state, duration.move],
            transitionTimingFunction: [pressed ? easeOut : spring, easeOut, easeOut, easeOut],
          },
        ]}
      >
        <Presses value={presses}>{children}</Presses>
      </Animated.View>
    </Pressable>
  );
}
