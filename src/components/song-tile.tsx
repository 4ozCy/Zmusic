import { router } from 'expo-router';
import { useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { useCurrentId, type Track } from 'zmusic-engine';

import { PlayingBars } from '@/components/playing-bars';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Text } from '@/components/text';
import { overhang, Paint, poster, radius, space, type } from '@/theme';
import { posterSize, posterWidth } from '@/utils/format';
import { signature } from '@/utils/library';

/** The smallest title. The smallest tile has room for two lines of it. */
const TITLE = 28;
const TITLES = 2 * TITLE;

/** Fixed for a given text size, so the wall can jump to a letter without measuring. */
export function useTileHeight(): number {
  const { fontScale } = useWindowDimensions();
  return Math.ceil((TITLES + type.small.lineHeight) * fontScale) + 2 * space.md + space.xs;
}

/** The narrowest tile that shows the whole title. */
export function tileWidth(title: string, fontScale: number): number {
  return posterWidth(title, TITLE) * fontScale + 2 * space.md;
}

type Props = {
  track: Track;
  width: number;
  height: number;
  shape: 'small' | 'tall' | 'wide';
  /** Turns the record as the wall moves. */
  turn: AnimatedStyle<ViewStyle>;
  onPress: () => void;
};

/** A song as a poster in its artist's colors. The big ones show the record. The colors swap while it's the current song. */
export function SongTile({ track, width, height, shape, turn, onPress }: Props) {
  const { fontScale } = useWindowDimensions();
  const isCurrent = useCurrentId() === track.id;
  // Bright in the dark theme too, as the covers are.
  const own = poster(signature(track), false);
  const colors = isCurrent ? { ...own, near: own.accent, text: own.onAccent, accent: own.onAccent } : own;

  const disc = shape === 'wide' ? height * 1.5 : width * 1.05;
  const place: ViewStyle = shape === 'wide' ? { right: -disc * 0.3, top: (height - disc) / 2 } : { right: -disc * 0.22, bottom: -disc * 0.36 };
  const room = {
    width: width - 2 * space.md - (shape === 'wide' ? disc * 0.7 : 0),
    height: shape === 'tall' ? height * 0.42 : TITLES * fontScale,
  };
  const size = Math.min(posterSize(track.title, room.width / fontScale, room.height / fontScale), shape === 'small' ? 40 : 56);
  return (
    <Paint value={colors}>
      <Press
        label={`${track.title}, ${track.artist}`}
        state={{ selected: isCurrent }}
        onPress={onPress}
        onLongPress={() => router.push({ pathname: '/song/[id]', params: { id: track.id } })}
        style={{ width, height, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.near }}
      >
        {shape !== 'small' && (
          <Animated.View style={[{ position: 'absolute' }, place, turn]}>
            <Record song={track} size={disc} spinning={false} />
          </Animated.View>
        )}
        <View
          style={{
            flex: 1,
            width: room.width + space.md,
            paddingLeft: space.md,
            paddingVertical: space.md,
            gap: space.xs,
            justifyContent: shape === 'tall' ? undefined : 'space-between',
          }}
        >
          <Text variant="title" numberOfLines={shape === 'tall' ? 3 : 2} style={{ fontSize: size, lineHeight: size, ...overhang(size) }}>
            {track.title}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            {isCurrent && <PlayingBars />}
            <Text variant="small" numberOfLines={1} style={{ flexShrink: 1 }}>
              {track.artist}
            </Text>
          </View>
        </View>
      </Press>
    </Paint>
  );
}
