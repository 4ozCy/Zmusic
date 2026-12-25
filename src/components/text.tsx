import { Text as NativeText, type TextProps } from 'react-native';

import { fontFamily, type, useTheme, type ColorName } from '@/theme';

type Props = TextProps & { variant?: keyof typeof type; color?: ColorName };

export function Text({ variant = 'body', color = 'text', style, ...props }: Props) {
  const { colors } = useTheme();
  return <NativeText {...props} style={[{ fontFamily, color: colors[color] }, type[variant], style]} />;
}
