import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

/** The line a style draws around a block of color. Put it last in the block. */
export function Edge({ cornerRadius }: { cornerRadius: number }) {
  const { colors, look } = useTheme();
  const line = {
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
  }[look];
  return line && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: cornerRadius }, line]} />;
}
