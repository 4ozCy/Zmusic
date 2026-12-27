import { StyleSheet, type ViewProps } from 'react-native';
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
 * A pane of liquid glass: it bends and blurs what's behind it. For controls that float, not for
 * content. `palette.test.ts` checks that text on it is readable at these strengths.
 */
export function Glass({ cornerRadius, thick, style, children, ...props }: Props) {
  const { colors, isDark } = useTheme();
  return (
    <Animated.View
      {...props}
      style={[{ borderRadius: cornerRadius, boxShadow: isDark ? '0 8px 28px #00000059' : '0 8px 28px #0000002B' }, style]}
    >
      <GlassView
        pointerEvents="none"
        cornerRadius={cornerRadius}
        tint={colors.glass}
        strength={thick ? 0.68 : isDark ? 0.5 : 0.4}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </Animated.View>
  );
}
