import { router } from 'expo-router';
import { useRef } from 'react';
import { View, type HostInstance } from 'react-native';
import { useCurrentId } from 'zmusic-engine';

import { takeOff } from '@/components/flight';
import { Jacket } from '@/components/jacket';
import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { space } from '@/theme';
import { songs } from '@/utils/format';
import type { Album } from '@/utils/library';

/** An album in its sleeve. The record slides out when a song from it plays. Tap it and the sleeve flies to the album. */
export function AlbumCard({ album, size }: { album: Album; size: number }) {
  const current = useCurrentId();
  const isCurrent = album.tracks.some((track) => track.id === current);
  const sleeve = useRef<HostInstance>(null);
  const detail = album.artist ?? 'Various artists';
  return (
    <Press
      label={`${album.title}, ${detail}, ${songs(album.tracks.length)}`}
      state={{ selected: isCurrent }}
      onPress={() => {
        takeOff(sleeve.current);
        router.push({ pathname: '/album/[id]', params: { id: album.id } });
      }}
      style={{ gap: space.sm }}
    >
      <View ref={sleeve} collapsable={false} style={{ width: size }}>
        <Jacket song={album.tracks[0]} size={size} out={isCurrent ? 0.3 : undefined} />
      </View>
      <View style={{ width: size }}>
        <Text variant="label" numberOfLines={1}>
          {album.title}
        </Text>
        <Text variant="small" color="secondary" numberOfLines={1}>
          {detail}
        </Text>
      </View>
    </Press>
  );
}
