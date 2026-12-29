import { Image, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Paint, useTheme } from '@/theme';
import { initial, signature } from '@/utils/library';

type Song = { id: string | null; title: string; artist: string };

type Props = {
  song: Song;
  size: number;
  /** On a record: the app's logo takes the place of the letter. */
  logo?: boolean;
};

/** The cover in the song's file. A letter too big for its square shows through when there is none. */
export function Cover({ song, size, logo }: Props) {
  const { poster } = useTheme();
  const name = signature(song);
  // Bright in the dark theme too, as a cover would be.
  const colors = poster(name, false);
  const letter = size * 1.5;
  return (
    <Paint value={colors}>
      <View aria-hidden style={{ width: size, height: size, overflow: 'hidden', backgroundColor: colors.near }}>
        {logo ? (
          <Logo size={size} color={colors.accent} />
        ) : (
          <Text
            variant="poster"
            allowFontScaling={false}
            style={{ position: 'absolute', left: size * 0.1, top: -size * 0.1, fontSize: letter, lineHeight: letter }}
          >
            {initial(name)}
          </Text>
        )}
        <Image
          source={{ uri: `content://media/external/audio/media/${song.id}/albumart` }}
          resizeMethod="resize"
          style={StyleSheet.absoluteFill}
        />
      </View>
    </Paint>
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
