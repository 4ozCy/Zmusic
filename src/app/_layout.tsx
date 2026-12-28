import { router, Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { engine, useEngine } from 'zmusic-engine';

import { useMusicAccess } from '@/hooks/use-music-access';
import { Welcome } from '@/screens/welcome';
import { Paint, poster, useTheme } from '@/theme';
import { signature } from '@/utils/library';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isDark, colors: house } = useTheme();
  const player = useEngine('player');
  const playing = player?.id ? player : null;
  const colors = playing ? poster(signature(playing), isDark) : house;
  return (
    <Paint value={colors}>
      <App />
    </Paint>
  );
}

function App() {
  const { colors, isDark } = useTheme();
  const { access, request } = useMusicAccess();
  const ready = access !== 'checking';
  // Stays until its last animation ends.
  const [welcome, setWelcome] = useState(false);
  if (ready && access !== 'granted' && !welcome) setWelcome(true);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    engine.wake();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') engine.wake();
    });
    return () => subscription.remove();
  }, []);

  if (!ready) return null;

  const base = isDark ? DarkTheme : DefaultTheme;
  const sheet = {
    presentation: 'formSheet',
    sheetAllowedDetents: 'fitToContents',
    contentStyle: { backgroundColor: 'transparent' },
  } as const;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemeProvider
        value={{
          ...base,
          colors: {
            ...base.colors,
            primary: colors.accent,
            background: colors.background,
            card: colors.background,
            text: colors.text,
            border: colors.line,
          },
        }}
      >
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {access === 'granted' && !welcome ? (
          <>
            <Stack screenOptions={{ headerShown: false, animation: 'ios_from_right' }}>
              {/* A record or a sleeve flies in from the last screen, so the rest only fades. */}
              <Stack.Screen name="player" options={{ animation: 'fade' }} />
              <Stack.Screen name="artist/[name]" options={{ animation: 'fade' }} />
              <Stack.Screen name="album/[id]" options={{ animation: 'fade' }} />
              <Stack.Screen name="queue" options={{ animation: 'slide_from_bottom' }} />
              <Stack.Screen name="song/[id]" options={sheet} />
              <Stack.Screen name="sleep" options={sheet} />
              <Stack.Screen name="update" options={sheet} />
            </Stack>
            <UpdatePrompt />
          </>
        ) : (
          <Welcome
            blocked={access === 'blocked'}
            leaving={access === 'granted'}
            onAllow={request}
            onGone={() => setWelcome(false)}
          />
        )}
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

/** Opens the update sheet once for each new version. After that, Settings still lists it. */
function UpdatePrompt() {
  const update = useEngine('update');
  const version = update?.status === 'available' ? update.version : null;
  useEffect(() => {
    if (version) router.push('/update');
  }, [version]);
  return null;
}
