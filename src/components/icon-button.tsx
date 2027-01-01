import type { AccessibilityState } from 'react-native';

import { Glass } from '@/components/glass';
import { Icon, type IconName } from '@/components/icon';
import { Kick, type Move } from '@/components/kick';
import { Press } from '@/components/press';
import { touch, useTheme, type ColorName } from '@/theme';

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
  /** How the icon moves when you press it. */
  kick?: Move;
};

export function IconButton({ icon, label, onPress, size = 24, color, state, lit, glass, kick }: Props) {
  const { colors, radius } = useTheme();
  const picture = <Icon name={icon} size={size} color={color} />;
  const button = (
    <Press
      label={label}
      onPress={onPress}
      state={state}
      style={{
        width: touch,
        height: touch,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.full,
        backgroundColor: lit ? colors.line : 'transparent',
      }}
    >
      {kick ? <Kick move={kick}>{picture}</Kick> : picture}
    </Press>
  );
  return glass ? <Glass cornerRadius={radius.full}>{button}</Glass> : button;
}
