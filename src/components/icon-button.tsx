import type { AccessibilityState } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Press } from '@/components/press';
import { touch, type ColorName } from '@/theme';

type Props = {
  icon: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  color?: ColorName;
  state?: AccessibilityState;
};

export function IconButton({ icon, label, onPress, size = 24, color, state }: Props) {
  return (
    <Press
      label={label}
      onPress={onPress}
      state={state}
      style={{ width: touch, height: touch, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={icon} size={size} color={color} />
    </Press>
  );
}
