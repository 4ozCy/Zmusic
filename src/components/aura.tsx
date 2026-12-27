import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { GlassSource } from 'zmusic-engine';

import { easeOut } from '@/motion';
import { useTheme } from '@/theme';

const DRIFT = 700;

/**
 * The background of each screen: two large discs in the colors of the artist that plays. Their sharp
 * edges are what you see bend under the glass.
 */
export function Aura() {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.max(width, height) * 0.6;
  return (
    <GlassSource pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View aria-hidden style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <Wash color={colors.background} style={StyleSheet.absoluteFill} />
        <Disc color={colors.near} size={size} style={{ top: size * -0.36, right: size * -0.3 }} />
        <Disc color={colors.far} size={size * 0.8} style={{ bottom: size * -0.2, left: size * -0.22 }} />
      </View>
    </GlassSource>
  );
}

function Disc({ size, style, ...props }: { color: string; size: number; style: ViewStyle }) {
  const { isDark } = useTheme();
  return (
    <Wash
      {...props}
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        // Away from the text's color in both themes, so it only adds contrast.
        experimental_backgroundImage: isDark
          ? 'linear-gradient(200deg, #00000000 30%, #00000073)'
          : 'linear-gradient(200deg, #FFFFFF00 30%, #FFFFFF80)',
        ...style,
      }}
    />
  );
}

function Wash({ color, style }: { color: string; style: ViewStyle }) {
  return (
    <Animated.View
      style={[
        style,
        {
          backgroundColor: color,
          transitionProperty: 'backgroundColor',
          transitionDuration: DRIFT,
          transitionTimingFunction: easeOut,
        },
      ]}
    />
  );
}
