import { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, ToastAndroid, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine, type LogEntry, type LogLevel } from 'zmusic-engine';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Empty } from '@/components/empty';
import { Text } from '@/components/text';
import { isSerious, markErrorsSeen } from '@/hooks/use-serious-errors';
import { space, useTheme } from '@/theme';

const filters: { title: string; levels: LogLevel[] }[] = [
  { title: 'All', levels: ['Info', 'Warn', 'Error', 'Fatal'] },
  { title: 'Errors', levels: ['Error', 'Fatal'] },
  { title: 'Warnings', levels: ['Warn'] },
  { title: 'Info', levels: ['Info'] },
];

export function BugLog() {
  const insets = useSafeAreaInsets();
  const entries = useEngine('bugLog');
  const [filter, setFilter] = useState(0);

  useEffect(() => {
    if (entries) markErrorsSeen(entries);
  }, [entries]);

  if (!entries) return null;
  if (entries.length === 0) return <Empty title="Nothing logged" body="If something fails, the details show up here." />;

  const { levels } = filters[filter];
  const shown = entries.filter((entry) => levels.includes(entry.level)).sort((a, b) => b.id - a.id);
  return (
    <View style={{ flex: 1 }}>
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.edge, paddingVertical: space.sm }}
        >
          {filters.map(({ title, levels: wanted }, i) => (
            <Chip
              key={title}
              title={`${title} ${entries.filter((entry) => wanted.includes(entry.level)).length}`}
              selected={i === filter}
              onPress={() => setFilter(i)}
            />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={shown}
        keyExtractor={(entry) => String(entry.id)}
        renderItem={({ item }) => <Entry entry={item} />}
        ListEmptyComponent={<Empty title="Nothing here" body="No entries of this kind." />}
        contentContainerStyle={{ paddingVertical: space.sm }}
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: space.md,
          paddingHorizontal: space.edge,
          paddingTop: space.md,
          paddingBottom: insets.bottom + space.md,
        }}
      >
        <Button
          title="Copy"
          disabled={shown.length === 0}
          onPress={() => {
            engine.copyBugLog(levels);
            ToastAndroid.show('Copied', ToastAndroid.SHORT);
          }}
        />
        <Button title="Clear log" variant="secondary" onPress={() => engine.clearBugLog()} />
      </View>
    </View>
  );
}

function Entry({ entry }: { entry: LogEntry }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const serious = isSerious(entry);
  const time = new Date(entry.timeMs).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: entry.detail ? open : undefined }}
      disabled={!entry.detail}
      onPress={() => setOpen(!open)}
      style={({ pressed }) => ({
        gap: 2,
        paddingHorizontal: space.edge,
        paddingVertical: space.md,
        backgroundColor: pressed ? colors.pressed : 'transparent',
      })}
    >
      <Text variant="small" color={serious ? 'danger' : 'secondary'}>
        {`${entry.level}, ${entry.source}, ${time}`}
      </Text>
      <Text>{entry.message}</Text>
      {entry.detail && (
        <Text variant="small" color={open ? 'secondary' : 'accent'} selectable={open}>
          {open ? entry.detail : 'Show details'}
        </Text>
      )}
    </Pressable>
  );
}
