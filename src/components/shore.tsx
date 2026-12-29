import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShoreView, useEngine } from 'zmusic-engine';

import { Paint, space, useInk, useTheme } from '@/theme';

/** The room for the waves. `ShoreView.kt` has the same one. */
const WAVES = 20;

/** A block of ink along the bottom of the screen, with waves on top, which swell at `crest`. Some styles have steps or a straight edge there. */
export function Shore({ crest = -1, children }: { crest?: number; children: React.ReactNode }) {
  const { isDark, shore } = useTheme();
  const ink = useInk();
  const insets = useSafeAreaInsets();
  const playing = useEngine('player')?.isPlaying ?? false;
  return (
    <Paint value={ink}>
      <ShoreView
        pointerEvents="none"
        fill={ink.onAccent}
        // On a dark screen the ink alone doesn't stand out.
        edge={isDark ? ink.accent : ink.onAccent}
        crest={crest}
        shape={shore}
        playing={playing}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={{
          paddingTop: WAVES,
          paddingBottom: Math.max(insets.bottom, space.sm),
          paddingLeft: insets.left + space.md,
          paddingRight: insets.right + space.md,
        }}
      >
        {children}
      </View>
    </Paint>
  );
}
