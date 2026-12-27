import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Docked } from '@/components/docked';
import { IconButton } from '@/components/icon-button';
import { Text } from '@/components/text';
import { space } from '@/theme';

type Props = { title: string; dock?: React.ReactNode; children: React.ReactNode };

/** A screen on top of the tabs: the way back, a title, and whatever it's for. */
export function Page({ title, dock, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Docked dock={dock}>
      <View style={{ flex: 1, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md }}>
          <IconButton glass icon="back" label="Go back" onPress={() => router.back()} />
          <Text variant="title" accessibilityRole="header" numberOfLines={1} style={{ flex: 1 }}>
            {title}
          </Text>
        </View>
        {children}
      </View>
    </Docked>
  );
}
