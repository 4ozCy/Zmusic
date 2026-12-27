import { Linking, View } from 'react-native';

import { Button } from '@/components/button';
import { SpotifyList, SpotifySongRow } from '@/components/spotify-list';
import { SpotifyLogo } from '@/components/spotify-parts';
import { Text } from '@/components/text';
import { getLikedSongs, getPlaylistSongs, Refused, usePages } from '@/spotify/api';
import { webLink } from '@/spotify/parse';
import { spotify } from '@/spotify/player';
import { space } from '@/theme';

/** The id the route uses for the songs the user saved, which Spotify doesn't treat as a playlist. */
export const LIKED = 'liked';

export function SpotifySongs({ id }: { id: string }) {
  const uri = id === LIKED ? null : `spotify:playlist:${id}`;
  const pages = usePages(id, (offset) => (uri ? getPlaylistSongs(id, offset) : getLikedSongs(offset)));
  // Spotify lists the songs of the user's own playlists only. It still plays the others.
  const hidden = uri !== null && pages.error instanceof Refused && [403, 404].includes(pages.error.status);

  const header = (
    <View style={{ gap: space.lg, paddingHorizontal: space.edge, paddingBottom: space.md, alignItems: 'flex-start' }}>
      <SpotifyLogo width={96} />
      {hidden && <Text>Spotify only shows the songs of playlists you made. You can still play this one.</Text>}
      {uri ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          <Button title="Play" icon="play" onPress={() => spotify((remote) => remote.play(uri, null))} />
          <Button title="Open Spotify" variant="secondary" onPress={() => Linking.openURL(webLink(uri))} />
        </View>
      ) : (
        <Text color="secondary">Tap a song to play it. After that, Spotify picks what comes next.</Text>
      )}
    </View>
  );

  return (
    <SpotifyList
      pages={hidden ? { ...pages, error: null, more: () => {} } : pages}
      header={header}
      empty={hidden ? '' : 'No songs here yet'}
      keyOf={(track) => String(track.index)}
      renderItem={(track) => (
        <SpotifySongRow
          track={track}
          onPress={() => spotify((remote) => (uri ? remote.play(uri, track.index) : remote.play(track.uri, null)))}
        />
      )}
    />
  );
}
