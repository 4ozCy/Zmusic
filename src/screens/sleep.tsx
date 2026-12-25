import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine } from 'zmusic-engine';

import { ListRow } from '@/components/list-row';
import { Text } from '@/components/text';
import { useSleepLabel } from '@/hooks/use-sleep-label';
import { space } from '@/theme';

const choices = [15, 30, 45, 60, 90];

export function Sleep() {
  const insets = useSafeAreaInsets();
  const kind = useEngine('sleepTimer')?.kind ?? 'off';
  const label = useSleepLabel();
  const pick = (action: () => void) => () => {
    action();
    router.back();
  };
  return (
    <View style={{ paddingTop: space.xl, paddingBottom: insets.bottom + space.sm }}>
      <View style={{ paddingHorizontal: space.edge, paddingBottom: space.md }}>
        <Text variant="heading" accessibilityRole="header">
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
    </View>
  );
}
