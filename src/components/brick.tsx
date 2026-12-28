import { router } from 'expo-router';
import { useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { useCurrentId, type Track } from 'zmusic-engine';

import { PlayingBars } from '@/components/playing-bars';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Text } from '@/components/text';
import { Paint, poster, radius, space, type, useTheme } from '@/theme';
import { posterSize, posterWidth } from '@/utils/format';
import { signature } from '@/utils/library';

/** The smallest title. A brick has room for two lines of it. */
const TITLE = 28;
const TITLES = 2 * TITLE * 1.05;
const DISC = 104;
/** How much of the record shows. */
const PEEK = 46;
const AROUND = space.md + space.sm + PEEK;

/** Fixed for a given text size, so the wall can jump to a letter without measuring. */
export function useBrickHeight(): number {
  const { fontScale } = useWindowDimensions();
  return Math.ceil((TITLES + type.small.lineHeight) * fontScale) + 2 * space.md;
}

/** The narrowest brick that shows the whole title. */
export function brickWidth(title: string, fontScale: number): number {
  return posterWidth(title, TITLE) * fontScale + AROUND;
}

type Props = {
  track: Track;
  width: number;
  height: number;
  /** Turns the record as the wall moves. */
  turn: AnimatedStyle<ViewStyle>;
  onPress: () => void;
};

/** A song in its artist's colors, with half its record at the edge. The colors swap while it's the current one. */
export function Brick({ track, width, height, turn, onPress }: Props) {
  const { fontScale } = useWindowDimensions();
  const isCurrent = useCurrentId() === track.id;
  const own = poster(signature(track), useTheme().isDark);
  const colors = isCurrent ? { ...own, near: own.accent, text: own.onAccent, accent: own.onAccent } : own;
  const size = Math.min(posterSize(track.title, (width - AROUND) / fontScale, TITLES), 48);
  return (
    <Paint value={colors}>
      <Press
        label={`${track.title}, ${track.artist}`}
        state={{ selected: isCurrent }}
        onPress={onPress}
        onLongPress={() => router.push({ pathname: '/song/[id]', params: { id: track.id } })}
        style={{ width, height, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.near }}
      >
        <Animated.View style={[{ position: 'absolute', right: PEEK - DISC, top: (height - DISC) / 2 }, turn]}>
          <Record song={track} size={DISC} spinning={false} />
        </Animated.View>
        <View style={{ flex: 1, justifyContent: 'space-between', width: width - PEEK - space.sm, paddingLeft: space.md, paddingVertical: space.md }}>
          <Text variant="title" numberOfLines={2} style={{ fontSize: size, lineHeight: size * 1.05 }}>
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
