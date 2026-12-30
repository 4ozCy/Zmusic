import { requireNativeModule, requireNativeView, type NativeModule } from 'expo';
import { useSyncExternalStore } from 'react';
import type { ViewProps } from 'react-native';

export type Track = {
  id: string;
  title: string;
  artist: string;
  /** Wears Laufey's badge. */
  laufey: boolean;
  album: string;
  albumId: string;
  /** 1000 for each disc plus the number, or 0 when the file doesn't say. */
  trackNumber: number;
  durationMs: number;
  dateAdded: number;
  fileName: string | null;
};

export type Player = {
  /** null when nothing is loaded. */
  id: string | null;
  title: string;
  artist: string;
  /** Wears Laufey's badge. */
  laufey: boolean;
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

export type Extraction =
  | { status: 'idle' }
  /** From 0 to 1, or less than 0 while the server works on it. */
  | { status: 'working'; progress: number }
  | { status: 'done'; id: string; fileName: string }
  | { status: 'failed'; message: string };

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
  extraction: Extraction;
  bugLog: LogEntry[];
};

type EngineEvents = { [K in keyof EngineState]: (event: { value: EngineState[K] }) => void };

declare class ZmusicEngine extends NativeModule<EngineEvents> {
  readonly eqBands: string[];
  readonly eqPresets: { label: string; gainsDb: number[] }[];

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

  /** All that `setLook` ever saved. Empty on a new phone. */
  getLook(): Record<string, unknown>;
  /** Adds to what's there. Used for the style, and for the order of the library. */
  setLook(look: Record<string, string>): void;

  setEqEnabled(on: boolean): void;
  setEqPreset(label: string): void;
  setEqBand(band: number, db: number): void;
  setEqPreamp(db: number): void;
  setEqBass(db: number): void;
  resetEq(): void;

  share(id: string): void;
  /** Gives a song Laufey's badge and name, or takes them away, whatever the engine thinks. */
  setLaufey(id: string, hers: boolean): void;
  /** Why this can't be the new file name, or null when it can. */
  nameProblem(input: string, fileName: string): string | null;
  rename(id: string, name: string): Promise<FileChange>;
  delete(id: string): Promise<FileChange>;

  installUpdate(): void;
  cancelUpdate(): void;
  postponeUpdate(): void;

  /** Saves the audio behind a YouTube or SoundCloud link to the phone. `extraction` says how it goes. */
  extract(link: string, cover: boolean): void;
  /** Stops it, or clears its result. */
  clearExtraction(): void;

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
  (['tracks', 'scan', 'player', 'sleepTimer', 'volumeShortcuts', 'equalizer', 'update', 'extraction', 'bugLog'] as const).map(
    (name) => [name, (onChange: () => void) => subscribe(name, onChange)],
  ),
) as Record<keyof EngineState, (onChange: () => void) => () => void>;

/** The latest value the engine sent, or undefined until the first one arrives. */
export function useEngine<K extends keyof EngineState>(name: K): EngineState[K] | undefined {
  return useSyncExternalStore(subscribers[name], () => values[name] as EngineState[K] | undefined);
}

/** The id of the loaded song. A row using this re-renders on a song change, not on play or pause. */
export function useCurrentId(): string | null | undefined {
  return useSyncExternalStore(subscribers.player, () => values.player?.id);
}

/** Whether this song is on. A tile using this re-renders when its own song starts or stops. */
export function useIsPlaying(id: string): boolean {
  return useSyncExternalStore(subscribers.player, () => values.player?.id === id && values.player.isPlaying);
}

/** What `GlassView` shows: everything inside it. */
export const GlassSource = requireNativeView<ViewProps>('ZmusicGlass', 'GlassSource');

/** A pane that shows the nearest `GlassSource` behind it, blurred, bent at the edge and tinted. */
export const GlassView = requireNativeView<ViewProps & { cornerRadius: number; tint: string; strength: number }>(
  'ZmusicGlass',
  'GlassView',
);

type RecordViewProps = ViewProps & {
  /** The diameter. */
  disc: number;
  vinyl: string;
  ring: string;
  halo: string;
  playing: boolean;
  /** From 0 to 1: a ring around the disc shows it. */
  progress?: number;
  /** Lets a finger turn the record. `onWind` says how far so far, clockwise, and when the finger lifts. */
  windable?: boolean;
  onWind?: (event: { nativeEvent: { turns: number; done: boolean } }) => void;
};

/** A record that turns while `playing`, with its child as the label. With room around it, it moves to the music. */
export const RecordView = requireNativeView<RecordViewProps>('ZmusicGlass', 'RecordView');

/** Four bars that move to the music while `playing`. */
export const BarsView = requireNativeView<ViewProps & { fill: string; playing: boolean }>('ZmusicGlass', 'BarsView');

type SceneryViewProps = ViewProps & {
  /** SVG path data on a grid 100 wide. */
  shape: string;
  fill: string;
  /** This many small ones drift over the view. Without it, there's one as wide as the view. */
  count?: number;
  /** The size of the largest that drifts. */
  grain?: number;
  /** In dp a second. */
  windX?: number;
  windY?: number;
  /** Beats its wings. The others turn. */
  flaps?: boolean;
};

/** A shape, or many that drift like snow. */
export const SceneryView = requireNativeView<SceneryViewProps>('ZmusicGlass', 'SceneryView');

type ShoreViewProps = ViewProps & {
  fill: string;
  /** The line along the waves. The same as `fill` for none. */
  edge: string;
  /** Where the waves swell, from the left. Less than 0 for nowhere. */
  crest: number;
  shape: 'waves' | 'steps' | 'spikes' | 'clouds' | 'torn' | 'flat';
  playing: boolean;
};

/** A solid block with `shape` along its top edge, which moves to the music while `playing`. */
export const ShoreView = requireNativeView<ShoreViewProps>('ZmusicGlass', 'ShoreView');

type TunnelViewProps = ViewProps & {
  /** The colors of the rings, in turn, and of the line around each. */
  bands: string[];
  edges: string[];
  /** Behind the logo, and behind the rings until they fill the view. */
  ground: string;
  /** The logo's bars, and the one in the middle. */
  ink: string;
  accent: string;
  /** Where the logo's middle goes. */
  middleX: number;
  middleY: number;
  /** Rushes through the tunnel to what is under this view, then calls `onGone`. */
  leaving: boolean;
  /** It's in place, so the splash screen can go. */
  onShow: () => void;
  onGone: () => void;
};

/** The app's logo with its bars dancing, and rings that come out from behind it. They bend toward a finger. */
export const TunnelView = requireNativeView<TunnelViewProps>('ZmusicGlass', 'TunnelView');

type FaderBoardProps = ViewProps & {
  gains: number[];
  on: boolean;
  playing: boolean;
  /** The faders and what's written on them. */
  fill: string;
  ink: string;
  /** Text outside the faders. */
  text: string;
  track: string;
  /** The faders while the equalizer is off. */
  rest: string;
  cornerRadius: number;
  fontFamily: string;
  /** For each fader a finger sets, and once with `held` false when it lifts. */
  onSet: (event: { nativeEvent: { band: number; db: number; held: boolean } }) => void;
};

/** The equalizer's ten faders. One stroke across them sets them all, and the music moves inside them. */
export const FaderBoard = requireNativeView<FaderBoardProps>('ZmusicGlass', 'FaderBoard');
