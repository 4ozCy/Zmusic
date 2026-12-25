import { router, Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { engine, useEngine } from 'zmusic-engine';

import { useMusicAccess } from '@/hooks/use-music-access';
import { MusicAccess } from '@/screens/music-access';
import { displayFamily, Paint, useTheme, useTinted } from '@/theme';
import { signature } from '@/utils/library';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const player = useEngine('player');
  const colors = useTinted(player?.id ? signature(player) : null);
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
    headerShown: false,
    sheetAllowedDetents: 'fitToContents',
    sheetCornerRadius: 24,
    contentStyle: { backgroundColor: colors.surface },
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
        {access === 'granted' ? (
          <>
            <Stack
              screenOptions={{
                headerShadowVisible: false,
                headerStyle: { backgroundColor: colors.background },
                headerTintColor: colors.text,
                headerTitleStyle: { fontFamily: displayFamily, fontSize: 28, fontWeight: '800' },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="player" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
              <Stack.Screen name="queue" options={{ title: 'Queue' }} />
              <Stack.Screen name="equalizer" options={{ title: 'Equalizer' }} />
              <Stack.Screen name="settings" options={{ title: 'Settings' }} />
              <Stack.Screen name="bug-log" options={{ title: 'Bug log' }} />
              <Stack.Screen name="rename/[id]" options={{ title: 'Rename file' }} />
              <Stack.Screen name="song/[id]" options={sheet} />
              <Stack.Screen name="sleep" options={sheet} />
              <Stack.Screen name="update" options={sheet} />
            </Stack>
            <UpdatePrompt />
          </>
        ) : (
          <MusicAccess blocked={access === 'blocked'} onAllow={request} />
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
