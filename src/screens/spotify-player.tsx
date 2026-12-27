import { router } from 'expo-router';
import { Linking, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Aura } from '@/components/aura';
import { Button } from '@/components/button';
import { Empty } from '@/components/empty';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { Deck, Key, KeyRow } from '@/components/key';
import { PlayPauseIcon } from '@/components/play-pause-icon';
import { Scrubber } from '@/components/scrubber';
import { Cover, SpotifyLogo } from '@/components/spotify-parts';
import { Text } from '@/components/text';
import { imageUrl, webLink } from '@/spotify/parse';
import { getSpotifyPosition, spotify, useSpotifyPlayer } from '@/spotify/player';
import { radius, space } from '@/theme';

const seek = (ms: number) => spotify((remote) => remote.seek(ms));

export function SpotifyPlayer() {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const player = useSpotifyPlayer();
  const landscape = width > height;
  // The cover takes what the title and the controls leave.
  const cover = landscape
    ? Math.min(width / 2 - 2 * space.edge, height - insets.top - insets.bottom - 110)
    : Math.min(width - 2 * space.edge, height - insets.top - insets.bottom - 330 - 120 * fontScale);

  return (
    <View
      style={{
        flex: 1,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <Aura />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.md }}>
        <IconButton glass icon="chevronDown" label="Close player" size={32} onPress={() => router.back()} />
        <View style={{ paddingRight: space.sm }}>
          <SpotifyLogo width={104} />
        </View>
      </View>
      {!player ? (
        <Empty title="Spotify isn’t playing" body="Pick a song in the Spotify tab.">
          <Button title="Open Spotify" variant="secondary" onPress={() => Linking.openURL('https://open.spotify.com')} />
        </Empty>
      ) : (
        <View style={{ flex: 1, flexDirection: landscape ? 'row' : 'column' }}>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Cover url={imageUrl(player.image)} size={Math.max(cover, 120)} />
          </View>
          <View style={{ flex: landscape ? 1 : undefined, justifyContent: 'center', gap: space.lg, padding: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.sm }}>
              <View style={{ flex: 1 }}>
                <Text variant="title" accessibilityRole="header" numberOfLines={2}>
                  {player.title}
                </Text>
                <Text variant="heading" color="secondary" numberOfLines={1}>
                  {player.artist}
                </Text>
              </View>
              <IconButton
                glass
                icon="open"
                label="Open in Spotify"
                onPress={() => Linking.openURL(webLink(player.uri))}
              />
            </View>
            <Deck>
              <Scrubber
                id={player.uri}
                durationMs={player.durationMs}
                isPlaying={player.isPlaying}
                getPosition={getSpotifyPosition}
                onSeek={player.canSeek ? seek : undefined}
              />
              <KeyRow>
                <Key
                  label="Previous song"
                  height={84}
                  disabled={!player.canPrevious}
                  onPress={() => spotify((remote) => remote.previous())}
                >
                  <Icon name="previous" size={44} />
                </Key>
                <Key
                  label={player.isPlaying ? 'Pause' : 'Play'}
                  tone="solid"
                  flex={1.7}
                  height={84}
                  cornerRadius={player.isPlaying ? radius.key : 42}
                  onPress={() => spotify((remote) => (player.isPlaying ? remote.pause() : remote.resume()))}
                >
                  <PlayPauseIcon isPlaying={player.isPlaying} size={60} color="onAccent" />
                </Key>
                <Key
                  label="Next song"
                  height={84}
                  disabled={!player.canNext}
                  onPress={() => spotify((remote) => remote.next())}
                >
                  <Icon name="next" size={44} />
                </Key>
              </KeyRow>
            </Deck>
          </View>
        </View>
      )}
    </View>
  );
}
