import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { spotifyRemote } from 'zmusic-engine';

import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { SearchField } from '@/components/search-field';
import { SongLine } from '@/components/song-row';
import { SpotifyList, SpotifySongRow } from '@/components/spotify-list';
import { Cover, SpotifyLogo } from '@/components/spotify-parts';
import { TabScreen } from '@/components/tab-screen';
import { SpotifySetup } from '@/screens/spotify-setup';
import { LIKED } from '@/screens/spotify-songs';
import { signOut, useSpotifyAccount } from '@/spotify/account';
import { getPlaylists, search, usePages } from '@/spotify/api';
import { spotify } from '@/spotify/player';
import { space, useTheme } from '@/theme';
import { songs } from '@/utils/format';

/** Long enough to not send a request for each letter. */
const TYPING_MS = 400;

export function Spotify() {
  const { colors } = useTheme();
  const account = useSpotifyAccount();
  return (
    <TabScreen>
      {account === undefined ? (
        <ActivityIndicator color={colors.secondary} style={{ padding: space.xxxl }} />
      ) : account?.tokens ? (
        <Browse />
      ) : (
        <SpotifySetup savedId={account?.clientId} />
      )}
    </TabScreen>
  );
}

function Browse() {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');

  useEffect(() => {
    spotifyRemote.watch();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setSearched(query.trim()), TYPING_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const confirmSignOut = () =>
    Alert.alert('Disconnect Spotify?', 'Zmusic forgets your sign-in and your Client ID. Your Spotify account stays as it is.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Disconnect', style: 'destructive', onPress: signOut },
    ]);

  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: space.edge,
          paddingRight: space.md,
          paddingTop: space.md,
        }}
      >
        <SpotifyLogo width={148} />
        <IconButton glass icon="logout" label="Disconnect Spotify" onPress={confirmSignOut} />
      </View>
      <SearchField label="Search Spotify" placeholder="Search Spotify" value={query} onChange={setQuery} />
      {query.trim() !== '' && searched !== '' ? <Results query={searched} /> : <Playlists />}
    </>
  );
}

function Results({ query }: { query: string }) {
  const pages = usePages(query, (offset) => search(query, offset));
  return (
    <SpotifyList
      pages={pages}
      empty={`No match for “${query}”`}
      keyOf={(track) => String(track.index)}
      renderItem={(track) => (
        <SpotifySongRow track={track} onPress={() => spotify((remote) => remote.play(track.uri, null))} />
      )}
    />
  );
}

function Playlists() {
  const pages = usePages('playlists', getPlaylists);
  const open = (id: string, name: string) => router.push({ pathname: '/spotify/[id]', params: { id, name } });
  const chevron = (
    <View style={{ paddingHorizontal: space.md }}>
      <Icon name="chevronRight" color="secondary" />
    </View>
  );
  return (
    <SpotifyList
      pages={pages}
      empty="No playlists yet"
      keyOf={(playlist) => playlist.id}
      header={
        <SongLine
          title="Liked Songs"
          artist="The songs you saved on Spotify"
          isCurrent={false}
          art={<Cover url={null} icon="heart" size={48} />}
          onPress={() => open(LIKED, 'Liked Songs')}
        >
          {chevron}
        </SongLine>
      }
      renderItem={({ id, name, image, count }) => (
        <SongLine
          title={name}
          artist={count === null ? 'Playlist' : songs(count)}
          isCurrent={false}
          art={<Cover url={image} size={48} />}
          onPress={() => open(id, name)}
        >
          {chevron}
        </SongLine>
      )}
    />
  );
}
