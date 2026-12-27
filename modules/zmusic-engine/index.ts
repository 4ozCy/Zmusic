import { requireNativeModule, requireNativeView, type NativeModule } from 'expo';
import { useSyncExternalStore } from 'react';
import type { ViewProps } from 'react-native';

export type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  dateAdded: number;
  fileName: string | null;
};

export type Player = {
  /** null when nothing is loaded. */
  id: string | null;
  title: string;
  artist: string;
  album: string;
  isPlaying: boolean;
  shuffle: boolean;
  repeatMode: 'off' | 'one' | 'all';
  durationMs: number;
  index: number;
  /** Up to six songs after this one, in the order they play. `index` is the place in the queue. */
  upNext: { index: number; id: string }[];
  queueLength: number;
  /** Goes up when the queue changes. Fetch the ids with `getQueue()` then. */
  queueVersion: number;
};

export type SleepTimer = { kind: 'off' } | { kind: 'endOfSong' } | { kind: 'at'; endsAt: number };

export type Equalizer = {
  enabled: boolean;
  gainsDb: number[];
  preampDb: number;
  bassDb: number;
  preset: string | null;
};

type Release = { version: string; notes: string; sizeBytes: number; needsPermission: boolean };

export type Update =
  | { status: 'idle' }
  | ({ status: 'available' | 'installing' } & Release)
  | ({ status: 'downloading'; progress: number } & Release)
  | ({ status: 'failed'; message: string } & Release);

export type LogLevel = 'Info' | 'Warn' | 'Error' | 'Fatal';

export type LogEntry = {
  id: number;
  timeMs: number;
  level: LogLevel;
  source: string;
  message: string;
  detail: string | null;
};

/** `cancelled` means the user said no to Android's own confirmation. */
export type FileChange =
  | { status: 'done'; fileName: string | null }
  | { status: 'cancelled' }
  | { status: 'failed'; message: string };

type EngineState = {
  tracks: Track[];
  scan: { scanning: boolean; error: string | null };
  player: Player;
  sleepTimer: SleepTimer;
  volumeShortcuts: boolean;
  equalizer: Equalizer;
  update: Update;
  bugLog: LogEntry[];
};

type EngineEvents = { [K in keyof EngineState]: (event: { value: EngineState[K] }) => void };

declare class ZmusicEngine extends NativeModule<EngineEvents> {
  readonly eqBands: string[];
  readonly eqPresets: string[];

  /** Call on launch and on each return to the app: picks up new files and checks for updates. */
  wake(): void;
  rescan(): void;

  play(ids: string[], start: number, shuffle: boolean): void;
  togglePlay(): void;
  next(): void;
  previous(): void;
  toggleShuffle(): void;
  cycleRepeat(): void;
  seek(ms: number): void;
  getPosition(): Promise<number>;

  getQueue(): Promise<string[]>;
  skipTo(index: number): void;
  removeFromQueue(index: number, id: string): void;
  playNext(id: string): void;
  addToQueue(id: string): void;

  sleepIn(minutes: number): void;
  sleepAtEndOfSong(): void;
  cancelSleepTimer(): void;
  setVolumeShortcuts(on: boolean): void;

  setEqEnabled(on: boolean): void;
  setEqPreset(label: string): void;
  setEqBand(band: number, db: number): void;
  setEqPreamp(db: number): void;
  setEqBass(db: number): void;
  resetEq(): void;

  share(id: string): void;
  /** Why this can't be the new file name, or null when it can. */
  nameProblem(input: string, fileName: string): string | null;
  rename(id: string, name: string): Promise<FileChange>;
  delete(id: string): Promise<FileChange>;

  installUpdate(): void;
  cancelUpdate(): void;
  postponeUpdate(): void;

  clearBugLog(): void;
  copyBugLog(levels: LogLevel[]): void;
}

export const engine = requireNativeModule<ZmusicEngine>('ZmusicEngine');

const values: Partial<EngineState> = {};
const listeners = new Map<keyof EngineState, Set<() => void>>();

/** Starts listening to `name` on first use and stays subscribed, so the value is there next time. */
function subscribe(name: keyof EngineState, onChange: () => void) {
  let set = listeners.get(name);
  if (!set) {
    const created = new Set<() => void>();
    listeners.set(name, (set = created));
    engine.addListener(name, ({ value }: { value: unknown }) => {
      Object.assign(values, { [name]: value });
      created.forEach((listener) => listener());
    });
  }
  const own = set;
  own.add(onChange);
  return () => void own.delete(onChange);
}

const subscribers = Object.fromEntries(
  (['tracks', 'scan', 'player', 'sleepTimer', 'volumeShortcuts', 'equalizer', 'update', 'bugLog'] as const).map(
    (name) => [name, (onChange: () => void) => subscribe(name, onChange)],
  ),
) as Record<keyof EngineState, (onChange: () => void) => () => void>;

/**
 * Follows a value outside of React. Use this, not `engine.addListener`: the engine sends what it has
 * to the first listener only, and this one shares it.
 */
export function watchEngine<K extends keyof EngineState>(name: K, onValue: (value: EngineState[K]) => void) {
  return subscribe(name, () => onValue(values[name] as EngineState[K]));
}

/** The latest value the engine sent, or undefined until the first one arrives. */
export function useEngine<K extends keyof EngineState>(name: K): EngineState[K] | undefined {
  return useSyncExternalStore(subscribers[name], () => values[name] as EngineState[K] | undefined);
}

/** The id of the loaded song. A row using this re-renders on a song change, not on play or pause. */
export function useCurrentId(): string | null | undefined {
  return useSyncExternalStore(subscribers.player, () => values.player?.id);
}

/** What `GlassView` shows: everything inside it. */
export const GlassSource = requireNativeView<ViewProps>('ZmusicGlass', 'GlassSource');

/** A pane that shows the nearest `GlassSource` behind it, blurred, bent at the edge and tinted. */
export const GlassView = requireNativeView<ViewProps & { cornerRadius: number; tint: string; strength: number }>(
  'ZmusicGlass',
  'GlassView',
);

/** What the Spotify app plays. The position is the one at the time `at`. */
export type SpotifyPlayer = {
  uri: string;
  title: string;
  artist: string;
  album: string | null;
  /** Like `spotify:image:ab67…`. */
  image: string | null;
  durationMs: number;
  isPlaying: boolean;
  positionMs: number;
  at: number;
  canNext: boolean;
  canPrevious: boolean;
  canSeek: boolean;
};

/** Commands reject with one of the codes in `SpotifyProblem`. */
export type SpotifyProblem = 'NOT_INSTALLED' | 'NOT_LOGGED_IN' | 'NOT_ALLOWED' | 'OFFLINE' | 'NO_ANSWER' | 'FAILED';

declare class ZmusicSpotify extends NativeModule<{ player: (event: { value: SpotifyPlayer | null }) => void }> {
  readonly packageName: string;
  /** The SHA-1 of this build's signing certificate, as Spotify's site asks for it. */
  readonly fingerprint: string;
  isInstalled(): boolean;
  setApp(clientId: string, redirectUri: string): void;
  /** Shows what already plays, without asking for anything. */
  watch(): void;
  /** `uri` is a song, or with an `index` the album or playlist that holds it. */
  play(uri: string, index: number | null): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seek(ms: number): Promise<void>;
  forget(): void;
  copy(text: string): void;
}

export const spotifyRemote = requireNativeModule<ZmusicSpotify>('ZmusicSpotify');
