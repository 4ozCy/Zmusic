import type { ViewProps } from 'react-native';
import Animated, { type AnimatedProps } from 'react-native-reanimated';

import { duration, easeOut } from '@/motion';
import { Paint, useTheme } from '@/theme';

/** A block in the colors that belong to `name`. A new name fades it to the next ones. */
export function Painted({ name, style, ...props }: AnimatedProps<ViewProps> & { name: string }) {
  const { isDark, poster } = useTheme();
  const colors = poster(name, isDark);
  return (
    <Paint value={colors}>
      <Animated.View
        {...props}
        style={[
          style,
          {
            backgroundColor: colors.near,
            transitionProperty: 'backgroundColor',
            transitionDuration: duration.move,
            transitionTimingFunction: easeOut,
          },
        ]}
      />
    </Paint>
  );
}
