import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, useWindowDimensions, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine, type Track } from 'zmusic-engine';

import { AlbumCard } from '@/components/album-card';
import { ArtistCard } from '@/components/artist-card';
import { Brick, brickWidth, useBrickHeight } from '@/components/brick';
import { useBottomSpace } from '@/components/docked';
import { Empty } from '@/components/empty';
import { Deck, Key, KeyRow } from '@/components/key';
import { LetterRail, RAIL } from '@/components/letter-rail';
import { NoMusic } from '@/components/no-music';
import { TabScreen } from '@/components/tab-screen';
import { Text } from '@/components/text';
import { useMotion } from '@/motion';
import { space, useTheme } from '@/theme';
import { albumsOf, artistsOf, byName, wall, type WallRow } from '@/utils/library';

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

/** Wide enough for the widest letter. */
const LETTER = 56;

function Songs({ tracks }: { tracks: Track[] }) {
  const { fontScale } = useWindowDimensions();
  const bottom = useBottomSpace();
  const list = useRef<FlatList<WallRow>>(null);
  const reducedMotion = useReducedMotion();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.y));
  // One for all the records, so the wall works it out once per frame.
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${reducedMotion ? 0 : scroll.get() * 0.4}deg` }] }));

  const { rows, ordered, starts } = wall(tracks, {
    room: useRoom(0) - space.md - RAIL,
    gap: space.sm,
    letter: LETTER,
    song: (track) => brickWidth(track.title, fontScale),
  });
  const ids = ordered.map((track) => track.id);
  const height = useBrickHeight();
  // Every row is as high, so a jump to a letter lands in one step in a wall of thousands.
  const step = height + space.sm;

  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <Animated.FlatList
        ref={list}
        data={rows}
        keyExtractor={(row) => row.key}
        getItemLayout={(_, index) => ({ index, length: step, offset: step * index })}
        onScroll={onScroll}
        scrollEventThrottle={16}
        initialNumToRender={7}
        windowSize={5}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingLeft: space.md, paddingBottom: bottom }}
        renderItem={({ item }) => (
          <View style={{ height: step, flexDirection: 'row', gap: space.sm }}>
            {item.bricks.map((brick) =>
              brick.kind === 'letter' ? (
                <View key={brick.letter} style={{ width: brick.width, height, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="display" accessibilityRole="header" maxFontSizeMultiplier={1}>
                    {brick.letter}
                  </Text>
                </View>
              ) : (
                <Brick
                  key={brick.track.id}
                  track={brick.track}
                  width={brick.width}
                  height={height}
                  turn={turn}
                  onPress={() => engine.play(ids, brick.index, false)}
                />
              ),
            )}
          </View>
        )}
      />
      {starts.length > 1 && (
        <LetterRail
          letters={starts.map((start) => start.letter)}
          bottom={bottom}
          onLetter={(i) => list.current?.scrollToOffset({ offset: step * starts[i].row, animated: false })}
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
