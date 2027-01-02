import { useEffect, useRef, useState } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { engine, RecordView, type Player } from 'zmusic-engine';

import { Cover } from '@/components/cover';
import { Flight } from '@/components/flight';
import { Carried, Fade } from '@/components/swipe';
import { Text } from '@/components/text';
import { usePosition } from '@/hooks/use-position';
import { duration, easeInOut, useMotion } from '@/motion';
import { space, useTheme } from '@/theme';
import { clock } from '@/utils/format';
import { signature } from '@/utils/library';

/** The label's share of the disc. `RecordView.kt` has the same one. */
const LABEL = 0.62;
/** How long the arm waits for a new record to arrive. */
const LAND = 520;
/** How far one turn by hand moves the song. */
const TURN = 15_000;

type Props = {
  song: { id: string | null; title: string; artist: string };
  /** The diameter. */
  size: number;
  /** The square it sits in. With room around it, the disc has a halo that moves to the music. */
  room?: number;
  spinning: boolean;
  /** From 0 to 1. A ring shows it in place of the halo. */
  progress?: number;
  /** A finger turned the record this many times, clockwise. */
  onWind?: (turns: number, done: boolean) => void;
};

/** A record with the song's cover as its label. */
export function Record({ song, size, room = size, spinning, progress = -1, onWind }: Props) {
  const { colors, isDark, poster } = useTheme();
  // Reaches under the vinyl a little, or its sides show as flat spots.
  const label = PixelRatio.roundToNearestPixel(size * LABEL) + 2;
  return (
    <RecordView
      aria-hidden
      disc={size}
      vinyl={poster(signature(song), false).accent}
      ring={colors.accent}
      // The bright one of the two.
      halo={isDark ? colors.accent : colors.far}
      playing={spinning}
      progress={progress}
      windable={onWind !== undefined}
      onWind={({ nativeEvent }) => onWind?.(nativeEvent.turns, nativeEvent.done)}
      style={{ width: room, height: room, alignItems: 'center', justifyContent: 'center' }}
    >
      {/* Kept as a picture on the GPU: its label would be drawn again at each angle. */}
      <View renderToHardwareTextureAndroid collapsable={false}>
        <Cover song={song} size={label} />
      </View>
    </RecordView>
  );
}

type TurntableProps = {
  player: Player;
  room: number;
  forward: boolean;
  /** From the `Swipe` around it. */
  x: SharedValue<number>;
  pull: SharedValue<number>;
  held: boolean;
};

/**
 * The player's record and tonearm. The arm comes down to play, lifts for a pause or a new record, and
 * moves in as the song goes on. Turn the record with a finger to wind the song.
 */
export function Turntable({ player, room, forward, x, pull, held }: TurntableProps) {
  const { colors, radius } = useTheme();
  const { rollIn, shrink } = useMotion();
  const [landed, setLanded] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setLanded(player.id), LAND);
    return () => clearTimeout(timer);
  }, [player.id]);
  const playing = player.isPlaying && landed === player.id;
  const size = room * 0.8;

  const [position, setPosition] = usePosition(player.id, player.isPlaying, 1000);
  const length = Math.max(player.durationMs, 1);
  /** Where the song goes when the finger lifts. */
  const [target, setTarget] = useState<number | null>(null);
  const start = useRef(0);
  const wind = (turns: number, done: boolean) => {
    if (target === null) start.current = position;
    const to = Math.min(length, Math.max(0, start.current + turns * TURN));
    if (done) {
      engine.seek(to);
      setPosition(to);
    }
    setTarget(done ? null : to);
  };
  return (
    <View aria-hidden style={{ width: room, height: room }}>
      <Flight pull={pull}>
        <Animated.View key={player.id} entering={rollIn?.(forward ? 1 : -1)} exiting={shrink}>
          <Carried x={x} wheel={size / 2}>
            <Record song={player} size={size} room={room} spinning={playing} onWind={wind} />
          </Carried>
        </Animated.View>
        {/* A finger goes through it to the record. */}
        <Fade pull={pull} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
          <Arm size={size} room={room} at={playing && !held ? (target ?? position) / length : null} />
        </Fade>
      </Flight>
      {target !== null && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <View
            style={{
              borderRadius: radius.full,
              paddingHorizontal: space.lg,
              paddingVertical: space.sm,
              backgroundColor: colors.background,
            }}
          >
            <Text variant="key">{clock(target)}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

/** Not together with a radius: Android 8 cuts pieces out of the arm when it turns. */
const METAL = 'linear-gradient(90deg, #FFFFFF, #C9CDD3 55%, #8F959E)';
const SHADOW = '0 3px 8px #00000059';

/** `at` is the share of the song it has played, or null to lift the arm. */
function Arm({ size, room, at }: { size: number; room: number; at: number | null }) {
  const reducedMotion = useReducedMotion();
  // From the disc's edge to its label. Rounded, so it doesn't start a transition on each read.
  const angle = at === null ? -13 : Math.round((5 + 9 * at) * 5) / 5;
  const width = size * 0.026;
  const base = size * 0.13;
  // The base stands clear of the disc, at its top right.
  const x = room / 2 + size * 0.46;
  const y = room / 2 - size * 0.44;
  return (
    // One picture on the GPU, or the shadows are blurred again each time the record behind it moves.
    // The picture ends where this view does, and a lifted arm reaches past the room.
    <View renderToHardwareTextureAndroid pointerEvents="none" style={[StyleSheet.absoluteFill, { right: -space.xl }]}>
      <Animated.View
        style={{
          position: 'absolute',
          left: x - width / 2,
          top: y,
          width,
          height: size * 0.62,
          experimental_backgroundImage: METAL,
          boxShadow: SHADOW,
          transformOrigin: 'top',
          transform: [{ rotate: `${angle}deg` }],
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
          left: x - base / 2,
          top: y - base / 2,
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
