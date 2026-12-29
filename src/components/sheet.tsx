import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/glass';
import { space, useTheme } from '@/theme';

/** What the screens that rise from the bottom sit on. */
export function Sheet({ children }: { children: React.ReactNode }) {
  const { radius } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ padding: space.sm, paddingBottom: insets.bottom + space.sm }}>
      <Glass thick cornerRadius={radius.deck} style={{ paddingTop: space.xl, paddingBottom: space.md }}>
        {children}
      </Glass>
    </View>
  );
}
