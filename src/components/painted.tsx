import type { ViewProps } from 'react-native';
import Animated, { type AnimatedProps } from 'react-native-reanimated';

import { duration, easeOut } from '@/motion';
import { Paint, poster, useTheme } from '@/theme';

/** A block in the two colors that belong to `name`. A new name fades it to the next pair. */
export function Painted({ name, style, ...props }: AnimatedProps<ViewProps> & { name: string }) {
  const colors = poster(name, useTheme().isDark);
  return (
    <Paint value={colors}>
      <Animated.View
        {...props}
        style={[
          style,
          {
            backgroundColor: colors.background,
            transitionProperty: 'backgroundColor',
            transitionDuration: duration.move,
            transitionTimingFunction: easeOut,
          },
        ]}
      />
    </Paint>
  );
}
