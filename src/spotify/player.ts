import { usePathname } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { Alert, Linking } from 'react-native';
import { spotifyRemote, watchEngine, type SpotifyPlayer, type SpotifyProblem } from 'zmusic-engine';

let player: SpotifyPlayer | null = null;
let ownPlays = false;
/** Spotify was the last to play. It stays true while both are paused, so Play resumes the right one. */
let isLast = false;
const listeners = new Set<() => void>();

function update() {
  isLast = !!player?.isPlaying || (isLast && !ownPlays);
  listeners.forEach((listener) => listener());
}

spotifyRemote.addListener('player', ({ value }) => {
  player = value;
  update();
});
watchEngine('player', ({ isPlaying }) => {
  ownPlays = isPlaying;
  update();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** What the Spotify app plays, or null while Zmusic isn't connected to it. */
export function useSpotifyPlayer(): SpotifyPlayer | null {
  return useSyncExternalStore(subscribe, () => player);
}

/** The Spotify song, while the bar and the colors are for it: it played last, or the user is in the Spotify tab. */
export function useSpotifyInFront(): SpotifyPlayer | null {
  const song = useSpotifyPlayer();
  const last = useSyncExternalStore(subscribe, () => isLast);
  const inSpotify = usePathname().startsWith('/spotify');
  return last || inSpotify ? song : null;
}

/** Spotify reports the position when something changes. In between, the clock tells the rest. */
export async function getSpotifyPosition(): Promise<number> {
  if (!player) return 0;
  return player.positionMs + (player.isPlaying ? Date.now() - player.at : 0);
}

const problems: Record<SpotifyProblem, [title: string, body: string]> = {
  NOT_INSTALLED: ['Spotify isn’t on this phone', 'Zmusic plays Spotify songs through the Spotify app.'],
  NOT_LOGGED_IN: ['Sign in to the Spotify app', 'Open Spotify, sign in there, then come back.'],
  NOT_ALLOWED: [
    'Spotify didn’t let Zmusic in',
    'Check that your app on Spotify’s developer site has the package name and the fingerprint of this Zmusic, and that you allowed Zmusic when Spotify asked.',
  ],
  OFFLINE: ['Spotify is offline', 'Turn off offline mode in the Spotify app, or check your internet.'],
  NO_ANSWER: ['Spotify didn’t answer', 'Open the Spotify app once, then try again.'],
  FAILED: ['Spotify couldn’t do that', 'Picking songs needs Spotify Premium. If you have it, open the Spotify app once and try again.'],
};

/** Sends a command to the Spotify app and tells the user what to do if it fails. */
export async function spotify(command: (remote: typeof spotifyRemote) => Promise<void>) {
  try {
    await command(spotifyRemote);
  } catch (e) {
    const code = (e as { code?: string }).code as SpotifyProblem;
    const [title, body] = problems[code] ?? problems.FAILED;
    const store = 'https://play.google.com/store/apps/details?id=com.spotify.music';
    Alert.alert(title, body, [
      { text: 'Close', style: 'cancel' },
      code === 'NOT_INSTALLED'
        ? { text: 'Get Spotify free', onPress: () => Linking.openURL(store) }
        : { text: 'Open Spotify', onPress: () => Linking.openURL('https://open.spotify.com') },
    ]);
  }
}
