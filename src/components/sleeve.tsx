import { StyleSheet, View } from 'react-native';
import type { Track } from 'zmusic-engine';

import { Cover } from '@/components/cover';
import { PlayingBars } from '@/components/playing-bars';
import { Paint, touch, useTheme } from '@/theme';
import { signature } from '@/utils/library';

/** A song's cover in a list. The current song shows the bars. */
export function Sleeve({ song, isCurrent }: { song: Pick<Track, 'id' | 'title' | 'artist'>; isCurrent: boolean }) {
  const { poster, radius } = useTheme();
  const colors = poster(signature(song), false);
  return (
    <View aria-hidden style={{ borderRadius: radius.sm, overflow: 'hidden' }}>
      <Cover song={song} size={touch} />
      {isCurrent && (
        <Paint value={colors}>
          <View
            style={[
              StyleSheet.absoluteFill,
              { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.near },
            ]}
          >
            <PlayingBars />
          </View>
        </Paint>
      )}
    </View>
  );
}
