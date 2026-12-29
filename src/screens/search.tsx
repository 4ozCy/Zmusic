import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { FlatList, ScrollView } from 'react-native';
import { engine, useEngine } from 'zmusic-engine';

import { useBottomSpace } from '@/components/docked';
import { Empty } from '@/components/empty';
import { Deck } from '@/components/key';
import { NoMusic } from '@/components/no-music';
import { Painted } from '@/components/painted';
import { Press } from '@/components/press';
import { SearchField } from '@/components/search-field';
import { SongRow, useSongRowHeight } from '@/components/song-row';
import { TabScreen } from '@/components/tab-screen';
import { Text } from '@/components/text';
import { space, useTheme } from '@/theme';
import { artistsOf, indexTracks, searchTracks } from '@/utils/library';

export function Search() {
  const { radius } = useTheme();
  const tracks = useEngine('tracks') ?? [];
  const [query, setQuery] = useState('');
  // Typing stays quick in a big library: the results may trail the text by a frame or two.
  const searched = useDeferredValue(query).trim();
  const index = indexTracks(tracks);
  const results = searchTracks(index, searched);
  const ids = results.map((track) => track.id);
  const height = useSongRowHeight();
  const bottom = useBottomSpace();

  return (
    <TabScreen>
      <SearchField
        label="Search your library"
        placeholder="Songs, artists or albums"
        value={query}
        onChange={setQuery}
      />
      {tracks.length === 0 ? (
        <NoMusic />
      ) : searched === '' ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: bottom, gap: space.md }}>
          <Text variant="heading" accessibilityRole="header" style={{ paddingHorizontal: space.sm }}>
            Artists with the most songs
          </Text>
          <Deck>
            {artistsOf(tracks).slice(0, 12).map(({ name }) => (
              <Press
                key={name}
                label={name}
                onPress={() => router.push({ pathname: '/artist/[name]', params: { name } })}
              >
                <Painted
                  name={name}
                  style={{ paddingHorizontal: space.lg, paddingVertical: space.md, borderRadius: radius.key }}
                >
                  <Text variant="title" numberOfLines={1}>
                    {name}
                  </Text>
                </Painted>
              </Press>
            ))}
          </Deck>
        </ScrollView>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(track) => track.id}
          getItemLayout={(_, i) => ({ index: i, length: height, offset: i * height })}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: bottom }}
          ListEmptyComponent={
            <Empty title={`No match for “${searched}”`} body="Check the spelling, or try one word from the title." />
          }
          renderItem={({ item, index: i }) => <SongRow track={item} onPress={() => engine.play(ids, i, false)} />}
        />
      )}
    </TabScreen>
  );
}
