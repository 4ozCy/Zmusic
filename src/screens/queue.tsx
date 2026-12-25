import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine } from 'zmusic-engine';

import { Empty } from '@/components/empty';
import { IconButton } from '@/components/icon-button';
import { SongLine, useSongRowHeight } from '@/components/song-row';
import { Text } from '@/components/text';
import { useTracksById } from '@/hooks/use-tracks-by-id';
import { space, useTheme } from '@/theme';
import { songs } from '@/utils/format';

export function Queue() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const height = useSongRowHeight();
  const player = useEngine('player');
  const tracks = useTracksById();
  const [ids, setIds] = useState<string[]>();

  const version = player?.queueVersion;
  useEffect(() => {
    let mounted = true;
    engine.getQueue().then((queue) => mounted && setIds(queue));
    return () => {
      mounted = false;
    };
  }, [version]);

  if (!player || !ids) return <ActivityIndicator color={colors.secondary} style={{ padding: space.xxxl }} />;
  if (ids.length === 0) return <Empty title="The queue is empty" body="Play a song and the ones after it line up here." />;

  return (
    <View style={{ flex: 1 }}>
      <Text color="secondary" style={{ paddingHorizontal: space.edge, paddingBottom: space.sm }}>
        {player.shuffle ? `${songs(ids.length)}. Shuffle is on, so the order you hear differs.` : songs(ids.length)}
      </Text>
      <FlatList
        data={ids}
        // A song can be in the queue twice, so its place is part of the key.
        keyExtractor={(id, i) => `${i}-${id}`}
        getItemLayout={(_, i) => ({ index: i, length: height, offset: i * height })}
        initialScrollIndex={Math.max(0, Math.min(player.index, ids.length - 1))}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.lg }}
        extraData={[player.index, tracks]}
        renderItem={({ item: id, index }) => {
          const track = tracks.get(id);
          const title = track?.title ?? 'Missing song';
          return (
            <SongLine
              title={title}
              artist={track?.artist ?? ''}
              isCurrent={index === player.index}
              onPress={() => engine.skipTo(index)}
            >
              <IconButton
                icon="close"
                label={`Remove ${title} from the queue`}
                color="secondary"
                size={20}
                onPress={() => engine.removeFromQueue(index, id)}
              />
            </SongLine>
          );
        }}
      />
    </View>
  );
}
