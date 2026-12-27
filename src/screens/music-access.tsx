import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Aura } from '@/components/aura';
import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { space } from '@/theme';

/** The first screen, until the user lets Zmusic read their audio files. */
export function MusicAccess({ blocked, onAllow }: { blocked: boolean; onAllow: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <Aura />
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          gap: space.xxxl,
          paddingHorizontal: space.edge,
          paddingTop: insets.top + space.xxxl,
          paddingBottom: insets.bottom + space.xl,
        }}
      >
        <View style={{ gap: space.lg }}>
          <Text variant="display" accessibilityRole="header">
            Zmusic plays the songs on this phone
          </Text>
          <Text color="secondary">
            {blocked
              ? 'Android won’t ask again. Open the app settings, tap Permissions, and allow music and audio.'
              : 'Android will ask if Zmusic may read your music files. Your songs stay on the phone.'}
          </Text>
        </View>
        {blocked ? (
          <Button title="Open app settings" onPress={() => Linking.openSettings()} />
        ) : (
          <Button title="Allow access to music" onPress={onAllow} />
        )}
      </ScrollView>
    </View>
  );
}
