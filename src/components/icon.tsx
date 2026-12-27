import { Text } from 'react-native';

import { useTheme, type ColorName } from '@/theme';

// Material Symbols code points. The font is built into the app (see app.config.ts), so icons draw
// with the first frame. expo-symbols loads its font from JS, which made them blink in as rows mount.
const glyphs = {
  back: '\ue5c4',
  close: '\ue5cd',
  chevronDown: '\ue313',
  chevronRight: '\ue5cc',
  copy: '\ue14d',
  delete: '\ue872',
  edit: '\ue3c9',
  equalizer: '\ue01d',
  heart: '\ue87d',
  home: '\ue88a',
  library: '\ue030',
  logout: '\ue9ba',
  more: '\ue5d4',
  next: '\ue044',
  open: '\ue89e',
  pause: '\ue034',
  play: '\ue037',
  playLast: '\ue03b',
  playNext: '\ue05f',
  previous: '\ue045',
  queue: '\ue03d',
  repeat: '\ue040',
  repeatOne: '\ue041',
  search: '\ue8b6',
  settings: '\ue8b8',
  share: '\ue80d',
  shuffle: '\ue043',
  sleep: '\uef44',
  spotify: '\ue1b8',
};

export type IconName = keyof typeof glyphs;

/** Decorative: the control around it carries the label. Icons keep their size when text is enlarged. */
export function Icon({ name, size = 24, color = 'text' }: { name: IconName; size?: number; color?: ColorName }) {
  const { colors } = useTheme();
  return (
    <Text
      aria-hidden
      allowFontScaling={false}
      style={{
        fontFamily: 'MaterialSymbols_500Medium_Filled',
        fontSize: size,
        lineHeight: size,
        width: size,
        height: size,
        color: colors[color],
        includeFontPadding: false,
      }}
    >
      {glyphs[name]}
    </Text>
  );
}
