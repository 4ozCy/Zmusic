import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TunnelView, useEngine } from 'zmusic-engine';

import { Press } from '@/components/press';
import { Rise } from '@/components/rise';
import { Text } from '@/components/text';
import { asksTwice, type Access } from '@/hooks/use-music-access';
import { Paint, space, useTheme } from '@/theme';
import { themes } from '@/utils/palette';

/** The colors of the splash screen in `app.config.ts`, so its logo turns into the one here. */
const LOGO = {
  light: { ground: '#F7F7F8', ink: '#17181B', accent: '#A34E00' },
  dark: { ground: '#101113', ink: '#EFE8DF', accent: '#FFA45C' },
};
const { palettes } = themes.song;
const bright = palettes.map(({ light }) => light.near);
const deep = palettes.map(({ light }) => light.accent);
/** The darkest one: `palette.test.ts` checks that it's readable on each ring. */
const words = palettes[0];
/** How long you see the logo before Android's question covers it. */
const ASK = 1200;

type Props = { access: Access; onAllow: () => void; onGone: () => void };

/**
 * The logo dances in a tunnel of rings while the songs load, then you fly through it into the app. If
 * Zmusic may not read them yet, Android asks first.
 */
export function Loading({ access, onAllow, onGone }: Props) {
  const { isDark, radius } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const tracks = useEngine('tracks');
  const scan = useEngine('scan');
  const loaded = tracks !== undefined && (tracks.length > 0 || scan?.scanning === false);
  const [asked, setAsked] = useState(false);
  const [wordsHeight, setWordsHeight] = useState(0);
  const theme = isDark ? 'dark' : 'light';
  const landscape = width > height;
  const granted = access === 'granted';
  const talks = asked && !granted;

  useEffect(() => {
    if (access !== 'needed' || asked) return;
    const timer = setTimeout(() => {
      setAsked(true);
      onAllow();
    }, ASK);
    return () => clearTimeout(timer);
  }, [access, asked, onAllow]);

  const action = access === 'blocked' ? 'Open app settings' : 'Allow access to music';
  return (
    <View style={[StyleSheet.absoluteFill, { justifyContent: landscape ? 'center' : 'flex-end' }]}>
      <TunnelView
        accessible={!talks}
        accessibilityRole="progressbar"
        accessibilityLabel="Loading"
        bands={isDark ? deep : bright}
        edges={bright}
        {...LOGO[theme]}
        middleX={talks && landscape ? width * 0.74 : width / 2}
        middleY={talks && !landscape ? (height - wordsHeight + insets.top) / 2 : height / 2}
        leaving={granted && loaded}
        onShow={() => SplashScreen.hideAsync()}
        onGone={onGone}
        style={StyleSheet.absoluteFill}
      />
      {talks && (
        <Paint value={words[theme]}>
          <ScrollView
            onLayout={({ nativeEvent }) => setWordsHeight(nativeEvent.layout.height)}
            style={{ flexGrow: 0, width: landscape ? width * 0.5 : width }}
            contentContainerStyle={{
              gap: space.md,
              paddingLeft: insets.left + space.edge,
              paddingRight: space.edge,
              paddingTop: insets.top,
              paddingBottom: insets.bottom + space.xl,
            }}
          >
            <Rise order={0}>
              <Text variant="title" accessibilityRole="header">
                Let Zmusic read your music
              </Text>
            </Rise>
            <Rise order={1}>
              <Text>
                {access === 'blocked'
                  ? 'Android won’t ask again. Open the app settings, tap Permissions, and allow music and audio.'
                  : asksTwice
                    ? 'Android asks about notifications first, then about your music. Your songs stay on the phone.'
                    : 'Android will ask if Zmusic may read your files. Your songs stay on the phone.'}
              </Text>
            </Rise>
            <Rise order={2}>
              <Press
                label={action}
                onPress={access === 'blocked' ? () => Linking.openSettings() : onAllow}
                style={{
                  minHeight: 64,
                  padding: space.md,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: radius.full,
                  backgroundColor: words[theme].accent,
                }}
              >
                <Text variant="key" color="onAccent">
                  {action}
                </Text>
              </Press>
            </Rise>
          </ScrollView>
        </Paint>
      )}
    </View>
  );
}
