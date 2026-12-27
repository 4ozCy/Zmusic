import { useRef } from 'react';
import { ActivityIndicator, FlatList, useWindowDimensions, View } from 'react-native';
import { engine, useEngine } from 'zmusic-engine';

import { useBottomSpace } from '@/components/docked';
import { LetterRail } from '@/components/letter-rail';
import { NoMusic } from '@/components/no-music';
import { SongRow, useSongRowHeight } from '@/components/song-row';
import { TabScreen } from '@/components/tab-screen';
import { Text } from '@/components/text';
import { space, type, useTheme } from '@/theme';
import { songs } from '@/utils/format';
import { groupByLetter, type LibraryRow } from '@/utils/library';

export function Library() {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const tracks = useEngine('tracks');
  const bottom = useBottomSpace();
  const list = useRef<FlatList<LibraryRow>>(null);
  const { rows, ordered, starts } = groupByLetter(tracks ?? []);
  const ids = ordered.map((track) => track.id);

  // Every height is known up front, so a jump to a letter lands in one step in a list of thousands.
  const songHeight = useSongRowHeight();
  const letterHeight = Math.ceil(type.title.lineHeight * fontScale) + space.xl;
  const heights = rows.map((row) => (row.kind === 'letter' ? letterHeight : songHeight));
  const offsets = [0];
  for (const height of heights) offsets.push(offsets[offsets.length - 1] + height);

  return (
    <TabScreen>
      <View style={{ paddingHorizontal: space.edge, paddingTop: space.xl, paddingBottom: space.sm }}>
        <Text variant="display" accessibilityRole="header">
          Library
        </Text>
        {ids.length > 0 && <Text color="secondary">{songs(ids.length)}</Text>}
      </View>
      {!tracks ? (
        <ActivityIndicator color={colors.secondary} style={{ padding: space.xxxl }} />
      ) : tracks.length === 0 ? (
        <NoMusic />
      ) : (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <FlatList
            ref={list}
            data={rows}
            keyExtractor={(row) => row.key}
            getItemLayout={(_, index) => ({ index, length: heights[index], offset: offsets[index] })}
            initialNumToRender={14}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: bottom }}
            renderItem={({ item }) =>
              item.kind === 'letter' ? (
                <View style={{ height: letterHeight, justifyContent: 'flex-end', paddingHorizontal: space.edge }}>
                  <Text variant="title" accessibilityRole="header">
                    {item.letter}
                  </Text>
                </View>
              ) : (
                <SongRow track={item.track} onPress={() => engine.play(ids, item.index, false)} />
              )
            }
          />
          {starts.length > 1 && (
            <LetterRail
              letters={starts.map((start) => start.letter)}
              bottom={bottom}
              onLetter={(i) => list.current?.scrollToOffset({ offset: offsets[starts[i].row], animated: false })}
            />
          )}
        </View>
      )}
    </TabScreen>
  );
}
