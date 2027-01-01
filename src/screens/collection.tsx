import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, type Track } from 'zmusic-engine';

import { Docked, useBottomSpace } from '@/components/docked';
import { Empty } from '@/components/empty';
import { IconButton } from '@/components/icon-button';
import { SongDock } from '@/components/now-playing-bar';
import { PlayKeys } from '@/components/play-keys';
import { Rise, useStillRows } from '@/components/rise';
import { SongRow } from '@/components/song-row';
import { Text } from '@/components/text';
import { overhang, Paint, space, useTheme } from '@/theme';
import { posterSize } from '@/utils/format';

type Props = {
  title: string;
  /** Whose colors the page wears. */
  colorsOf: string;
  tracks: Track[];
  /** Shows each song's place in the list instead of its cover. */
  numbered?: boolean;
  /** The picture at the top. `scroll` is how far the page has moved. */
  hero: (scroll: SharedValue<number>) => React.ReactNode;
  /** Between the title and the keys. */
  detail: React.ReactNode;
  /** Between the keys and the songs. */
  children?: React.ReactNode;
};

/** An artist or an album: a picture, a name as large as fits, and the songs. */
export function Collection({ colorsOf, ...props }: Props) {
  const { isDark, poster } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Paint value={poster(colorsOf, isDark)}>
      <Docked dock={<SongDock />}>
        {props.tracks.length > 0 ? (
          <Songs {...props} />
        ) : (
          <View style={{ paddingTop: insets.top + 64 }}>
            <Empty title="No songs left here" body="They were deleted or moved off your phone." />
          </View>
        )}
      </Docked>
      <View style={{ position: 'absolute', top: insets.top + space.md, left: insets.left + space.md }}>
        <IconButton glass icon="back" label="Go back" onPress={() => router.back()} />
      </View>
    </Paint>
  );
}

function Songs({ title, tracks, numbered, hero, detail, children }: Omit<Props, 'colorsOf'>) {
  const { colors } = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const still = useStillRows();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scroll.set(event.contentOffset.y));
  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, scroll.get() / 80)) }));
  const room = width - insets.left - insets.right - 2 * space.edge;
  const size = Math.min(posterSize(title, room / fontScale, (height * 0.3) / fontScale), 112);
  const ids = tracks.map((track) => track.id);
  return (
    <>
      <Animated.FlatList
        data={tracks}
        keyExtractor={(track) => track.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingLeft: insets.left, paddingRight: insets.right, paddingBottom: useBottomSpace() }}
        ListHeaderComponent={
          <View style={{ paddingBottom: space.md }}>
            {hero(scroll)}
            <Rise order={1} style={{ paddingHorizontal: space.edge, gap: space.sm }}>
              <Text
                variant="poster"
                accessibilityRole="header"
                style={{ fontSize: size, lineHeight: size * 0.95, letterSpacing: -size / 100, ...overhang(size) }}
              >
                {title}
              </Text>
              {detail}
            </Rise>
            <Rise order={2} style={{ padding: space.md, paddingTop: space.xl }}>
              <PlayKeys label={`Play ${title}`} tracks={tracks} />
            </Rise>
            {children && <Rise order={3}>{children}</Rise>}
          </View>
        }
        renderItem={({ item, index }) => (
          <Rise order={3 + index} side={1} still={still(index)}>
            <SongRow
              track={item}
              number={numbered ? index + 1 : undefined}
              onPress={() => engine.play(ids, index, false)}
            />
          </Rise>
        )}
      />
      {/* Songs pass under the clock here. */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          shade,
          {
            bottom: undefined,
            height: insets.top + space.md,
            experimental_backgroundImage: `linear-gradient(${colors.background}F2 40%, ${colors.background}00)`,
          },
        ]}
      />
    </>
  );
}
