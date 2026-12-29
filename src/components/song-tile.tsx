import { router } from 'expo-router';
import { useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useCurrentId, type Track } from 'zmusic-engine';

import { Edge } from '@/components/edge';
import { PlayingBars } from '@/components/playing-bars';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Text } from '@/components/text';
import { overhang, Paint, space, type, useTheme } from '@/theme';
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
  /** Its record goes below the title. On the others it goes to the right, if there's room. */
  tall: boolean;
  onPress: () => void;
};

/** A song as a poster in its artist's colors. The colors swap while it's the current song. */
export function SongTile({ track, width, height, tall, onPress }: Props) {
  const { alwaysDark, poster, radius } = useTheme();
  const { fontScale } = useWindowDimensions();
  const isCurrent = useCurrentId() === track.id;
  // Bright in dark mode too, as the covers are.
  const own = poster(signature(track), alwaysDark);
  const colors = isCurrent ? { ...own, near: own.accent, text: own.onAccent, accent: own.onAccent } : own;

  const disc = tall ? width * 1.05 : height * 1.5;
  /** What the record takes from the title. */
  const beside = tall ? 0 : disc * 0.6;
  // 7.5: about the width of a letter in the artist's line.
  const words = Math.max(tileWidth(track.title, fontScale), track.artist.length * 7.5 * fontScale + 2 * space.md);
  const hasRecord = tall || width >= words + beside;
  const room = {
    width: width - 2 * space.md - (hasRecord ? beside : 0),
    height: tall ? height * 0.36 : TITLES * fontScale,
  };
  // Below the text on a tall one, whatever the number of lines.
  const under = space.md + room.height + space.xs + type.small.lineHeight * fontScale + space.sm;
  const place: ViewStyle = tall ? { right: -disc * 0.22, top: under } : { right: -disc * 0.4, top: (height - disc) / 2 };
  const size = Math.min(posterSize(track.title, room.width / fontScale, room.height / fontScale), 56);
  return (
    <Paint value={colors}>
      <Press
        label={`${track.title}, ${track.artist}`}
        state={{ selected: isCurrent }}
        onPress={onPress}
        onLongPress={() => router.push({ pathname: '/song/[id]', params: { id: track.id } })}
      >
        {/* One picture on the GPU, or each frame of a scroll draws the text, the record and the round corners again. */}
        <View
          renderToHardwareTextureAndroid
          collapsable={false}
          style={{ width, height, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.near }}
        >
          {hasRecord && (
            <View style={[{ position: 'absolute' }, place]}>
              <Record song={track} size={disc} spinning={false} />
            </View>
          )}
          <View
            style={{
              flex: 1,
              width: room.width + space.md,
              paddingLeft: space.md,
              paddingVertical: space.md,
              gap: space.xs,
              justifyContent: tall ? undefined : 'space-between',
            }}
          >
            <Text variant="title" numberOfLines={tall ? 3 : 2} style={{ fontSize: size, lineHeight: size, ...overhang(size) }}>
              {track.title}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              {isCurrent && <PlayingBars />}
              <Text variant="small" numberOfLines={1} style={{ flexShrink: 1 }}>
                {track.artist}
              </Text>
            </View>
          </View>
          <Edge cornerRadius={radius.md} />
        </View>
      </Press>
    </Paint>
  );
}
