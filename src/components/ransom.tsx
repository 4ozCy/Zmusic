import { Text, useWindowDimensions, View, type TextProps, type TextStyle, type ViewStyle } from 'react-native';

import { ransom } from '@/utils/ransom';

/** Of the font size, so a word on its scraps is as wide as `posterSize` expects. */
const SMALLER = 0.76;
/** A word with more letters may break. The rest never do: with a rounding error, the last letter dropped to its own line. */
const LONG = 12;
/** Room for a letter that tilts, where a long title is cut off. */
const TILT = 3;

type Props = TextProps & { children: string; fontSize: number; lineHeight: number; style: ViewStyle };

/**
 * A title in letters cut from magazines, each on its own scrap of paper.
 * shortcut: a title that's too long ends without an ellipsis. Measure it in `onLayout` if that confuses people.
 */
export function Ransom({ children, fontSize, lineHeight, style, numberOfLines, allowFontScaling, maxFontSizeMultiplier, accessibilityRole }: Props) {
  const { fontScale } = useWindowDimensions();
  const scale = allowFontScaling === false ? 1 : fontScale;
  const size = fontSize * SMALLER;
  const letter: TextStyle = { fontWeight: '800', lineHeight: lineHeight * 0.92, paddingHorizontal: size * 0.06, marginRight: size * -0.06, includeFontPadding: false };
  return (
    // TalkBack reads the title, not its letters.
    <View accessibilityLabel={children} accessibilityRole={accessibilityRole} style={style}>
      <View
        importantForAccessibility="no-hide-descendants"
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          columnGap: size * 0.32,
          margin: -TILT,
          padding: TILT,
          maxHeight: numberOfLines && Math.ceil(numberOfLines * lineHeight * scale) + 2 * TILT,
          overflow: numberOfLines ? 'hidden' : undefined,
        }}
      >
        {ransom(children).map((word, i) => (
          <View key={i} style={{ flexDirection: 'row', flexWrap: word.length > LONG ? 'wrap' : 'nowrap', maxWidth: '100%' }}>
            {word.map(({ text, paper: [paper, ink], cut, tilt }, j) => (
              <Text
                key={j}
                allowFontScaling={allowFontScaling}
                maxFontSizeMultiplier={maxFontSizeMultiplier}
                style={[letter, { fontFamily: cut.family, fontSize: size * cut.scale, color: ink, backgroundColor: paper, transform: [{ rotate: `${tilt}deg` }] }]}
              >
                {text}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
