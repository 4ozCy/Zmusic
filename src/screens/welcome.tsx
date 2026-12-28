import { Linking, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TunnelView } from 'zmusic-engine';

import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Rise } from '@/components/rise';
import { Text } from '@/components/text';
import { asksTwice } from '@/hooks/use-music-access';
import { duration, easeOut } from '@/motion';
import { overhang, Paint, radius, space, useTheme } from '@/theme';
import { palettes } from '@/utils/palette';

const NAME = 'Zmusic';
/** Its width in the poster typeface, as a multiple of the font size. */
const NAME_WIDTH = 2.7;
const bright = palettes.map(({ light }) => light.near);
const deep = palettes.map(({ light }) => light.accent);
/** The darkest one: `palette.test.ts` checks that it's readable on each ring. */
const ink = palettes[0];

type Props = {
  /** Android won't ask again. */
  blocked: boolean;
  /** The user let Zmusic in. */
  leaving: boolean;
  onAllow: () => void;
  onGone: () => void;
};

/**
 * The first screen, until the user lets Zmusic read their audio files: a tunnel of rings in all the
 * app's colors. Then you fly through it into the app.
 */
export function Welcome({ blocked, leaving, onAllow, onGone }: Props) {
  const { colors, isDark } = useTheme();
  const words = ink[isDark ? 'dark' : 'light'];
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const landscape = width > height;
  const column = (landscape ? width * 0.46 : width) - 2 * space.edge;
  const size = Math.min(column / NAME_WIDTH, 160);
  // The words and the button take about this much.
  const free = height - insets.top - insets.bottom - size - 40 - 190 * fontScale;
  const disc = landscape ? height * 0.6 : Math.min(width * 0.56, Math.max(free * 0.62, width * 0.3));
  return (
    <View style={{ flex: 1, justifyContent: landscape ? 'center' : 'flex-end' }}>
      <TunnelView
        aria-hidden
        bands={isDark ? deep : bright}
        edges={bright}
        cover={colors.background}
        middleX={landscape ? width * 0.74 : width / 2}
        middleY={landscape ? height / 2 : insets.top + Math.max(free / 2, disc / 2)}
        disc={disc}
        leaving={leaving}
        onGone={onGone}
        style={StyleSheet.absoluteFill}
      >
        <Record song={{ id: null, title: '', artist: NAME }} size={disc} spinning />
      </TunnelView>
      <Paint value={words}>
        <Animated.View
          pointerEvents={leaving ? 'none' : 'box-none'}
          style={{
            flexShrink: 1,
            opacity: leaving ? 0 : 1,
            transitionProperty: 'opacity',
            transitionDuration: duration.state,
            transitionTimingFunction: easeOut,
          }}
        >
          <ScrollView
            style={{ flexGrow: 0, width: insets.left + column + 2 * space.edge }}
            contentContainerStyle={{
              gap: space.md,
              paddingLeft: insets.left + space.edge,
              paddingRight: space.edge,
              paddingTop: insets.top,
              paddingBottom: insets.bottom + space.xl,
            }}
          >
            <View accessible accessibilityRole="header" accessibilityLabel={NAME} style={{ flexDirection: 'row' }}>
              {[...NAME].map((letter, i) => (
                <Rise key={i} order={i}>
                  <Text variant="poster" allowFontScaling={false} style={{ fontSize: size, lineHeight: size, ...overhang(size) }}>
                    {/* Android cuts the c off at the edge of its box. The space makes room. */}
                    {letter === 'c' ? 'c\u00A0' : letter}
                  </Text>
                </Rise>
              ))}
            </View>
            <Rise order={6} style={{ gap: space.xs }}>
              <Text variant="label">{'Plays the songs on this phone.\nNo account, no ads.'}</Text>
              <Text>
                {blocked
                  ? 'Android won’t ask again. Open the app settings, tap Permissions, and allow music and audio.'
                  : asksTwice
                    ? 'Android asks about notifications first, then about your music. Your songs stay on the phone.'
                    : 'Android will ask if Zmusic may read your files. Your songs stay on the phone.'}
              </Text>
            </Rise>
            <Rise order={7}>
              <Press
                label={blocked ? 'Open app settings' : 'Allow access to music'}
                onPress={blocked ? () => Linking.openSettings() : onAllow}
                style={{
                  minHeight: 64,
                  padding: space.md,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: radius.full,
                  backgroundColor: words.accent,
                }}
              >
                <Text variant="key" color="onAccent">
                  {blocked ? 'Open app settings' : 'Allow access to music'}
                </Text>
              </Press>
            </Rise>
          </ScrollView>
        </Animated.View>
      </Paint>
    </View>
  );
}
