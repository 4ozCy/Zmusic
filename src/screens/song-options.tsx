import { router } from 'expo-router';
import { Alert, ToastAndroid, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine } from 'zmusic-engine';

import { ListRow } from '@/components/list-row';
import { Text } from '@/components/text';
import { useTracksById } from '@/hooks/use-tracks-by-id';
import { space } from '@/theme';
import { changeFile } from '@/utils/change-file';
import { clock } from '@/utils/format';

export function SongOptions({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const track = useTracksById().get(id);
  const player = useEngine('player');
  if (!track) {
    return (
      <Text color="secondary" style={{ padding: space.xl, paddingBottom: insets.bottom + space.xl }}>
        That song is no longer in the library.
      </Text>
    );
  }

  const run = (action: () => void, notice?: string) => () => {
    action();
    if (notice) ToastAndroid.show(notice, ToastAndroid.SHORT);
    router.back();
  };

  const confirmDelete = () => {
    router.back();
    Alert.alert('Delete this song?', `This deletes “${track.title}” from your phone. You can’t undo it.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const result = await changeFile(() => engine.delete(id));
          if (result.status === 'cancelled') return;
          ToastAndroid.show(result.status === 'done' ? `Deleted “${track.title}”` : result.message, ToastAndroid.LONG);
        },
      },
    ]);
  };

  return (
    <View style={{ paddingTop: space.xl, paddingBottom: insets.bottom + space.sm }}>
      <View style={{ paddingHorizontal: space.edge, paddingBottom: space.md, gap: 2 }}>
        <Text variant="heading" accessibilityRole="header" numberOfLines={3}>
          {track.title}
        </Text>
        <Text color="secondary" numberOfLines={2}>
          {`${track.artist}, ${track.album}, ${clock(track.durationMs)}`}
        </Text>
      </View>
      {player?.id && (
        <>
          <ListRow
            icon="playNext"
            title="Play next"
            onPress={run(
              () => engine.playNext(id),
              // The player deals a new song into the shuffle, which can put it later.
              player.shuffle ? 'Added to the shuffled queue' : 'Plays next',
            )}
          />
          <ListRow icon="playLast" title="Add to queue" onPress={run(() => engine.addToQueue(id), 'Added to the queue')} />
        </>
      )}
      <ListRow icon="share" title="Share" onPress={run(() => engine.share(id))} />
      <ListRow
        icon="edit"
        title="Rename file"
        onPress={() => router.replace({ pathname: '/rename/[id]', params: { id } })}
      />
      <ListRow icon="delete" title="Delete file" color="danger" onPress={confirmDelete} />
    </View>
  );
}
