import type { AccessibilityState } from 'react-native';

import { Glass } from '@/components/glass';
import { Icon, type IconName } from '@/components/icon';
import { Press } from '@/components/press';
import { radius, touch, useTheme, type ColorName } from '@/theme';

type Props = {
  icon: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  color?: ColorName;
  state?: AccessibilityState;
  /** Marks a setting that is on. */
  lit?: boolean;
  /** Puts it on a glass disc of its own. */
  glass?: boolean;
  disabled?: boolean;
};

export function IconButton({ icon, label, onPress, size = 24, color, state, lit, glass, disabled }: Props) {
  const { colors } = useTheme();
  const button = (
    <Press
      label={label}
      onPress={onPress}
      state={state}
      disabled={disabled}
      style={{
        width: touch,
        height: touch,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.full,
        backgroundColor: lit ? colors.line : 'transparent',
      }}
    >
      <Icon name={icon} size={size} color={color} />
    </Press>
  );
  return glass ? <Glass cornerRadius={touch / 2}>{button}</Glass> : button;
}
