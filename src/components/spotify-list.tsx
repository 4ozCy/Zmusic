import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Linking, View } from 'react-native';

import { Button } from '@/components/button';
import { useBottomSpace } from '@/components/docked';
import { Empty } from '@/components/empty';
import { IconButton } from '@/components/icon-button';
import { SongLine, useSongRowHeight } from '@/components/song-row';
import { Cover } from '@/components/spotify-parts';
import { Text } from '@/components/text';
import { useSpotifyAccount } from '@/spotify/account';
import { usePages } from '@/spotify/api';
import { webLink, type SpotifyTrack } from '@/spotify/parse';
import { useSpotifyPlayer } from '@/spotify/player';
import { space, useTheme } from '@/theme';

type Props<T> = {
  pages: ReturnType<typeof usePages<T>>;
  keyOf: (item: T) => string;
  renderItem: (item: T) => React.ReactElement;
  header?: React.ReactElement;
  /** What to say when Spotify has nothing. */
  empty: string;
};

/** A list that loads more as you scroll, and says so when Spotify doesn't answer. */
export function SpotifyList<T>({ pages, keyOf, renderItem, header, empty }: Props<T>) {
  const { colors } = useTheme();
  const height = useSongRowHeight();
  const { items, loading, error, more } = pages;
  const signedOut = !useSpotifyAccount()?.tokens;
  return (
    <FlatList
      data={items}
      keyExtractor={keyOf}
      renderItem={({ item }) => renderItem(item)}
      onEndReached={error ? undefined : more}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: useBottomSpace() }}
      ListHeaderComponent={header}
      ListEmptyComponent={loading || error ? undefined : <Empty title={empty} />}
      ListFooterComponent={
        error ? (
          <View style={{ padding: space.edge, gap: space.md, alignItems: 'flex-start' }}>
            <Text accessibilityLiveRegion="polite">{error.message}</Text>
            {signedOut ? (
              <Button title="Sign in" onPress={() => router.dismissTo('/spotify')} />
            ) : (
              <Button title="Try again" variant="secondary" onPress={more} />
            )}
          </View>
        ) : loading ? (
          <ActivityIndicator color={colors.secondary} style={{ height }} />
        ) : undefined
      }
    />
  );
}

export function SpotifySongRow({ track, onPress }: { track: SpotifyTrack; onPress: () => void }) {
  const isCurrent = useSpotifyPlayer()?.uri === track.uri;
  return (
    <SongLine
      title={track.title}
      artist={track.artist}
      isCurrent={isCurrent}
      art={<Cover url={track.image} size={48} />}
      onPress={onPress}
    >
      <IconButton
        icon="open"
        label={`Open ${track.title} in Spotify`}
        color="secondary"
        size={20}
        onPress={() => Linking.openURL(webLink(track.uri))}
      />
    </SongLine>
  );
}
