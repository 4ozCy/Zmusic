import { useEffect, useState } from 'react';
import { PixelRatio, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { RecordView, type Player } from 'zmusic-engine';

import { Cover } from '@/components/cover';
import { duration, easeInOut, useMotion } from '@/motion';
import { poster, useTheme } from '@/theme';
import { signature } from '@/utils/library';

/** The label's share of the disc. `RecordView.kt` has the same one. */
const LABEL = 0.62;
/** How long the arm waits for a new record to arrive. */
const LAND = 520;

type Props = {
  song: Player;
  /** The diameter. */
  size: number;
  /** The square it sits in. Rings leave the disc when there's room around it. */
  room?: number;
  spinning: boolean;
};

/** A record with the song's cover as its label. */
export function Record({ song, size, room = size, spinning }: Props) {
  const { colors } = useTheme();
  // Reaches under the vinyl a little, or its sides show as flat spots.
  const label = PixelRatio.roundToNearestPixel(size * LABEL) + 2;
  return (
    <RecordView
      aria-hidden
      disc={size}
      vinyl={poster(signature(song), false).accent}
      ring={colors.accent}
      playing={spinning}
      style={{ width: room, height: room, alignItems: 'center', justifyContent: 'center' }}
    >
      <Cover song={song} size={label} />
    </RecordView>
  );
}

/** The player's record and tonearm. The arm comes down to play, and lifts for a pause or a new record. */
export function Turntable({ player, room, forward }: { player: Player; room: number; forward: boolean }) {
  const { rollIn, shrink } = useMotion();
  const [landed, setLanded] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setLanded(player.id), LAND);
    return () => clearTimeout(timer);
  }, [player.id]);
  const playing = player.isPlaying && landed === player.id;
  const size = room * 0.84;
  return (
    <View aria-hidden style={{ width: room, height: room }}>
      <Animated.View key={player.id} entering={rollIn?.(forward ? 1 : -1)} exiting={shrink}>
        <Record song={player} size={size} room={room} spinning={playing} />
      </Animated.View>
      <Arm size={size} room={room} down={playing} />
    </View>
  );
}

/** Not together with a radius: Android 8 cuts pieces out of the arm when it turns. */
const METAL = 'linear-gradient(90deg, #FFFFFF, #C9CDD3 55%, #8F959E)';
const SHADOW = '0 3px 8px #00000059';

function Arm({ size, room, down }: { size: number; room: number; down: boolean }) {
  const reducedMotion = useReducedMotion();
  const width = size * 0.026;
  const base = size * 0.13;
  // The base stands clear of the disc, at its top right.
  const x = room / 2 + size * 0.46;
  const y = room / 2 - size * 0.44;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y }}>
      <Animated.View
        style={{
          position: 'absolute',
          left: -width / 2,
          width,
          height: size * 0.62,
          experimental_backgroundImage: METAL,
          boxShadow: SHADOW,
          transformOrigin: 'top',
          transform: [{ rotate: down ? '9deg' : '-13deg' }],
          transitionProperty: 'transform',
          transitionDuration: reducedMotion ? 0 : duration.arm,
          transitionTimingFunction: easeInOut,
        }}
      >
        <View
          style={{
            position: 'absolute',
            bottom: -size * 0.05,
            left: -width * 0.9,
            width: width * 2.8,
            height: size * 0.1,
            borderRadius: width * 0.6,
            backgroundColor: '#E3E6EA',
            boxShadow: SHADOW,
            transform: [{ rotate: '14deg' }],
          }}
        />
      </Animated.View>
      <View
        style={{
          position: 'absolute',
          left: -base / 2,
          top: -base / 2,
          width: base,
          height: base,
          padding: base * 0.27,
          borderRadius: base / 2,
          experimental_backgroundImage: METAL,
          boxShadow: SHADOW,
        }}
      >
        <View style={{ flex: 1, borderRadius: base, backgroundColor: '#5B616B' }} />
      </View>
    </View>
  );
}
