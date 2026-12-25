import { useDeferredValue, useRef, useState, type ComponentRef } from 'react';
import { FlatList, ScrollView, TextInput, View } from 'react-native';
import { engine, useEngine } from 'zmusic-engine';

import { Chip } from '@/components/chip';
import { Empty } from '@/components/empty';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { NoMusic } from '@/components/no-music';
import { SongRow, useSongRowHeight } from '@/components/song-row';
import { TabScreen } from '@/components/tab-screen';
import { Text } from '@/components/text';
import { fontFamily, radius, space, type, useTheme } from '@/theme';
import { indexTracks, searchTracks, topArtists } from '@/utils/library';

export function Search() {
  const { colors } = useTheme();
  const tracks = useEngine('tracks') ?? [];
  const [query, setQuery] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  // Typing stays quick in a big library: the results may trail the text by a frame or two.
  const searched = useDeferredValue(query).trim();
  const index = indexTracks(tracks);
  const results = searchTracks(index, searched);
  const ids = results.map((track) => track.id);
  const height = useSongRowHeight();

  return (
    <TabScreen>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginHorizontal: space.lg,
          marginVertical: space.lg,
          paddingLeft: space.lg,
          borderRadius: radius.full,
          backgroundColor: colors.pressed,
        }}
      >
        <Icon name="search" color="secondary" />
        <TextInput
          ref={input}
          value={query}
          onChangeText={setQuery}
          placeholder="Songs, artists or albums"
          placeholderTextColor={colors.secondary}
          accessibilityLabel="Search your library"
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          cursorColor={colors.accent}
          selectionColor={colors.accent}
          style={{ ...type.body, lineHeight: undefined, fontFamily, color: colors.text, flex: 1, minHeight: 56, paddingHorizontal: space.md }}
        />
        {query !== '' && (
          <IconButton
            icon="close"
            label="Clear search"
            color="secondary"
            onPress={() => {
              setQuery('');
              input.current?.focus();
            }}
          />
        )}
      </View>
      {tracks.length === 0 ? (
        <NoMusic />
      ) : searched === '' ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.edge, gap: space.lg }}>
          <Text variant="heading" accessibilityRole="header">
            Artists with the most songs
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {topArtists(tracks, 12).map((artist) => (
              <Chip key={artist} title={artist} onPress={() => setQuery(artist)} />
            ))}
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(track) => track.id}
          getItemLayout={(_, i) => ({ index: i, length: height, offset: i * height })}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListEmptyComponent={
            <Empty title={`No match for “${searched}”`} body="Check the spelling, or try one word from the title." />
          }
          renderItem={({ item, index: i }) => <SongRow track={item} onPress={() => engine.play(ids, i, false)} />}
        />
      )}
    </TabScreen>
  );
}
