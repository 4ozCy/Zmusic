import { FlatList, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { useEngine, type Track } from 'zmusic-engine';

import { AlbumCard } from '@/components/album-card';
import { Flight } from '@/components/flight';
import { Record } from '@/components/record';
import { Text } from '@/components/text';
import { Collection } from '@/screens/collection';
import { space } from '@/theme';
import { albums as albumCount, duration, songs } from '@/utils/format';
import { albumsOf } from '@/utils/library';

const SLEEVE = 148;

export function Artist({ name }: { name: string }) {
  const tracks = (useEngine('tracks') ?? []).filter((track) => track.artist === name);
  const albums = albumsOf(tracks);
  const length = tracks.reduce((sum, track) => sum + track.durationMs, 0);
  const facts = [songs(tracks.length), albums.length > 0 && albumCount(albums.length), duration(length)];
  return (
    <Collection
      title={name}
      colorsOf={name}
      tracks={tracks}
      hero={(scroll) => <BigRecord song={tracks[0]} scroll={scroll} />}
      detail={<Text variant="label">{facts.filter(Boolean).join(', ')}</Text>}
    >
      {albums.length > 0 && (
        <View style={{ gap: space.md, paddingTop: space.md, paddingBottom: space.lg }}>
          <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.edge }}>
            Albums
          </Text>
          <FlatList
            horizontal
            data={albums}
            keyExtractor={(album) => album.id}
            renderItem={({ item }) => <AlbumCard album={item} size={SLEEVE} />}
            initialNumToRender={3}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.edge, gap: space.xxxl }}
          />
        </View>
      )}
      <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.edge }}>
        Songs
      </Text>
    </Collection>
  );
}

/** It runs off the corner of the screen, and turns as you scroll. */
function BigRecord({ song, scroll }: { song: Track; scroll: SharedValue<number> }) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const size = Math.round(Math.min(width * 0.98, height * 0.8));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${reducedMotion ? 0 : scroll.get() * 0.25}deg` }] }));
  return (
    <View aria-hidden style={{ height: size * 0.86 }}>
      <View style={{ position: 'absolute', right: -size * 0.28, top: -size * 0.16 }}>
        <Flight>
          <Animated.View style={turn}>
            <Record song={song} size={size} spinning={false} />
          </Animated.View>
        </Flight>
      </View>
    </View>
  );
}
