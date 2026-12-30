import { View, type AccessibilityState, type GestureResponderEvent } from 'react-native';

import { Glass } from '@/components/glass';
import { Press } from '@/components/press';
import { space, touch, useTheme } from '@/theme';

/** The space between keys, and around them. */
const SEAM = 6;

type KeyProps = {
  label: string;
  onPress: (event: GestureResponderEvent) => void;
  state?: AccessibilityState;
  /** `solid` is for the one main key, `lit` for a setting that is on. */
  tone?: 'plain' | 'lit' | 'solid';
  /** Its share of the row. */
  flex?: number;
  height?: number;
  cornerRadius?: number;
  disabled?: boolean;
  children: React.ReactNode;
};

/** One key of a `Deck`. */
export function Key({ label, onPress, state, tone = 'plain', flex = 1, height = touch, cornerRadius, disabled, children }: KeyProps) {
  const { colors, radius } = useTheme();
  return (
    <View style={{ flex }}>
      <Press
        label={label}
        onPress={onPress}
        state={state}
        disabled={disabled}
        fill
        style={{
          minHeight: height,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.sm,
          padding: space.sm,
          borderRadius: cornerRadius ?? radius.key,
          backgroundColor: { plain: 'transparent', lit: colors.pressed, solid: colors.accent }[tone],
        }}
      >
        {children}
      </Press>
    </View>
  );
}

/** Rows of keys on one pane of glass. */
export function Deck({ children }: { children: React.ReactNode }) {
  const { radius } = useTheme();
  return (
    <Glass cornerRadius={radius.deck} style={{ gap: SEAM, padding: SEAM }}>
      {children}
    </Glass>
  );
}

export function KeyRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: SEAM }}>{children}</View>;
}
