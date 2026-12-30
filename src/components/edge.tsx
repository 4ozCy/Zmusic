import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import type { StyleName } from '@/utils/look';

const SEAM = 5;
const SHINE =
  'linear-gradient(115deg, #FFFFFF00 66%, #FFFFFF2B 66%, #FFFFFF2B 80%, #FFFFFF00 80%, #FFFFFF00 84%, #FFFFFF2B 84%, #FFFFFF2B 88%, #FFFFFF00 88%)';

/** The line a style draws around a block of color. Put it last in the block. */
export function Edge({ cornerRadius }: { cornerRadius: number }) {
  const { colors, look } = useTheme();
  const lines: Record<StyleName, ViewStyle | null> = {
    liquid: null,
    block: { borderWidth: 2.5, borderColor: colors.text },
    // Light from the top left, as on an old button.
    pixel: {
      borderWidth: 4,
      borderTopColor: '#FFFFFF73',
      borderLeftColor: '#FFFFFF73',
      borderRightColor: '#00000059',
      borderBottomColor: '#00000059',
    },
    neon: { borderWidth: 1.5, borderColor: colors.accent },
    paper: { borderWidth: 1, borderColor: colors.text },
    // A seam in felt.
    christmas: { inset: SEAM, borderRadius: Math.max(0, cornerRadius - SEAM), borderWidth: 1.5, borderStyle: 'dashed', borderColor: `${colors.text}99` },
    halloween: { borderWidth: 2, borderBottomWidth: 6, borderColor: colors.text },
    summer: { borderWidth: 4, borderColor: '#FFFFFF8C' },
    // The shine on a cel, off to the side of the text.
    anime: { borderWidth: 2.5, borderColor: colors.text, experimental_backgroundImage: SHINE },
    // A print with a white border.
    scrapbook: { borderWidth: 5, borderColor: '#FFFDF6' },
  };
  const line = lines[look];
  return line && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: cornerRadius }, line]} />;
}
