import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { engine, useEngine } from 'zmusic-engine';

import { Glass } from '@/components/glass';
import { IconButton } from '@/components/icon-button';
import { PlayPauseIcon } from '@/components/play-pause-icon';
import { Press } from '@/components/press';
import { Sleeve } from '@/components/sleeve';
import { Cover, SpotifyIcon } from '@/components/spotify-parts';
import { Text } from '@/components/text';
import { useMotion } from '@/motion';
import { space, touch } from '@/theme';
import { imageUrl } from '@/spotify/parse';
import { spotify, useSpotifyInFront, useSpotifyPlayer } from '@/spotify/player';
import { signature } from '@/utils/library';

/** What plays now or played last: your own music, or Spotify. */
export function NowPlayingBar() {
  const player = useEngine('player');
  const remote = useSpotifyInFront();
  return (
    // It rises when the first song starts, not each time the app opens.
    <LayoutAnimationConfig skipEntering>
      {remote ? (
        <SpotifyBar />
      ) : (
        player?.id && (
          <Bar
            id={player.id}
            title={player.title}
            artist={player.artist}
            art={<Sleeve name={signature(player)} isCurrent={false} />}
            isPlaying={player.isPlaying}
            onOpen={() => router.push('/player')}
            onToggle={() => engine.togglePlay()}
            onNext={() => engine.next()}
          />
        )
      )}
    </LayoutAnimationConfig>
  );
}

export function SpotifyBar() {
  const player = useSpotifyPlayer();
  if (!player) return null;
  return (
    <Bar
      id={player.uri}
      title={player.title}
      artist={player.artist}
      art={<Cover url={imageUrl(player.image)} size={touch} />}
      mark={<SpotifyIcon />}
      isPlaying={player.isPlaying}
      onOpen={() => router.push('/spotify-player')}
      onToggle={() => spotify((remote) => (player.isPlaying ? remote.pause() : remote.resume()))}
      onNext={player.canNext ? () => spotify((remote) => remote.next()) : undefined}
    />
  );
}

type BarProps = {
  id: string;
  title: string;
  artist: string;
  art: React.ReactNode;
  /** Who the music is from, when that has to show. */
  mark?: React.ReactNode;
  isPlaying: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onNext?: () => void;
};

function Bar({ id, title, artist, art, mark, isPlaying, onOpen, onToggle, onNext }: BarProps) {
  const { leave, riseIn } = useMotion();
  return (
    <Glass
      thick
      cornerRadius={32}
      entering={riseIn}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: space.sm, paddingRight: space.sm }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Now playing: ${title}, ${artist}`}
        accessibilityHint="Opens the player"
        onPress={onOpen}
        style={{ flex: 1, minHeight: 64, justifyContent: 'center', overflow: 'hidden' }}
      >
        <Animated.View
          key={id}
          entering={riseIn}
          exiting={leave}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}
        >
          {art}
          <View style={{ flex: 1 }}>
            <Text variant="label" numberOfLines={1}>
              {title}
            </Text>
            <Text variant="small" color="secondary" numberOfLines={1}>
              {artist}
            </Text>
          </View>
          {mark}
        </Animated.View>
      </Pressable>
      <Press
        label={isPlaying ? 'Pause' : 'Play'}
        onPress={onToggle}
        style={{ width: touch, height: touch, alignItems: 'center', justifyContent: 'center' }}
      >
        <PlayPauseIcon isPlaying={isPlaying} size={32} color="accent" />
      </Press>
      <IconButton icon="next" label="Next song" size={28} disabled={!onNext} onPress={() => onNext?.()} />
    </Glass>
  );
}
