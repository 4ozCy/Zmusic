import { Host } from '@expo/ui';
import { Switch } from '@expo/ui/jetpack-compose';
import { View } from 'react-native';

import { ListRow } from '@/components/list-row';
import { useTheme } from '@/theme';

type Props = { title: string; detail?: string; value: boolean; onChange: (on: boolean) => void };

/** The whole row toggles, and TalkBack reads it as one switch. */
export function SwitchRow({ title, detail, value, onChange }: Props) {
  const { colors, isDark } = useTheme();
  return (
    <ListRow
      title={title}
      detail={detail}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      trailing={
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
          <Host matchContents colorScheme={isDark ? 'dark' : 'light'}>
            <Switch
              value={value}
              colors={{
                checkedTrackColor: colors.accent,
                checkedThumbColor: colors.onAccent,
                uncheckedTrackColor: colors.pressed,
                uncheckedThumbColor: colors.secondary,
                uncheckedBorderColor: colors.secondary,
              }}
            />
          </Host>
        </View>
      }
    />
  );
}
