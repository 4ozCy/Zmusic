import { View, type AccessibilityState } from 'react-native';

import { Press } from '@/components/press';
import { radius, space, touch, useTheme } from '@/theme';

/** The space between keys. */
export const SEAM = 4;

type KeyProps = {
  label: string;
  onPress: () => void;
  state?: AccessibilityState;
  /** `solid` is for the one main key, `lit` for a setting that is on. */
  tone?: 'plain' | 'lit' | 'solid';
  /** Its share of the row. */
  flex?: number;
  height?: number;
  cornerRadius?: number;
  children: React.ReactNode;
};

/** One key of a `Deck`. */
export function Key({ label, onPress, state, tone = 'plain', flex = 1, height = touch, cornerRadius = radius.sm, children }: KeyProps) {
  const { colors } = useTheme();
  return (
    <View style={{ flex }}>
      <Press
        label={label}
        onPress={onPress}
        state={state}
        fill
        style={{
          minHeight: height,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.sm,
          padding: space.sm,
          borderRadius: cornerRadius,
          backgroundColor: { plain: colors.pressed, lit: colors.line, solid: colors.accent }[tone],
        }}
      >
        {children}
      </Press>
    </View>
  );
}

/** Rows of keys set close together, with round corners only on the outside. */
export function Deck({ children }: { children: React.ReactNode }) {
  return <View style={{ gap: SEAM, borderRadius: radius.lg, overflow: 'hidden' }}>{children}</View>;
}

export function KeyRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: SEAM }}>{children}</View>;
}
