import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { radius, space, useTheme } from '@/theme';

export function Chip({ title, selected, onPress }: { title: string; selected?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Press
      label={title}
      onPress={onPress}
      state={selected === undefined ? undefined : { selected }}
      hitSlop={space.xs}
      style={{
        minHeight: 40,
        justifyContent: 'center',
        paddingHorizontal: space.lg,
        borderRadius: radius.full,
        backgroundColor: selected ? colors.text : colors.pressed,
      }}
    >
      <Text variant="small" color={selected ? 'background' : 'text'} style={{ fontWeight: '600' }}>
        {title}
      </Text>
    </Press>
  );
}
