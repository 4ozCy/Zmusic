import { AuthRequest, exchangeCodeAsync, refreshAsync, TokenError, type TokenResponse } from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { spotifyRemote } from 'zmusic-engine';

/** The user adds this to their app on Spotify's site. It has to match to the letter. */
export const redirectUri = 'zmusic://spotify';

const endpoints = {
  authorizationEndpoint: 'https://accounts.spotify.com/authorize',
  tokenEndpoint: 'https://accounts.spotify.com/api/token',
};
const scopes = ['app-remote-control', 'user-library-read', 'playlist-read-private', 'playlist-read-collaborative'];

type Tokens = { access: string; refresh: string; expiresAt: number };

/** `tokens` is null when Spotify ended the sign-in. The Client ID stays, so signing in again is one tap. */
type Account = { clientId: string; tokens: Tokens | null };

const KEY = 'spotify';
const listeners = new Set<() => void>();
/** Undefined until the phone's secure storage has answered. */
let account: Account | null | undefined;

function show(next: Account | null) {
  account = next;
  if (next?.tokens) spotifyRemote.setApp(next.clientId, redirectUri);
  listeners.forEach((listener) => listener());
}

async function save(next: Account) {
  show(next);
  await SecureStore.setItemAsync(KEY, JSON.stringify(next));
}

// A phone that can't decrypt what it stored has to sign in again.
SecureStore.getItemAsync(KEY).then(
  (stored) => show(stored ? JSON.parse(stored) : null),
  () => show(null),
);

export function useSpotifyAccount() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => account,
  );
}

function tokensFrom(response: TokenResponse, refresh?: string): Tokens {
  return {
    access: response.accessToken,
    refresh: response.refreshToken ?? refresh ?? '',
    expiresAt: Date.now() + (response.expiresIn ?? 3600) * 1000,
  };
}

/** Opens Spotify's sign-in page. Resolves to what went wrong, or to null, also when the user turns back. */
export async function signIn(clientId: string): Promise<string | null> {
  try {
    const request = new AuthRequest({ clientId, redirectUri, scopes });
    const result = await request.promptAsync(endpoints);
    if (result.type === 'error') {
      return result.params.error === 'access_denied' ? null : `Spotify said “${result.params.error}”. Check the steps above.`;
    }
    if (result.type !== 'success') return null;
    const response = await exchangeCodeAsync(
      { clientId, redirectUri, code: result.params.code, extraParams: { code_verifier: request.codeVerifier ?? '' } },
      endpoints,
    );
    await save({ clientId, tokens: tokensFrom(response) });
    return null;
  } catch (e) {
    return e instanceof TokenError
      ? `Spotify said “${e.code}”. Check the Client ID and the redirect URI.`
      : 'Couldn’t reach Spotify. Check your internet and try again.';
  }
}

/** Deletes all that Zmusic keeps from Spotify. The music in the Spotify app plays on. */
export async function signOut() {
  spotifyRemote.forget();
  show(null);
  await SecureStore.deleteItemAsync(KEY);
}

let refreshing: Promise<string> | null = null;

/** An access token that works. Pass the one Spotify just turned down as `refused` to get another. */
export async function accessToken(refused?: string): Promise<string> {
  const tokens = account?.tokens;
  if (!account || !tokens) throw new Error('Sign in to Spotify again.');
  if (tokens.access !== refused && tokens.expiresAt > Date.now() + 60_000) return tokens.access;
  // A refresh token works once, so requests that need a new one at the same time share the answer.
  refreshing ??= refresh(account, tokens).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function refresh(from: Account, { refresh }: Tokens): Promise<string> {
  try {
    const response = await refreshAsync({ clientId: from.clientId, refreshToken: refresh }, endpoints);
    const tokens = tokensFrom(response, refresh);
    // The user may have signed out while Spotify answered.
    if (account === from) await save({ ...from, tokens });
    return tokens.access;
  } catch (e) {
    if (!(e instanceof TokenError)) throw new Error('No connection to Spotify. Check your internet and try again.');
    // Spotify ends a sign-in after six months, or when the user removes Zmusic from their account.
    if (e.code === 'invalid_grant' && account === from) await save({ ...from, tokens: null });
    throw new Error('Your Spotify sign-in ended. Sign in again.');
  }
}
