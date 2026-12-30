import Constants from 'expo-constants';
import { router } from 'expo-router';
import { use } from 'react';
import { ActivityIndicator, ScrollView } from 'react-native';
import { engine, useEngine } from 'zmusic-engine';

import { useBottomSpace } from '@/components/docked';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { SwitchRow } from '@/components/switch-row';
import { Text } from '@/components/text';
import { useSeriousErrors } from '@/hooks/use-serious-errors';
import { LookContext, space, useTheme } from '@/theme';
import { songs } from '@/utils/format';
import { themes } from '@/utils/palette';

export function Settings() {
  const { colors, title } = useTheme();
  const volumeShortcuts = useEngine('volumeShortcuts');
  const equalizer = useEngine('equalizer');
  const scan = useEngine('scan');
  const tracks = useEngine('tracks');
  const update = useEngine('update');
  const hasErrors = useSeriousErrors();
  const chevron = <Icon name="chevronRight" color="secondary" />;
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: useBottomSpace() }}>
      {update && update.status !== 'idle' && (
        <ListRow
          title={`Update to ${update.version}`}
          detail={update.status === 'available' ? 'Ready to download' : undefined}
          color="accent"
          trailing={chevron}
          onPress={() => router.push('/update')}
        />
      )}
      <ListRow
        title="Look"
        detail={`${title}, ${themes[use(LookContext).theme].title.toLowerCase()}`}
        trailing={chevron}
        onPress={() => router.push('/look')}
      />
      <ListRow
        title="Equalizer"
        detail={equalizer?.enabled ? (equalizer.preset ?? 'Custom') : 'Off'}
        trailing={chevron}
        onPress={() => router.push('/equalizer')}
      />
      <ListRow
        title="Audio extraction"
        detail="Save the audio of a YouTube link to your library"
        trailing={chevron}
        onPress={() => router.push('/audio-extraction')}
      />
      <SwitchRow
        title="Bluetooth volume shortcuts"
        detail="Press volume up twice for the next song, down twice for the previous one, or up three times to play or pause."
        value={volumeShortcuts ?? false}
        onChange={(on) => engine.setVolumeShortcuts(on)}
      />
      <ListRow
        title="Scan for new music"
        detail={scan?.error ?? (scan?.scanning ? 'Scanning' : tracks && `${songs(tracks.length)} in your library`)}
        disabled={scan?.scanning}
        trailing={scan?.scanning && <ActivityIndicator color={colors.secondary} />}
        onPress={() => engine.rescan()}
      />
      <ListRow
        title="Bug log"
        detail={hasErrors ? 'New errors since you last looked' : 'What Zmusic wrote down when something failed'}
        color={hasErrors ? 'danger' : 'text'}
        trailing={chevron}
        onPress={() => router.push('/bug-log')}
      />
      <Text variant="small" color="secondary" selectable style={{ padding: space.edge }}>
        {`Zmusic ${Constants.expoConfig?.version ?? ''}`}
      </Text>
    </ScrollView>
  );
}
