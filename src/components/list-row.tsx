import { Pressable, View, type PressableProps } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { space, useTheme, type ColorName } from '@/theme';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  detail?: string;
  icon?: IconName;
  color?: ColorName;
  /** Drawn at the end of the row: a value, a switch or a chevron. */
  trailing?: React.ReactNode;
};

/** A row in Settings and in the sheets. */
export function ListRow({ title, detail, icon, color = 'text', trailing, ...props }: Props) {
  const { colors, radius } = useTheme();
  return (
    // The wrapper rounds off the ripple, which ignores the row's own corners.
    <View style={{ marginHorizontal: space.sm, borderRadius: radius.md, overflow: 'hidden' }}>
      <Pressable
        accessibilityRole="button"
        {...props}
        android_ripple={{ color: colors.ripple }}
        style={{
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.lg,
          paddingHorizontal: space.md,
          paddingVertical: space.md,
        }}
      >
        {icon && <Icon name={icon} color={color === 'text' ? 'secondary' : color} />}
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="label" color={color}>
            {title}
          </Text>
          {detail && (
            <Text variant="small" color="secondary">
              {detail}
            </Text>
          )}
        </View>
        {trailing}
      </Pressable>
    </View>
  );
}
