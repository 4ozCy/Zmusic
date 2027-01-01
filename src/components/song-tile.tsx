import { useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useCurrentId, useIsPlaying } from 'zmusic-engine';

import { Edge } from '@/components/edge';
import { LaufeyBadge } from '@/components/laufey-badge';
import { PlayingBars } from '@/components/playing-bars';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Bubble, Cassette, Photo, Polaroid, Spine, Ticket, Titled, type FaceProps } from '@/components/song-faces';
import { Text } from '@/components/text';
import { useToss } from '@/components/toss';
import { overhang, Paint, space, type, useTheme } from '@/theme';
import { posterSize, posterWidth } from '@/utils/format';
import { grids, type TileKind } from '@/utils/grids';
import { hash, signature } from '@/utils/library';

/** The smallest title. The smallest tile has room for two lines of it. */
const TITLE = 28;
const TITLES = 2 * TITLE;
const BADGE = 40;

/** Fixed for a given text size, so the wall can jump to a letter without measuring. */
export function useTileHeights() {
  const { fontScale } = useWindowDimensions();
  return {
    unit: Math.ceil((TITLES + type.small.lineHeight) * fontScale) + 2 * space.md + space.xs,
    caption: Math.ceil((type.label.lineHeight + type.small.lineHeight) * fontScale),
  };
}

/** The narrowest tile that shows the whole title. */
export function tileWidth(title: string, fontScale: number): number {
  return posterWidth(title, TITLE) * fontScale + 2 * space.md;
}

const ACTIONS = [
  { name: 'longpress', label: 'Song options' },
  { name: 'earlier', label: 'Move up' },
  { name: 'later', label: 'Move down' },
];

const faces: Record<TileKind, (props: FaceProps) => React.ReactNode> = {
  poster: Poster,
  photo: Photo,
  polaroid: Polaroid,
  record: Titled,
  cover: Titled,
  spine: Spine,
  cassette: Cassette,
  bubble: Bubble,
  ticket: Ticket,
};

type Props = Pick<FaceProps, 'track' | 'width' | 'height' | 'tall'> & {
  /** Only a picture: it doesn't show that its song plays. */
  still?: boolean;
  /** Left out for the one that follows your finger. */
  onPress?: () => void;
  onAction?: (name: string) => void;
};

/** A song on the wall, as the grid you picked shows it, in its artist's colors. The current song's colors swap. */
export function SongTile({ track, width, height, tall, still, onPress, onAction }: Props) {
  const { alwaysDark, colors: page, grid, look, poster } = useTheme();
  const isCurrent = useCurrentId() === track.id && !still;
  const isPlaying = useIsPlaying(track.id) && !still;
  const { toss } = useToss();
  const kind = grids[grid].tile;
  const Face = faces[kind];
  // Bright in dark mode too, as the covers are.
  const own = poster(signature(track), alwaysDark);
  const colors = isCurrent ? { ...own, near: own.accent, text: own.onAccent, accent: own.onAccent } : own;
  const steps = (hash(track.id) % 5) - 2;
  // Glued or dropped by hand. A wide one tilts less, or it would cover the next.
  const tilt = kind === 'polaroid' ? steps * 1.6 : kind === 'poster' && look === 'scrapbook' ? steps * (90 / width) : 0;
  return (
    // These have their words on the page itself.
    <Paint value={kind === 'record' || kind === 'cover' ? page : colors}>
      <Press
        label={`${track.title}, ${track.artist}`}
        state={{ selected: isCurrent }}
        onPress={(event) => {
          if (!onPress) return;
          toss(track, event);
          onPress();
        }}
        actions={ACTIONS}
        onAction={onAction}
      >
        {/*
         * One picture on the GPU, or each frame of a scroll draws the text, the record and the round corners
         * again. While something in it turns, the picture would change in each frame.
         */}
        <View
          renderToHardwareTextureAndroid={!isPlaying}
          collapsable={false}
          style={{ width, height, transform: tilt ? [{ rotate: `${tilt}deg` }] : undefined }}
        >
          <Face track={track} width={width} height={height} tall={tall} isCurrent={isCurrent} isPlaying={isPlaying} />
        </View>
      </Press>
    </Paint>
  );
}

/** A title as large as fits, with its record beside or below it. */
function Poster({ track, width, height, tall, isCurrent, isPlaying }: FaceProps) {
  const { colors, radius } = useTheme();
  const { fontScale } = useWindowDimensions();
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
  const size = Math.min(posterSize(track.title, room.width / fontScale, room.height / fontScale, tall ? 18 : TITLE), 56);
  return (
    <View style={{ flex: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.near }}>
      {hasRecord && (
        <View style={[{ position: 'absolute' }, place]}>
          <Record song={track} size={disc} spinning={isPlaying} />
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
        <Text variant="title" numberOfLines={tall ? Math.min(3, Math.floor(room.height / fontScale / size)) : 2} style={{ fontSize: size, lineHeight: size, ...overhang(size) }}>
          {track.title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingRight: !hasRecord && track.laufey ? BADGE : 0 }}>
          {isCurrent && <PlayingBars />}
          <Text variant="small" numberOfLines={1} style={{ flexShrink: 1 }}>
            {track.artist}
          </Text>
        </View>
      </View>
      <Edge cornerRadius={radius.md} />
      <LaufeyBadge song={track} size={BADGE} style={{ position: 'absolute', right: space.sm, bottom: space.sm }} />
    </View>
  );
}
