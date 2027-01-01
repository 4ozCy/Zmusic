import { router } from 'expo-router';
import { ActivityIndicator, FlatList, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine, type Track } from 'zmusic-engine';

import { ArtistCard } from '@/components/artist-card';
import { Crate } from '@/components/crate';
import { useBottomSpace } from '@/components/docked';
import { IconButton } from '@/components/icon-button';
import { NoMusic } from '@/components/no-music';
import { PlayKeys } from '@/components/play-keys';
import { Rise } from '@/components/rise';
import { SongRow } from '@/components/song-row';
import { TabScreen } from '@/components/tab-screen';
import { Text } from '@/components/text';
import { useSeriousErrors } from '@/hooks/use-serious-errors';
import { useToday } from '@/hooks/use-today';
import { overhang, space, touch, type, useTheme } from '@/theme';
import { duration, posterSize, songs } from '@/utils/format';
import { artistsOf, dailyMix, recentlyAdded, type Artist } from '@/utils/library';

export function Home() {
  const { colors } = useTheme();
  const tracks = useEngine('tracks');
  const today = useToday();
  return (
    <TabScreen>
      <ScrollView contentContainerStyle={{ paddingBottom: useBottomSpace() }}>
        {!tracks ? (
          <>
            <Heading title={dailyMix([], today).name} />
            <ActivityIndicator color={colors.secondary} style={{ padding: space.xxxl }} />
          </>
        ) : tracks.length === 0 ? (
          <>
            <Heading title="Home" />
            <NoMusic />
          </>
        ) : (
          <>
            <Mix tracks={tracks} today={today} />
            <Artists artists={artistsOf(tracks).slice(0, 12)} />
            <Recent tracks={recentlyAdded(tracks, 15)} />
          </>
        )}
      </ScrollView>
    </TabScreen>
  );
}

function Heading({ title, detail }: { title: string; detail?: string }) {
  const { colors, radius } = useTheme();
  const hasErrors = useSeriousErrors();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Next to the settings key. A long day or large text would break the word in two.
  const room = width - insets.left - insets.right - space.edge - space.md - touch;
  const size = Math.min(posterSize(title, room / fontScale, Infinity), type.poster.fontSize);
  return (
    <View style={{ flexDirection: 'row', paddingLeft: space.edge, paddingRight: space.md, paddingTop: space.md }}>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text variant="poster" accessibilityRole="header" style={{ fontSize: size, lineHeight: size * 0.94, ...overhang(size) }}>
          {title}
        </Text>
        {detail && <Text variant="label">{detail}</Text>}
      </View>
      <View>
        <IconButton
          glass
          icon="settings"
          kick="spin"
          label={hasErrors ? 'Settings. The bug log has new errors.' : 'Settings'}
          onPress={() => router.push('/settings')}
        />
        {hasErrors && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 5,
              right: 5,
              width: 9,
              height: 9,
              borderRadius: radius.full,
              backgroundColor: colors.danger,
            }}
          />
        )}
      </View>
    </View>
  );
}

function Mix({ tracks, today }: { tracks: Track[]; today: Date }) {
  const { width, height } = useWindowDimensions();
  const mix = dailyMix(tracks, today);
  const ids = mix.tracks.map((track) => track.id);
  const length = mix.tracks.reduce((sum, track) => sum + track.durationMs, 0);
  return (
    <>
      <Rise order={0}>
        <Heading title={mix.name} detail={`${songs(ids.length)}, ${duration(length)}`} />
      </Rise>
      <Rise order={1} style={{ padding: space.md, paddingTop: space.xl }}>
        <PlayKeys label="Play mix" tracks={mix.tracks} shuffleTitle="Shuffle all" shuffleTracks={tracks} />
      </Rise>
      <Rise order={2}>
        <Crate
          tracks={mix.tracks}
          size={Math.round(Math.min(width * 0.58, height * 0.45))}
          onPlay={(index) => engine.play(ids, index, false)}
        />
      </Rise>
    </>
  );
}

function Artists({ artists }: { artists: Artist[] }) {
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.x));
  if (artists.length === 0) return null;
  return (
    <Section title="Your artists">
      <Animated.FlatList
        horizontal
        onScroll={onScroll}
        scrollEventThrottle={16}
        data={artists}
        keyExtractor={(artist) => artist.name}
        renderItem={({ item }) => <ArtistCard artist={item} width={156} height={232} scroll={scroll} />}
        initialNumToRender={3}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.edge, gap: space.md }}
      />
    </Section>
  );
}

const COLUMN = 3;

/** Three rows at a time, and the next three to the right. */
function Recent({ tracks }: { tracks: Track[] }) {
  const { width } = useWindowDimensions();
  const ids = tracks.map((track) => track.id);
  const column = Math.min(width - space.xxxl, 420);
  return (
    <Section title="Recently added">
      <FlatList
        horizontal
        data={Array.from({ length: Math.ceil(tracks.length / COLUMN) }, (_, i) => i * COLUMN)}
        keyExtractor={(start) => tracks[start].id}
        renderItem={({ item: start }) => (
          <View style={{ width: column }}>
            {tracks.slice(start, start + COLUMN).map((track, i) => (
              <SongRow key={track.id} track={track} onPress={() => engine.play(ids, start + i, false)} />
            ))}
          </View>
        )}
        initialNumToRender={2}
        snapToInterval={column}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.xs }}
      />
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Rise order={3} style={{ paddingTop: space.xxl, gap: space.md }}>
      <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.edge }}>
        {title}
      </Text>
      {children}
    </Rise>
  );
}
