import { Host } from '@expo/ui';
import { Switch } from '@expo/ui/jetpack-compose';
import { View } from 'react-native';

import type { IconName } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { useTheme } from '@/theme';

type Props = { icon?: IconName; title: string; detail?: string; value: boolean; onChange: (on: boolean) => void };

/** The whole row toggles, and TalkBack reads it as one switch. */
export function SwitchRow({ icon, title, detail, value, onChange }: Props) {
  return (
    <ListRow
      icon={icon}
      title={title}
      detail={detail}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      trailing={<SwitchLook value={value} />}
    />
  );
}

/** Only the look of a switch. What's around it takes the press and carries the label. */
export function SwitchLook({ value }: { value: boolean }) {
  const { colors, isDark } = useTheme();
  return (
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
  );
}
