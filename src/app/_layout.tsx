import { router, Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Appearance, AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';
import { engine, useEngine } from 'zmusic-engine';

import { Curtain } from '@/components/curtain';
import { useMusicAccess } from '@/hooks/use-music-access';
import { Loading } from '@/screens/loading';
import { LookContext, Paint, useTheme, WearContext } from '@/theme';
import { signature } from '@/utils/library';
import { lookFrom, styles, type Look } from '@/utils/look';
import { themes } from '@/utils/palette';

SplashScreen.preventAutoHideAsync();

const modeOf = ({ style, mode }: Look) => (styles[style].alwaysDark ? 'dark' : mode);
/** Android's own parts, like the keyboard and the switches, follow this too. */
const setMode = (look: Look) => Appearance.setColorScheme(modeOf(look));
setMode(lookFrom(engine.getLook()));

export default function RootLayout() {
  const reducedMotion = useReducedMotion();
  const [look, setLook] = useState(() => lookFrom(engine.getLook()));
  /** The look that's on its way in, and the tap that started it. */
  const [next, setNext] = useState<{ look: Look; x: number; y: number } | null>(null);
  const put = (look: Look) => {
    setMode(look);
    setLook(look);
  };
  const wear = (change: Partial<Look>, x: number, y: number) => {
    const picked = { ...look, ...change };
    engine.setLook(picked);
    // A new grid changes nothing on the page you pick it from.
    if (reducedMotion || change.grid) put(picked);
    else setNext({ look: picked, x, y });
  };
  return (
    <LookContext value={look}>
      <WearContext value={wear}>
        <Dressed />
      </WearContext>
      {next && (
        <Curtain
          x={next.x}
          y={next.y}
          color={themes[next.look.theme].palettes[0][modeOf(next.look) === 'dark' ? 'dark' : 'light'].near}
          onCover={() => put(next.look)}
          onGone={() => setNext(null)}
        />
      )}
    </LookContext>
  );
}

/** The app in the colors of the artist that plays. */
function Dressed() {
  const { isDark, poster, colors: house } = useTheme();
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
  // Until its last animation ends.
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  useEffect(() => {
    engine.wake();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') engine.wake();
    });
    return () => subscription.remove();
  }, []);

  if (access === 'checking') return null;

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
        {access === 'granted' && (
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
            {!loading && <UpdatePrompt />}
          </>
        )}
        {/* Over the first screen, which gets ready under it. */}
        {(loading || access !== 'granted') && <Loading access={access} onAllow={request} onGone={() => setLoading(false)} />}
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
