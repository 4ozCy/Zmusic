import { router, useIsFocused } from 'expo-router';
import { useRef } from 'react';
import { Pressable, View, type HostInstance } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { engine, useEngine, type Player } from 'zmusic-engine';

import { takeOff } from '@/components/flight';
import { Glass } from '@/components/glass';
import { IconButton } from '@/components/icon-button';
import { PlayPauseIcon } from '@/components/play-pause-icon';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Text } from '@/components/text';
import { usePosition } from '@/hooks/use-position';
import { useMotion } from '@/motion';
import { space, touch } from '@/theme';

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
  const record = useRef<HostInstance>(null);
  return (
    <Glass
      thick
      cornerRadius={32}
      entering={arrive?.(1)}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: space.sm, paddingRight: space.sm }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Now playing: ${title}, ${artist}`}
        accessibilityHint="Opens the player"
        onPress={() => {
          takeOff(record.current);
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
          <View ref={record} collapsable={false}>
            <SpinningCover player={player} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="label" numberOfLines={1}>
              {title}
            </Text>
            <Text variant="small" color="secondary" numberOfLines={1}>
              {artist}
            </Text>
          </View>
        </Animated.View>
      </Pressable>
      <Press
        label={isPlaying ? 'Pause' : 'Play'}
        onPress={() => engine.togglePlay()}
        style={{ width: touch, height: touch, alignItems: 'center', justifyContent: 'center' }}
      >
        <PlayPauseIcon isPlaying={isPlaying} size={32} color="accent" />
      </Press>
      <IconButton icon="next" label="Next song" size={28} onPress={() => engine.next()} />
    </Glass>
  );
}

/** On its own, so the time doesn't render the whole bar. */
function SpinningCover({ player }: { player: Player }) {
  const { id, durationMs, isPlaying } = player;
  // Each read makes the glass draw again. The ring hardly moves in 2 s, and not at all under the player.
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
