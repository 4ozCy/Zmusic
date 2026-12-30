import { useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import type { Track } from 'zmusic-engine';

import { Cover } from '@/components/cover';
import { Edge } from '@/components/edge';
import { LaufeyBadge } from '@/components/laufey-badge';
import { PlayingBars } from '@/components/playing-bars';
import { Record } from '@/components/record';
import { Text } from '@/components/text';
import { overhang, space, useTheme } from '@/theme';
import { clock, posterSize } from '@/utils/format';
import { grids } from '@/utils/grids';
import { hash } from '@/utils/library';

export type FaceProps = {
  track: Track;
  width: number;
  height: number;
  /** A poster with its record below the title. On the others it goes to the right, if there's room. */
  tall: boolean;
  isCurrent: boolean;
  isPlaying: boolean;
};

// Paper and ink keep their colors in each look, as a cover does.
const PAPER = '#FFFDF6';
const INK = '#2B2622';
const CORNER = { position: 'absolute', right: space.xs, top: space.xs } as const;

/** The bars on a block of the song's color, for the corner of a cover. */
function Playing() {
  const { colors, radius } = useTheme();
  return (
    <View style={{ position: 'absolute', left: space.xs, top: space.xs, padding: space.xs, borderRadius: radius.sm, backgroundColor: colors.near }}>
      <PlayingBars />
    </View>
  );
}

/** A title and an artist, a line each. */
function Caption({ track, color, centered }: { track: Track; color?: string; centered?: boolean }) {
  const style = { textAlign: centered ? 'center' : 'auto', ...(color && { color }) } as const;
  return (
    <View>
      <Text variant="label" numberOfLines={1} style={style}>
        {track.title}
      </Text>
      <Text variant="small" color="secondary" numberOfLines={1} style={style}>
        {track.artist}
      </Text>
    </View>
  );
}

/** A record or a cover, with its words below it on the page. */
export function Titled({ track, width, isCurrent, isPlaying }: FaceProps) {
  const { grid, radius } = useTheme();
  const isRecord = grids[grid].tile === 'record';
  return (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      {isRecord ? (
        <Record song={track} size={width} spinning={isPlaying} />
      ) : (
        <View style={{ borderRadius: radius.md, overflow: 'hidden' }}>
          <Cover song={track} size={width} />
          <Edge cornerRadius={radius.md} />
          {isCurrent && <Playing />}
        </View>
      )}
      <LaufeyBadge song={track} size={36} style={CORNER} />
      <Caption track={track} centered={isRecord} />
    </View>
  );
}

/** A cover from edge to edge, with the title on it. */
export function Photo({ track, width, isCurrent }: FaceProps) {
  const { radius } = useTheme();
  const { fontScale } = useWindowDimensions();
  const isBig = width > 180;
  const inner = width - 2 * space.sm;
  const size = Math.min(posterSize(track.title, inner / fontScale, (width * (isBig ? 0.4 : 0.45)) / fontScale, 11), 44);
  return (
    <View style={{ flex: 1, borderRadius: radius.md, overflow: 'hidden' }}>
      <Cover song={track} size={width} />
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: space.sm,
          paddingTop: space.xxl,
          experimental_backgroundImage: 'linear-gradient(#00000000, #000000A6 45%, #000000D9)',
        }}
      >
        <Text variant="title" numberOfLines={isBig ? 3 : 2} style={{ color: '#FFFFFF', fontSize: size, lineHeight: size * 1.05, ...overhang(size) }}>
          {track.title}
        </Text>
        {isBig && (
          <Text variant="small" numberOfLines={1} style={{ color: '#FFFFFF' }}>
            {track.artist}
          </Text>
        )}
      </View>
      <Edge cornerRadius={radius.md} />
      {isCurrent && <Playing />}
      <LaufeyBadge song={track} size={isBig ? 48 : 32} style={CORNER} />
    </View>
  );
}

/** Between the edge of its box and the card, for the shadow. */
const SHADE = 5;

/** An instant photo. The wall tilts it. */
export function Polaroid({ track, width, isCurrent }: FaceProps) {
  const photo = width - 2 * (SHADE + space.sm);
  return (
    <View style={{ flex: 1, margin: SHADE, padding: space.sm, paddingBottom: space.xs, borderRadius: 3, justifyContent: 'space-between', backgroundColor: PAPER, boxShadow: '0 2px 5px #00000059' }}>
      <View>
        <Cover song={track} size={photo} />
        {isCurrent && <Playing />}
        <LaufeyBadge song={track} size={40} style={CORNER} />
      </View>
      <Caption track={track} color={INK} centered />
    </View>
  );
}

const LIFT = 8;
const PLANK = 8;

