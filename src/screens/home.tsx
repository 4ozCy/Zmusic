import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { engine, useEngine, type Track } from 'zmusic-engine';

import { Button } from '@/components/button';
import { IconButton } from '@/components/icon-button';
import { ListRow } from '@/components/list-row';
import { NoMusic } from '@/components/no-music';
import { SongRow } from '@/components/song-row';
import { TabScreen } from '@/components/tab-screen';
import { Text } from '@/components/text';
import { useSeriousErrors } from '@/hooks/use-serious-errors';
import { useToday } from '@/hooks/use-today';
import { useMotion } from '@/motion';
import { space, useTheme } from '@/theme';
import { duration, songs } from '@/utils/format';
import { dailyMix, recentlyAdded } from '@/utils/library';

const PREVIEW = 6;
const PER_COLUMN = 3;

export function Home() {
  const { colors } = useTheme();
  const tracks = useEngine('tracks');
  const today = useToday();
  return (
    <TabScreen>
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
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
            <Recent tracks={recentlyAdded(tracks, 15)} />
          </>
        )}
      </ScrollView>
    </TabScreen>
  );
}

function Heading({ title, detail }: { title: string; detail?: string }) {
  const hasErrors = useSeriousErrors();
  return (
    <View style={{ flexDirection: 'row', paddingLeft: space.edge, paddingRight: space.xs, paddingTop: space.xl }}>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text variant="display" accessibilityRole="header">
          {title}
        </Text>
        {detail && <Text color="secondary">{detail}</Text>}
      </View>
      <IconButton
        icon="settings"
        label={hasErrors ? 'Settings. The bug log has new errors.' : 'Settings'}
        color={hasErrors ? 'danger' : 'secondary'}
        onPress={() => router.push('/settings')}
      />
    </View>
  );
}

function Mix({ tracks, today }: { tracks: Track[]; today: Date }) {
  const { appear, leave, reflow } = useMotion();
  const [expanded, setExpanded] = useState(false);
  const mix = dailyMix(tracks, today);
  const ids = mix.tracks.map((track) => track.id);
  const length = mix.tracks.reduce((sum, track) => sum + track.durationMs, 0);
  const row = (track: Track, i: number) => (
    <SongRow key={track.id} track={track} onPress={() => engine.play(ids, i, false)} />
  );
  return (
    <View style={{ gap: space.lg }}>
      <Heading title={mix.name} detail={`${songs(ids.length)}, ${duration(length)}`} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, paddingHorizontal: space.edge }}>
        <Button title="Play mix" icon="play" onPress={() => engine.play(ids, 0, false)} />
        <Button
          title="Shuffle all"
          icon="shuffle"
          variant="secondary"
          onPress={() =>
            engine.play(
              tracks.map((track) => track.id),
              Math.floor(Math.random() * tracks.length),
              true,
            )
          }
        />
      </View>
      <View>
        {mix.tracks.slice(0, PREVIEW).map(row)}
        {expanded && (
          <Animated.View entering={appear} exiting={leave}>
            {mix.tracks.slice(PREVIEW).map((track, i) => row(track, PREVIEW + i))}
          </Animated.View>
        )}
        {mix.tracks.length > PREVIEW && (
          <Animated.View layout={reflow}>
            <ListRow
              title={expanded ? 'Show fewer' : `Show all ${mix.tracks.length}`}
              color="accent"
              accessibilityState={{ expanded }}
              onPress={() => setExpanded(!expanded)}
            />
          </Animated.View>
        )}
      </View>
    </View>
  );
}

function Recent({ tracks }: { tracks: Track[] }) {
  const { reflow } = useMotion();
  const { width } = useWindowDimensions();
  const ids = tracks.map((track) => track.id);
  const column = Math.min(width * 0.82, 380);
  const columns = Array.from({ length: Math.ceil(tracks.length / PER_COLUMN) }, (_, c) => c * PER_COLUMN);
  return (
    <Animated.View layout={reflow} style={{ paddingTop: space.xl, gap: space.xs }}>
      <Text variant="heading" accessibilityRole="header" style={{ paddingHorizontal: space.edge }}>
        Recently added
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={column} decelerationRate="fast">
        {columns.map((start) => (
          <View key={start} style={{ width: column }}>
            {tracks.slice(start, start + PER_COLUMN).map((track, i) => (
              <SongRow key={track.id} track={track} onPress={() => engine.play(ids, start + i, false)} />
            ))}
          </View>
        ))}
      </ScrollView>
    </Animated.View>
  );
}
