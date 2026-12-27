import { router } from 'expo-router';
import { View } from 'react-native';
import { engine, useEngine } from 'zmusic-engine';

import { ListRow } from '@/components/list-row';
import { Sheet } from '@/components/sheet';
import { Text } from '@/components/text';
import { useSleepLabel } from '@/hooks/use-sleep-label';
import { space } from '@/theme';

const choices = [15, 30, 45, 60, 90];

export function Sleep() {
  const kind = useEngine('sleepTimer')?.kind ?? 'off';
  const label = useSleepLabel();
  const pick = (action: () => void) => () => {
    action();
    router.back();
  };
  return (
    <Sheet>
      <View style={{ paddingHorizontal: space.edge, paddingBottom: space.md }}>
        <Text variant="title" accessibilityRole="header">
          Sleep timer
        </Text>
        <Text color="secondary">
          {kind === 'at' ? `Music pauses in ${label}` : kind === 'endOfSong' ? 'Music pauses after this song' : 'Pause the music after'}
        </Text>
      </View>
      {choices.map((minutes) => (
        <ListRow key={minutes} title={`${minutes} minutes`} onPress={pick(() => engine.sleepIn(minutes))} />
      ))}
      <ListRow title="End of this song" onPress={pick(() => engine.sleepAtEndOfSong())} />
      {kind !== 'off' && <ListRow title="Turn off timer" color="accent" onPress={pick(() => engine.cancelSleepTimer())} />}
    </Sheet>
  );
}
