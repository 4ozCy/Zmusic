import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { engine } from 'zmusic-engine';

import { Slider } from '@/components/slider';
import { Text } from '@/components/text';
import { space } from '@/theme';
import { clock } from '@/utils/format';

export function Scrubber({ durationMs, isPlaying }: { durationMs: number; isPlaying: boolean }) {
  const [position, setPosition] = useState(0);
  /** Where the finger is. The song keeps playing from its old place until the finger lifts. */
  const [dragged, setDragged] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    const read = async () => {
      const ms = await engine.getPosition();
      if (mounted) setPosition(ms);
    };
    read();
    // Paused, the position only moves by a seek from outside (a headset, the notification).
    const timer = setInterval(read, isPlaying ? 250 : 1000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [isPlaying]);

  const shown = Math.min(dragged ?? position, durationMs);
  return (
    <View style={{ paddingHorizontal: space.edge }}>
      <Slider
        label="Position in the song"
        value={shown}
        min={0}
        max={Math.max(durationMs, 1)}
        onChange={setDragged}
        onRelease={() => {
          if (dragged === null) return;
          engine.seek(dragged);
          setPosition(dragged);
          setDragged(null);
        }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text variant="small" color="secondary">
          {clock(shown)}
        </Text>
        <Text variant="small" color="secondary">
          {clock(durationMs)}
        </Text>
      </View>
    </View>
  );
}
