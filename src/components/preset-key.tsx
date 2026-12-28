import { View } from 'react-native';

import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { radius, space, useTheme } from '@/theme';

/** The room a preset's curve needs: the built-in ones go from -2 to +5.5 dB. */
const LOW = -4;
const HIGH = 6;
const PICTURE = 34;

export const PRESET_WIDTH = 100;

type Props = { title: string; gainsDb: number[]; selected: boolean; onPress: () => void };

/** A preset, with a small picture of what it does to the ten bands. */
export function PresetKey({ title, gainsDb, selected, onPress }: Props) {
  const { colors } = useTheme();
  const ink = selected ? 'onAccent' : 'text';
  return (
    <Press
      label={title}
      onPress={onPress}
      state={{ selected }}
      style={{
        width: PRESET_WIDTH,
        alignItems: 'center',
        gap: space.sm,
        paddingTop: space.md,
        paddingBottom: space.sm,
        borderRadius: radius.md,
        backgroundColor: selected ? colors.accent : colors.pressed,
      }}
    >
      <View style={{ height: PICTURE, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
        {gainsDb.map((db, band) => (
          <View
            key={band}
            style={{ width: 5, height: ((db - LOW) / (HIGH - LOW)) * PICTURE, borderRadius: 2, backgroundColor: colors[ink] }}
          />
        ))}
      </View>
      <Text variant="key" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: 18, lineHeight: 22 }}>
        {title}
      </Text>
    </Press>
  );
}
