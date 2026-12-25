import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { engine, useEngine } from 'zmusic-engine';

import { IconButton } from '@/components/icon-button';
import { Text } from '@/components/text';
import { space, useTheme } from '@/theme';

export function MiniPlayer() {
  const { colors } = useTheme();
  const player = useEngine('player');
  if (!player?.id) return null;
  return (
    <View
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
        style={({ pressed }) => ({
          flex: 1,
          minHeight: 64,
          justifyContent: 'center',
          paddingLeft: space.edge,
          paddingVertical: space.sm,
          backgroundColor: pressed ? colors.pressed : 'transparent',
        })}
      >
        <Text variant="label" numberOfLines={1}>
          {player.title}
        </Text>
        <Text variant="small" color="secondary" numberOfLines={1}>
          {player.artist}
        </Text>
      </Pressable>
      <IconButton
        icon={player.isPlaying ? 'pause' : 'play'}
        label={player.isPlaying ? 'Pause' : 'Play'}
        size={30}
        color="accent"
        onPress={() => engine.togglePlay()}
      />
      <IconButton icon="next" label="Next song" size={28} onPress={() => engine.next()} />
    </View>
  );
}
