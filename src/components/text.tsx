import { StyleSheet, Text as NativeText, type TextProps, type TextStyle } from 'react-native';

import { Ransom } from '@/components/ransom';
import { overhang, titles, type, useTheme, type ColorName } from '@/theme';

type Props = TextProps & { variant?: keyof typeof type; color?: ColorName };

export function Text({ variant = 'body', color = 'text', style, ...props }: Props) {
  const { colors, display, body, look } = useTheme();
  const isTitle = titles.includes(variant);
  const { family, scale } = isTitle ? display : body;
  const { fontSize = 0, ...rest } = StyleSheet.flatten([type[variant], style]) as TextStyle;
  if (look === 'scrapbook' && variant !== 'key' && isTitle && typeof props.children === 'string') {
    const { lineHeight = fontSize, letterSpacing, fontWeight, ...box } = rest;
    return (
      <Ransom {...props} fontSize={fontSize} lineHeight={lineHeight} style={box}>
        {props.children}
      </Ransom>
    );
  }
  // The tail of a "y" is long in some of the title fonts, and Android cuts it off at the edge of the box.
  const { padding, margin } = overhang(fontSize);
  const tail = isTitle && { paddingBottom: padding, marginBottom: margin };
  return <NativeText {...props} style={{ fontFamily: family, color: colors[color], ...tail, ...rest, fontSize: fontSize * scale }} />;
}