/** A record on a shelf, from its side. The current one stands out of the row. */
export function Spine({ track, width, height, isCurrent }: FaceProps) {
  const { colors } = useTheme();
  const tall = height - PLANK - LIFT - (hash(track.id) % 4) * 6;
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <View style={{ height: tall, marginHorizontal: 1, marginBottom: isCurrent ? LIFT : 0, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.near }}>
        {/* Reads from top to bottom, as on a real one. */}
        <View
          style={{
            position: 'absolute',
            left: (width - 2 - tall) / 2,
            top: (tall - width) / 2,
            width: tall,
            height: width,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            paddingLeft: space.md,
            paddingRight: track.laufey ? space.xxxl : space.md,
            transform: [{ rotate: '90deg' }],
          }}
        >
          {isCurrent && <PlayingBars />}
          <Text variant="key" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ flexShrink: 1, fontSize: 21 }}>
            {track.title}
          </Text>
          {/* A long title needs the whole spine. */}
          {track.title.length < 15 && (
            <Text variant="small" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ flex: 1, minWidth: 40, textAlign: 'right' }}>
              {track.artist}
            </Text>
          )}
        </View>
        <Edge cornerRadius={3} />
        <LaufeyBadge song={track} size={36} style={{ position: 'absolute', bottom: space.sm, left: (width - 2 - 36) / 2 }} />
      </View>
      <View style={{ height: PLANK, backgroundColor: '#8A5A36', borderTopWidth: 2, borderColor: '#B57B4E' }} />
    </View>
  );
}

const REEL = 28;
const turning = { from: { transform: [{ rotate: '0deg' }] }, to: { transform: [{ rotate: '360deg' }] } };

/** A tape with a paper label. Its reels turn while it plays. */
export function Cassette({ track, isCurrent, isPlaying }: FaceProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const reel = (
    <Animated.View
      style={{
        width: REEL,
        height: REEL,
        borderRadius: REEL / 2,
        // The dashes are its teeth.
        borderWidth: 3,
        borderStyle: 'dashed',
        borderColor: PAPER,
        ...(isPlaying && !reducedMotion && { animationName: turning, animationDuration: '4s', animationIterationCount: 'infinite', animationTimingFunction: 'linear' }),
      }}
    />
  );
  return (
    <View style={{ flex: 1, justifyContent: 'space-between', padding: space.sm, paddingBottom: space.md, borderRadius: 10, backgroundColor: colors.near }}>
      <View style={{ paddingHorizontal: space.sm, paddingRight: track.laufey ? 40 : space.sm, borderRadius: 4, backgroundColor: PAPER }}>
        <Caption track={track} color={INK} />
        <LaufeyBadge song={track} size={32} style={{ position: 'absolute', right: space.xs, top: space.xs }} />
      </View>
      <View style={{ flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: space.md, padding: space.xs, borderRadius: REEL, backgroundColor: INK }}>
        {reel}
        <View style={{ width: 29, height: 24 }}>{isCurrent && <PlayingBars />}</View>
        {reel}
      </View>
      <Edge cornerRadius={10} />
    </View>
  );
}

/** A glossy ball with the title in it. */
export function Bubble({ track, width, isCurrent }: FaceProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const inner = width * 0.74;
  const size = Math.min(posterSize(track.title, inner / fontScale, (width * 0.42) / fontScale, 11), 40);
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: width / 2,
          overflow: 'hidden',
          backgroundColor: colors.near,
          experimental_backgroundImage: 'radial-gradient(circle at 28% 20%, #FFFFFF8C, #FFFFFF00 38%)',
        }}
      >
        {isCurrent && <PlayingBars />}
        {/* The width is on a box around it, or the text's own padding would take some of it and break a word. */}
        <View style={{ width: inner }}>
          <Text variant="title" numberOfLines={3} style={{ textAlign: 'center', fontSize: size, lineHeight: size * 1.05, ...overhang(size) }}>
            {track.title}
          </Text>
        </View>
        {width > 150 && (
          <Text variant="small" numberOfLines={1} style={{ maxWidth: width * 0.62 }}>
            {track.artist}
          </Text>
        )}
        <Edge cornerRadius={width / 2} />
      </View>
      {/* On the rim, clear of the title. */}
      <LaufeyBadge song={track} size={Math.max(32, width * 0.2)} style={{ position: 'absolute', right: 0, top: 0 }} />
    </View>
  );
}

const STUB = 84;

/** A concert ticket. Two blocks with round corners meet at the tear line, which leaves a notch at each end. */
export function Ticket({ track, width, height, isCurrent }: FaceProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const block = { borderRadius: 14, overflow: 'hidden', backgroundColor: colors.near } as const;
  const room = width - height - STUB - 2 * space.md;
  const size = Math.min(posterSize(track.title, room / fontScale, 56, 18), 40);
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={[block, { flex: 1, flexDirection: 'row' }]}>
        <Cover song={track} size={height} />
        <View style={{ flex: 1, justifyContent: 'space-between', padding: space.md }}>
          <Text variant="title" numberOfLines={2} style={{ fontSize: size, lineHeight: size, ...overhang(size) }}>
            {track.title}
          </Text>
          <Text variant="small" numberOfLines={1}>
            {track.artist}
          </Text>
        </View>
        <Edge cornerRadius={14} />
      </View>
      <View style={[block, { width: STUB, alignItems: 'center', justifyContent: 'center', gap: space.xs }]}>
        {isCurrent ? <PlayingBars /> : <LaufeyBadge song={track} size={40} />}
        <Text variant="key" maxFontSizeMultiplier={1.2}>
          {clock(track.durationMs)}
        </Text>
        <Edge cornerRadius={14} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', right: STUB - 1, top: 14, bottom: 14, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: colors.text }} />
    </View>
  );
}
