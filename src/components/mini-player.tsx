import { router } from 'expo-router';
import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';
import { engine, useEngine } from 'zmusic-engine';

import { IconButton } from '@/components/icon-button';
import { PlayPauseIcon } from '@/components/play-pause-icon';
import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { useMotion } from '@/motion';
import { space, touch, useTheme } from '@/theme';

export function MiniPlayer() {
  const { colors } = useTheme();
  const { leave, riseIn } = useMotion();
  const player = useEngine('player');
  if (!player?.id) return null;
  return (
    <Animated.View
      entering={riseIn}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingRight: space.sm,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderColor: colors.line,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Now playing: ${player.title}, ${player.artist}`}
        accessibilityHint="Opens the player"
        onPress={() => router.push('/player')}
        android_ripple={{ color: colors.ripple }}
        style={{
          flex: 1,
          minHeight: 64,
          overflow: 'hidden',
          justifyContent: 'center',
          paddingLeft: space.edge,
          paddingVertical: space.sm,
        }}
      >
        <Animated.View key={player.id} entering={riseIn} exiting={leave}>
          <Text variant="label" numberOfLines={1}>
            {player.title}
          </Text>
          <Text variant="small" color="secondary" numberOfLines={1}>
            {player.artist}
          </Text>
        </Animated.View>
      </Pressable>
      <Press
        label={player.isPlaying ? 'Pause' : 'Play'}
        onPress={() => engine.togglePlay()}
        style={{ width: touch, height: touch, alignItems: 'center', justifyContent: 'center' }}
      >
        <PlayPauseIcon isPlaying={player.isPlaying} size={30} color="accent" />
      </Press>
      <IconButton icon="next" label="Next song" size={28} onPress={() => engine.next()} />
    </Animated.View>
  );
}
