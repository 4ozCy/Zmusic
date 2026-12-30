import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated, { type AnimatedProps } from 'react-native-reanimated';
import { GlassView } from 'zmusic-engine';

import { useTheme } from '@/theme';

type Props = Omit<AnimatedProps<ViewProps>, 'children'> & {
  children?: React.ReactNode;
  cornerRadius: number;
  /** For glass that floats over lists and covers, where any color can pass behind the text. */
  thick?: boolean;
};

/**
 * A pane for controls that float, not for content. In the Liquid style it's glass that bends and blurs
 * what's behind it, and `palette.test.ts` checks that text on it is readable at these strengths. The
 * other styles have a solid one.
 */
export function Glass({ cornerRadius, thick, style, children, ...props }: Props) {
  const { colors, isDark, look } = useTheme();
  const liquid = look === 'liquid';
  const shadow = liquid ? (isDark ? '0 8px 28px #00000059' : '0 8px 28px #0000002B') : undefined;
  return (
    <Animated.View {...props} style={[{ borderRadius: cornerRadius, boxShadow: shadow }, style]}>
      {liquid ? (
        <GlassView
          pointerEvents="none"
          cornerRadius={cornerRadius}
          tint={colors.glass}
          strength={thick ? 0.68 : isDark ? 0.5 : 0.4}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Pane cornerRadius={cornerRadius} />
      )}
      {children}
    </Animated.View>
  );
}

/** The width of a line in the Pixel style. */
const PIXEL = 4;
/** The width of a stripe on a candy cane, and how many: enough for the widest pane. */
const STRIPE = 7;
const STRIPES = Array.from({ length: 110 }, (_, i) => i);

function Pane({ cornerRadius }: { cornerRadius: number }) {
  const { colors, look } = useTheme();
  const { accent, far, glass, near, text } = colors;
  if (look === 'pixel') {
    // Two boxes in a cross leave a notch at each corner.
    const box = (x: number, y: number, color: string) => (
      <View style={{ position: 'absolute', left: x, right: x, top: y, bottom: y, backgroundColor: color }} />
    );
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {box(PIXEL, 0, text)}
        {box(0, PIXEL, text)}
        {box(PIXEL, PIXEL, glass)}
      </View>
    );
  }
  if (look === 'christmas') {
    const stripes = STRIPES.map((i) => `${i % 2 ? glass : accent} ${i * STRIPE}px ${(i + 1) * STRIPE}px`).join();
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { padding: PIXEL, borderRadius: cornerRadius, experimental_backgroundImage: `linear-gradient(135deg, ${stripes})` }]}>
        <View style={{ flex: 1, borderRadius: Math.max(0, cornerRadius - PIXEL), backgroundColor: glass }} />
      </View>
    );
  }
  const face = {
    block: { borderWidth: 2.5, borderColor: text, boxShadow: `4px 4px 0 ${text}` },
    neon: { borderWidth: 1.5, borderColor: accent, boxShadow: `0 0 16px ${accent}66, inset 0 0 14px ${accent}26` },
    paper: { borderWidth: 1, borderColor: text },
    halloween: { borderWidth: 2, borderBottomWidth: 5, borderColor: accent, boxShadow: `0 0 18px ${accent}4D` },
    summer: { boxShadow: `inset 0 -5px 0 ${far}, 0 6px 18px #00000026` },
    anime: { borderWidth: 2.5, borderColor: text, boxShadow: `5px 5px 0 ${near}` },
    scrapbook: { boxShadow: '2px 4px 8px #00000040' },
    liquid: null,
  }[look];
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: cornerRadius, backgroundColor: glass }, face]}
    >
      {look === 'scrapbook' && <Tape />}
    </View>
  );
}

/** A strip that holds a piece of paper at the top. */
function Tape() {
  const { colors } = useTheme();
  return (
    <View
      style={{ position: 'absolute', top: -7, left: '34%', width: '32%', height: 15, backgroundColor: colors.far, opacity: 0.85, transform: [{ rotate: '-3deg' }] }}
    />
  );
}
