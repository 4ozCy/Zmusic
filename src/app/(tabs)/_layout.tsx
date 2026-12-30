import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';

import { Docked } from '@/components/docked';
import { TabDock, tabs } from '@/components/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs>
      <Docked dock={<TabDock />}>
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
