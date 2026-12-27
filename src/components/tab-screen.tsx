import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Keeps content clear of the status bar. */
export function TabScreen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
      {children}
    </View>
  );
}
