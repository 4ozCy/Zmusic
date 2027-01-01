import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, useWindowDimensions, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine, type Track } from 'zmusic-engine';

import { AlbumCard } from '@/components/album-card';
import { ArtistCard } from '@/components/artist-card';
import { Chip } from '@/components/chip';
import { useBottomSpace } from '@/components/docked';
import { Empty } from '@/components/empty';
import { Deck, Key, KeyRow } from '@/components/key';
import { NoMusic } from '@/components/no-music';
import { Rise, useStillRows } from '@/components/rise';
import { SongWall } from '@/components/song-wall';
import { TabScreen } from '@/components/tab-screen';
import { Text } from '@/components/text';
import { useMotion } from '@/motion';
import { space, useTheme } from '@/theme';
import { albumsOf, artistsOf, byName, fromAToZ, inOrder } from '@/utils/library';

const views = ['Songs', 'Albums', 'Artists'] as const;

/** The ids in the order you dragged them into, or null for A to Z. */
function savedOrder(): string[] | null {
  const { order } = engine.getLook();
  return typeof order === 'string' && order ? order.split(',') : null;
}

export function Library() {
  const { colors } = useTheme();
  const { appear } = useMotion();
  const tracks = useEngine('tracks');
  const [view, setView] = useState<(typeof views)[number]>('Songs');
  const [order, setOrder] = useState(savedOrder);
  const sort = (ids: string[] | null) => {
    setOrder(ids);
    engine.setLook({ order: ids?.join(',') ?? '' });
  };
  const sortFromAToZ = () =>
    Alert.alert('Sort from A to Z?', 'This clears the order you made.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sort', onPress: () => sort(null) },
    ]);
  const { width, height } = useWindowDimensions();
  // On its side a phone has no height to spare, so the title and the keys share a line.
  const wide = width > height;

  return (
    <TabScreen>
      <View style={wide && { flexDirection: 'row', alignItems: 'center' }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.lg,
            paddingHorizontal: space.edge,
            paddingTop: wide ? 0 : space.xl,
          }}
        >
          <Text variant="display" accessibilityRole="header">
            Library
          </Text>
          {view === 'Songs' && tracks && tracks.length > 1 && (
            <View style={{ flexGrow: 1, flexShrink: 1, alignItems: 'flex-end' }}>
              {order ? (
                <Chip title="A to Z" onPress={sortFromAToZ} />
              ) : (
                <Text variant="small" color="secondary" style={{ textAlign: 'right' }}>
                  Hold and drag to move
                </Text>
              )}
            </View>
          )}
        </View>
        {tracks && tracks.length > 0 && (
          <View style={{ flex: wide ? 1 : undefined, paddingHorizontal: space.md, paddingVertical: space.sm }}>
            <Deck>
              <KeyRow>
                {views.map((name) => (
                  <Key
                    key={name}
                    label={name}
                    state={{ selected: name === view }}
                    tone={name === view ? 'solid' : 'plain'}
                    onPress={() => setView(name)}
                  >
                    <Text variant="key" maxFontSizeMultiplier={1.3} color={name === view ? 'onAccent' : 'text'}>
                      {name}
                    </Text>
                  </Key>
                ))}
              </KeyRow>
            </Deck>
          </View>
        )}
      </View>
      {!tracks ? (
        <ActivityIndicator color={colors.secondary} style={{ padding: space.xxxl }} />
      ) : tracks.length === 0 ? (
        <NoMusic />
      ) : (
        <LayoutAnimationConfig skipEntering>
          <Animated.View key={view} entering={appear} style={{ flex: 1 }}>
            {view === 'Songs' && (
              <SongWall songs={order ? inOrder(tracks, order) : fromAToZ(tracks)} lettered={!order} onOrder={sort} />
            )}
            {view === 'Albums' && <Albums tracks={tracks} />}
            {view === 'Artists' && <Artists tracks={tracks} />}
          </Animated.View>
        </LayoutAnimationConfig>
      )}
    </TabScreen>
  );
}

/** The width inside the screen's edges. */
function useRoom(edge: number): number {
  const insets = useSafeAreaInsets();
  return useWindowDimensions().width - insets.left - insets.right - 2 * edge;
}

function Albums({ tracks }: { tracks: Track[] }) {
  const room = useRoom(space.edge);
  const still = useStillRows();
  const columns = Math.max(2, Math.floor(room / 190));
  const cell = room / columns;
  return (
    <FlatList
      // A list can't change its number of columns.
      key={columns}
      data={albumsOf(tracks)}
      numColumns={columns}
      keyExtractor={(album) => album.id}
      renderItem={({ item, index }) => (
        <Rise order={index} still={still(index)} style={{ width: cell }}>
          <AlbumCard album={item} size={Math.round(cell * 0.82)} />
        </Rise>
      )}
      initialNumToRender={6}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: space.edge, paddingBottom: useBottomSpace() }}
      columnWrapperStyle={{ paddingBottom: space.xl }}
      ListEmptyComponent={<Empty title="No albums" body="Your files don’t name any." />}
    />
  );
}

const POSTER = 124;

function Artists({ tracks }: { tracks: Track[] }) {
  const room = useRoom(space.md);
  const still = useStillRows();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.y));
  return (
    <Animated.FlatList
      data={byName(artistsOf(tracks), (artist) => artist.name)}
      keyExtractor={(artist) => artist.name}
      getItemLayout={(_, index) => ({ index, length: POSTER + space.sm, offset: (POSTER + space.sm) * index })}
      renderItem={({ item, index }) => (
        <Rise order={index} still={still(index)} side={index % 2 ? 1 : -1} style={{ height: POSTER + space.sm }}>
          <ArtistCard artist={item} width={room} height={POSTER} scroll={scroll} />
        </Rise>
      )}
      onScroll={onScroll}
      scrollEventThrottle={16}
      initialNumToRender={6}
      windowSize={5}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: space.md, paddingBottom: useBottomSpace() }}
      ListEmptyComponent={<Empty title="No artists" body="Your files don’t name any." />}
    />
  );
}
