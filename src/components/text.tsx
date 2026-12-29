import { StyleSheet, Text as NativeText, type TextProps, type TextStyle } from 'react-native';

import { titles, type, useTheme, type ColorName } from '@/theme';

type Props = TextProps & { variant?: keyof typeof type; color?: ColorName };

export function Text({ variant = 'body', color = 'text', style, ...props }: Props) {
  const { colors, display, body } = useTheme();
  const { family, scale } = titles.includes(variant) ? display : body;
  const { fontSize = 0, ...rest } = StyleSheet.flatten([type[variant], style]) as TextStyle;
  return <NativeText {...props} style={{ fontFamily: family, color: colors[color], ...rest, fontSize: fontSize * scale }} />;
}
