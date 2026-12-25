import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine } from 'zmusic-engine';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { space, useTheme } from '@/theme';

export function Update() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const update = useEngine('update');
  const gone = update?.status === 'idle';

  useEffect(() => {
    if (gone) router.back();
  }, [gone]);

  if (!update || update.status === 'idle') return null;

  const megabytes = Math.max(1, Math.round(update.sizeBytes / 1_000_000));
  const actions = { flexDirection: 'row', flexWrap: 'wrap', gap: space.md } as const;
  return (
    <View
      style={{ padding: space.edge, paddingTop: space.xl, paddingBottom: insets.bottom + space.edge, gap: space.lg }}
    >
      <Text variant="heading" accessibilityRole="header">
        {
          {
            available: `Zmusic ${update.version} is out`,
            downloading: 'Downloading the update',
            installing: 'Ready to install',
            failed: 'The update failed',
          }[update.status]
        }
      </Text>

      {update.status === 'available' && (
        <>
          <Text color="secondary">{`${megabytes} MB. Your music and settings stay as they are.`}</Text>
          {update.notes.trim() !== '' && (
            <ScrollView style={{ maxHeight: 220 }}>
              <Text>{update.notes.trim()}</Text>
            </ScrollView>
          )}
          {update.needsPermission && (
            <Text color="secondary">Android will ask you to let Zmusic install apps. Turn that on, then come back.</Text>
          )}
          <View style={actions}>
            <Button title="Update" onPress={() => engine.installUpdate()} />
            <Button title="Later" variant="secondary" onPress={() => engine.postponeUpdate()} />
          </View>
        </>
      )}

      {update.status === 'downloading' && (
        <>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(update.progress * 100) }}
            style={{ height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' }}
          >
            <View style={{ width: `${update.progress * 100}%`, height: 6, backgroundColor: colors.accent }} />
          </View>
          <Text color="secondary">
            {`${Math.round(update.progress * 100)}% of ${megabytes} MB`}
          </Text>
          <View style={actions}>
            <Button title="Cancel" variant="secondary" onPress={() => engine.cancelUpdate()} />
          </View>
        </>
      )}

      {update.status === 'installing' && (
        <Text color="secondary">Tap Update on Android’s screen. Zmusic closes while it installs, so open it again after.</Text>
      )}

      {update.status === 'failed' && (
        <>
          <Text color="secondary">{update.message}</Text>
          <View style={actions}>
            <Button title="Try again" onPress={() => engine.installUpdate()} />
            <Button title="Later" variant="secondary" onPress={() => engine.postponeUpdate()} />
          </View>
        </>
      )}
    </View>
  );
}
