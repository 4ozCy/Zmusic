import { View } from 'react-native';

import { PlayingBars } from '@/components/playing-bars';
import { Text } from '@/components/text';
import { Paint, poster, radius } from '@/theme';
import { initial } from '@/utils/library';

const SIZE = 48;
const LETTER = SIZE * 1.5;

/** Stands in for a cover: a letter too big for its square. The current song shows the bars. */
export function Sleeve({ name, isCurrent }: { name: string; isCurrent: boolean }) {
  // Bright in the dark theme too: it's what a cover would be.
  const colors = poster(name, false);
  return (
    <Paint value={colors}>
      <View
        aria-hidden
        style={{
          width: SIZE,
          height: SIZE,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius.sm,
          overflow: 'hidden',
          backgroundColor: colors.near,
        }}
      >
        {isCurrent ? (
          <PlayingBars />
        ) : (
          <Text
            variant="poster"
            allowFontScaling={false}
            style={{ position: 'absolute', left: SIZE * 0.1, top: -SIZE * 0.1, fontSize: LETTER, lineHeight: LETTER }}
          >
            {initial(name)}
          </Text>
        )}
      </View>
    </Paint>
  );
}
