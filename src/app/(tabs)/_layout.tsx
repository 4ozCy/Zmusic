import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { useWindowDimensions, View } from 'react-native';

import { Docked } from '@/components/docked';
import { NowPlayingBar } from '@/components/now-playing-bar';
import { TabBar, tabs } from '@/components/tab-bar';
import { space } from '@/theme';

export default function TabsLayout() {
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  return (
    <Tabs>
      <Docked
        dock={
          // Side by side when the phone lies on its side, where height is short.
          <View style={{ flexDirection: landscape ? 'row' : 'column', gap: space.sm }}>
            <NowPlayingBar />
            <View style={{ flex: landscape ? 1 : undefined }}>
              <TabBar />
            </View>
          </View>
        }
      >
        {/* Detached, a tab goes blank before the next screen covers it. */}
        <TabSlot detachInactiveScreens={false} />
      </Docked>
      <TabList style={{ display: 'none' }}>
        {tabs.map(({ name, href }) => (
          <TabTrigger key={name} name={name} href={href} />
        ))}
      </TabList>
    </Tabs>
  );
}
