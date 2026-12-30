import { Image, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { signature } from '@/utils/library';

type Song = { id: string | null; title: string; artist: string };

/** The cover in the song's file. The app's logo shows through when there is none. */
export function Cover({ song, size }: { song: Song; size: number }) {
  const { poster } = useTheme();
  // Bright in the dark theme too, as a cover would be.
  const { near, accent } = poster(signature(song), false);
  return (
    <View aria-hidden style={{ width: size, height: size, overflow: 'hidden', backgroundColor: near }}>
      <Logo size={size} color={accent} />
      <Image
        source={{ uri: `content://media/external/audio/media/${song.id}/albumart` }}
        resizeMethod="resize"
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

/** The heights of the logo's bars, as shares of the tallest. `TunnelView.kt` draws the same ones. */
const BARS = [0.36, 0.63, 1, 0.66, 0.36];

function Logo({ size, color }: { size: number; color: string }) {
  const tallest = size * 0.58;
  const wide = tallest * 0.119;
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: tallest * 0.085 }}>
      {BARS.map((share, i) => (
        <View key={i} style={{ width: wide, height: tallest * share, borderRadius: wide / 2, backgroundColor: color }} />
      ))}
    </View>
  );
}
