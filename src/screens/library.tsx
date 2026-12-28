import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, useWindowDimensions, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine, type Track } from 'zmusic-engine';

import { AlbumCard } from '@/components/album-card';
import { ArtistCard } from '@/components/artist-card';
import { useBottomSpace } from '@/components/docked';
import { Empty } from '@/components/empty';
import { Deck, Key, KeyRow } from '@/components/key';
import { LetterRail } from '@/components/letter-rail';
import { NoMusic } from '@/components/no-music';
import { SongRow, useSongRowHeight } from '@/components/song-row';
import { TabScreen } from '@/components/tab-screen';
import { Text } from '@/components/text';
import { useMotion } from '@/motion';
import { space, type, useTheme } from '@/theme';
import { albumsOf, artistsOf, byName, groupByLetter, type LibraryRow } from '@/utils/library';

const views = { Songs, Albums, Artists };
type ViewName = keyof typeof views;

export function Library() {
  const { colors } = useTheme();
  const { appear } = useMotion();
  const tracks = useEngine('tracks');
  const [view, setView] = useState<ViewName>('Songs');
  const Shown = views[view];
  const { width, height } = useWindowDimensions();
  // On its side a phone has no height to spare, so the title and the keys share a line.
  const wide = width > height;

  return (
    <TabScreen>
      <View style={wide && { flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ paddingHorizontal: space.edge, paddingTop: wide ? 0 : space.xl }}>
          <Text variant="display" accessibilityRole="header">
            Library
          </Text>
        </View>
        {tracks && tracks.length > 0 && (
          <View style={{ flex: wide ? 1 : undefined, paddingHorizontal: space.md, paddingVertical: space.sm }}>
            <Deck>
              <KeyRow>
                {(Object.keys(views) as ViewName[]).map((name) => (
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
            <Shown tracks={tracks} />
          </Animated.View>
        </LayoutAnimationConfig>
      )}
    </TabScreen>
  );
}

function Songs({ tracks }: { tracks: Track[] }) {
  const { fontScale } = useWindowDimensions();
  const bottom = useBottomSpace();
  const list = useRef<FlatList<LibraryRow>>(null);
  const { rows, ordered, starts } = groupByLetter(tracks);
  const ids = ordered.map((track) => track.id);

  // Every height is known up front, so a jump to a letter lands in one step in a list of thousands.
  const songHeight = useSongRowHeight();
  const letterHeight = Math.ceil(type.title.lineHeight * fontScale) + space.xl;
  const heights = rows.map((row) => (row.kind === 'letter' ? letterHeight : songHeight));
  const offsets = [0];
  for (const height of heights) offsets.push(offsets[offsets.length - 1] + height);

  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <FlatList
        ref={list}
        data={rows}
        keyExtractor={(row) => row.key}
        getItemLayout={(_, index) => ({ index, length: heights[index], offset: offsets[index] })}
        initialNumToRender={14}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottom }}
        renderItem={({ item }) =>
          item.kind === 'letter' ? (
            <View style={{ height: letterHeight, justifyContent: 'flex-end', paddingHorizontal: space.edge }}>
              <Text variant="title" accessibilityRole="header">
                {item.letter}
              </Text>
            </View>
          ) : (
            <SongRow track={item.track} onPress={() => engine.play(ids, item.index, false)} />
          )
        }
      />
      {starts.length > 1 && (
        <LetterRail
          letters={starts.map((start) => start.letter)}
          bottom={bottom}
          onLetter={(i) => list.current?.scrollToOffset({ offset: offsets[starts[i].row], animated: false })}
        />
      )}
    </View>
  );
}

/** The width inside the screen's edges. */
function useRoom(edge: number): number {
  const insets = useSafeAreaInsets();
  return useWindowDimensions().width - insets.left - insets.right - 2 * edge;
}

function Albums({ tracks }: { tracks: Track[] }) {
  const room = useRoom(space.edge);
  const columns = Math.max(2, Math.floor(room / 190));
  const cell = room / columns;
  return (
    <FlatList
      // A list can't change its number of columns.
      key={columns}
      data={albumsOf(tracks)}
      numColumns={columns}
      keyExtractor={(album) => album.id}
      renderItem={({ item }) => (
        <View style={{ width: cell }}>
          <AlbumCard album={item} size={Math.round(cell * 0.82)} />
        </View>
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
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.y));
  return (
    <Animated.FlatList
      data={byName(artistsOf(tracks), (artist) => artist.name)}
      keyExtractor={(artist) => artist.name}
      getItemLayout={(_, index) => ({ index, length: POSTER + space.sm, offset: (POSTER + space.sm) * index })}
      renderItem={({ item }) => (
        <View style={{ height: POSTER + space.sm }}>
          <ArtistCard artist={item} width={room} height={POSTER} scroll={scroll} />
        </View>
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
