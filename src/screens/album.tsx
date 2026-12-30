import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEngine, type Track } from 'zmusic-engine';

import { Flight } from '@/components/flight';
import { Icon } from '@/components/icon';
import { Jacket } from '@/components/jacket';
import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { Collection } from '@/screens/collection';
import { space } from '@/theme';
import { duration, songs } from '@/utils/format';
import { albumsOf, signature } from '@/utils/library';

/** How long the record waits for its sleeve to arrive. */
const LAND = 420;

export function Album({ id }: { id: string }) {
  const album = albumsOf((useEngine('tracks') ?? []).filter((track) => track.albumId === id))[0];
  const tracks = album?.tracks ?? [];
  const artist = album?.artist;
  const length = tracks.reduce((sum, track) => sum + track.durationMs, 0);
  return (
    <Collection
      title={album?.title ?? ''}
      colorsOf={tracks[0] ? signature(tracks[0]) : id}
      tracks={tracks}
      numbered
      hero={() => <Opening song={tracks[0]} />}
      detail={
        <View style={{ alignItems: 'flex-start', gap: space.xs }}>
          {artist ? (
            <Press
              label={`Go to ${artist}`}
              hitSlop={space.md}
              onPress={() => router.dismissTo({ pathname: '/artist/[name]', params: { name: artist } })}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
                {artist}
              </Text>
              <Icon name="chevronRight" />
            </Press>
          ) : (
            <Text variant="heading">Various artists</Text>
          )}
          <Text variant="label">{`${songs(tracks.length)}, ${duration(length)}`}</Text>
        </View>
      }
    />
  );
}

/** The sleeve lands, then the record slides out. */
function Opening({ song }: { song: Track }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOpen(true), LAND);
    return () => clearTimeout(timer);
  }, []);
  const size = Math.round(Math.min(width * 0.6, height * 0.5));
  return (
    <View aria-hidden style={{ paddingTop: insets.top + 80, paddingBottom: space.xl, paddingLeft: space.edge, alignItems: 'flex-start' }}>
      <Flight>
        <Jacket song={song} size={size} out={open ? 0.5 : 0.02} />
      </Flight>
    </View>
  );
}
