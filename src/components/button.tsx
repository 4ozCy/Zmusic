import { ActivityIndicator } from 'react-native';

import { Glass } from '@/components/glass';
import { Icon, type IconName } from '@/components/icon';
import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { space, touch, useTheme } from '@/theme';

type Props = {
  title: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  loading?: boolean;
};

export function Button({ title, onPress, icon, variant = 'primary', disabled, loading }: Props) {
  const { colors, radius } = useTheme();
  const primary = variant === 'primary';
  const ink = primary ? 'onAccent' : 'text';
  const button = (
    <Press
      label={title}
      onPress={onPress}
      disabled={disabled || loading}
      state={{ busy: loading }}
      style={{
        minHeight: touch,
        paddingHorizontal: space.xl,
        paddingVertical: space.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        borderRadius: radius.full,
        backgroundColor: primary ? colors.accent : 'transparent',
      }}
    >
      {loading ? <ActivityIndicator color={colors[ink]} /> : icon && <Icon name={icon} size={22} color={ink} />}
      <Text variant="label" color={ink}>
        {title}
      </Text>
    </Press>
  );
  return primary ? button : <Glass cornerRadius={radius.full}>{button}</Glass>;
}
