import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Docked } from '@/components/docked';
import { IconButton } from '@/components/icon-button';
import { Text } from '@/components/text';
import { space } from '@/theme';

type Props = {
  title: string;
  /** A small line above the title. */
  over?: string;
  /** At the right of the title. */
  trailing?: React.ReactNode;
  /** No glass, for a page that moves all the time: a pane blurs again in each frame that something moves. */
  still?: boolean;
  dock?: React.ReactNode;
  children: React.ReactNode;
};

/** A screen on top of the tabs: the way back, a title, and whatever it's for. */
export function Page({ title, over, trailing, still, dock, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Docked dock={dock}>
      <View style={{ flex: 1, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md }}>
          <IconButton glass={!still} lit={still} icon="back" label="Go back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}>
            {over && (
              <Text variant="small" color="secondary">
                {over}
              </Text>
            )}
            <Text variant="title" accessibilityRole="header" numberOfLines={1}>
              {title}
            </Text>
          </View>
          {trailing}
        </View>
        {children}
      </View>
    </Docked>
  );
}
