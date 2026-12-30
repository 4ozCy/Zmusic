import { router } from 'expo-router';
import { Alert, ToastAndroid, View } from 'react-native';
import { engine, useEngine } from 'zmusic-engine';

import { ListRow } from '@/components/list-row';
import { Sheet } from '@/components/sheet';
import { SwitchRow } from '@/components/switch-row';
import { Text } from '@/components/text';
import { useTracksById } from '@/hooks/use-tracks-by-id';
import { space } from '@/theme';
import { changeFile } from '@/utils/change-file';
import { clock } from '@/utils/format';
import { UNKNOWN_ALBUM } from '@/utils/library';

export function SongOptions({ id }: { id: string }) {
  const track = useTracksById().get(id);
  const player = useEngine('player');
  if (!track) {
    return (
      <Sheet>
        <Text color="secondary" style={{ padding: space.edge, paddingTop: 0 }}>
          That song is no longer in the library.
        </Text>
      </Sheet>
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
    <Sheet>
      <View style={{ paddingHorizontal: space.edge, paddingBottom: space.md, gap: 2 }}>
        <Text variant="title" accessibilityRole="header" numberOfLines={3}>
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
      <ListRow
        icon="artist"
        title="Go to artist"
        onPress={() => router.dismissTo({ pathname: '/artist/[name]', params: { name: track.artist } })}
      />
      {track.album !== UNKNOWN_ALBUM && (
        <ListRow
          icon="album"
          title="Go to album"
          onPress={() => router.dismissTo({ pathname: '/album/[id]', params: { id: track.albumId } })}
        />
      )}
      <SwitchRow
        icon="star"
        title="Laufey song"
        detail="Shows the badge and her name"
        value={track.laufey}
        onChange={(on) => engine.setLaufey(id, on)}
      />
      <ListRow icon="share" title="Share" onPress={run(() => engine.share(id))} />
      <ListRow
        icon="edit"
        title="Rename file"
        onPress={() => router.replace({ pathname: '/rename/[id]', params: { id } })}
      />
      <ListRow icon="delete" title="Delete file" color="danger" onPress={confirmDelete} />
    </Sheet>
  );
}
