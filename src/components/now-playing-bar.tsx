import { router, useIsFocused } from 'expo-router';
import { Pressable, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useAnimatedStyle } from 'react-native-reanimated';
import { engine, useEngine, type Player } from 'zmusic-engine';

import { takeOff } from '@/components/flight';
import { IconButton } from '@/components/icon-button';
import { LaufeyBadge } from '@/components/laufey-badge';
import { PlayPauseIcon } from '@/components/play-pause-icon';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Shore } from '@/components/shore';
import { Text } from '@/components/text';
import { useToss } from '@/components/toss';
import { usePosition } from '@/hooks/use-position';
import { useMotion } from '@/motion';
import { space, touch } from '@/theme';

/** The block at the bottom of an artist or an album. */
export function SongDock() {
  const played = useEngine('player')?.id;
  return (
    played && (
      <Shore>
        <NowPlayingBar />
      </Shore>
    )
  );
}

/** What plays now or played last. */
export function NowPlayingBar() {
  const player = useEngine('player');
  return (
    // It rises when the first song starts, not each time the app opens.
    <LayoutAnimationConfig skipEntering>{player?.id && <Bar player={player} />}</LayoutAnimationConfig>
  );
}

function Bar({ player }: { player: Player }) {
  const { id, title, artist, isPlaying } = player;
  const { arrive, leave } = useMotion();
  const { hand, caught } = useToss();
  const bounce = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.2 * (caught?.get() ?? 0) }] }));
  return (
    <Animated.View
      entering={arrive?.(1)}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Now playing: ${title}, ${artist}`}
        accessibilityHint="Opens the player"
        onPress={() => {
          takeOff(hand.current);
          router.push('/player');
        }}
        style={{ flex: 1, minHeight: 64, justifyContent: 'center', overflow: 'hidden' }}
      >
        <Animated.View
          key={id}
          entering={arrive?.(1)}
          exiting={leave}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}
        >
          <Animated.View style={bounce}>
            <View ref={hand} collapsable={false}>
              <SpinningCover player={player} />
            </View>
          </Animated.View>
          <View style={{ flex: 1 }}>
            <Text variant="label" numberOfLines={1}>
              {title}
            </Text>
            <Text variant="small" color="secondary" numberOfLines={1}>
              {artist}
            </Text>
          </View>
          <LaufeyBadge song={player} size={36} />
        </Animated.View>
      </Pressable>
      <Press
        label={isPlaying ? 'Pause' : 'Play'}
        onPress={() => engine.togglePlay()}
        style={{ width: touch, height: touch, alignItems: 'center', justifyContent: 'center' }}
      >
        <PlayPauseIcon isPlaying={isPlaying} size={32} color="accent" />
      </Press>
      <IconButton icon="next" label="Next song" size={28} kick="next" onPress={() => engine.next()} />
    </Animated.View>
  );
}

/** On its own, so the time doesn't render the whole bar. */
function SpinningCover({ player }: { player: Player }) {
  const { id, durationMs, isPlaying } = player;
  // The ring hardly moves in 2 s, and not at all under the player.
  const [position] = usePosition(id, isPlaying, useIsFocused() ? 2000 : 60_000);
  return (
    <Record
      song={player}
      size={touch - 8}
      room={touch}
      spinning={isPlaying}
      progress={Math.min(1, position / Math.max(durationMs, 1))}
    />
  );
}
