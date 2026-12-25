import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MiniPlayer } from '@/components/mini-player';
import { useTheme } from '@/theme';

/** Keeps content clear of the status bar and holds the mini player above the tab bar. */
export function TabScreen({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View style={{ flex: 1 }}>{children}</View>
      {/* It rises when the first song starts, not each time a tab opens. */}
      <LayoutAnimationConfig skipEntering>
        <MiniPlayer />
      </LayoutAnimationConfig>
    </View>
  );
}
