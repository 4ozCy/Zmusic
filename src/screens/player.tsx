import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, PixelRatio, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { engine, useEngine, type Player as PlayerState } from 'zmusic-engine';

import { Aura } from '@/components/aura';
import { Empty } from '@/components/empty';
import { Glass } from '@/components/glass';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { Deck, Key, KeyRow } from '@/components/key';
import { Kick } from '@/components/kick';
import { LaufeyStamp } from '@/components/laufey-badge';
import { PlayPauseIcon } from '@/components/play-pause-icon';
import { Press } from '@/components/press';
import { Turntable } from '@/components/record';
import { Rise } from '@/components/rise';
import { Scrubber } from '@/components/scrubber';
import { Carried, Fade, Swipe } from '@/components/swipe';
import { Text } from '@/components/text';
import { UpNext } from '@/components/up-next';
import { useSleepLabel } from '@/hooks/use-sleep-label';
import { settle, useMotion } from '@/motion';
import { overhang, space, touch, useTheme } from '@/theme';
import { posterSize } from '@/utils/format';

const seek = (ms: number) => engine.seek(ms);

export function Player() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const player = useEngine('player');
  const landscape = width > height;
  const { pull, held, setHeld, close } = useClose();
  const x = useSharedValue(0);

  if (!player?.id) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <Aura />
        <TopBar player={player} onClose={close} />
        <Empty title="Nothing is playing" body="Pick a song from Home or your library." />
      </View>
    );
  }

  // In landscape the deck's own padding takes a little from each half.
  const inside = width - insets.left - insets.right;
  const column = (landscape ? inside / 2 - space.md : inside) - 2 * space.edge;
  // What the bars above and below, and in portrait the deck, leave for the song.
  const room = height - (landscape ? 130 : 330);
  return (
    <View
      style={{
        flex: 1,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <Aura source={0.3} />
      <Fade pull={pull}>
        <Swipe pull={pull} way={1} reach={height * 0.6} onPull={close} onHold={setHeld}>
          <TopBar player={player} onClose={close} />
        </Swipe>
      </Fade>
      {/* New for each orientation: after a turn, Android kept the sizes from before. */}
      <View key={String(landscape)} style={{ flex: 1, flexDirection: landscape ? 'row' : 'column' }}>
        <Swipe
          pull={pull}
          way={1}
          reach={height * 0.6}
          onPull={close}
          onHold={setHeld}
          song={{
            id: player.id,
            x,
            hasNext: player.upNext.length > 0,
            onTurn: (by) => (by > 0 ? engine.next() : engine.previous()),
          }}
          style={{ flex: 1 }}
        >
          <LayoutAnimationConfig skipEntering>
            <Song
              player={player}
              landscape={landscape}
              width={column}
              room={room - insets.top - insets.bottom}
              x={x}
              pull={pull}
              held={held}
            />
          </LayoutAnimationConfig>
          <Fade pull={pull} style={{ flex: 1 }}>
            <UpNext player={player} />
          </Fade>
        </Swipe>
        <Fade
          pull={pull}
          style={{
            flex: landscape ? 1 : undefined,
            justifyContent: 'flex-end',
            paddingHorizontal: space.md,
            paddingTop: space.sm,
            paddingBottom: space.md,
          }}
        >
          <Transport player={player} />
        </Fade>
      </View>
    </View>
  );
}

/** Closes the player by sending its record back to the bar it came from. A finger can do it, or a button. */
function useClose() {
  const reducedMotion = useReducedMotion();
  const isFocused = useIsFocused();
  /** How far it's closed, from 0 to 1. */
  const pull = useSharedValue(0);
  /** Whether a finger has the song, or it's on its way out. */
  const [held, setHeld] = useState(false);
  const gone = useRef(false);
  const leave = () => {
    // A second tap would close the screen behind this one too.
    if (gone.current) return;
    gone.current = true;
    router.back();
  };
  const close = () => {
    if (reducedMotion) return leave();
    setHeld(true);
    pull.set(
      withTiming(1, { duration: 320, easing: settle }, (done) => {
        if (done) scheduleOnRN(leave);
      }),
    );
  };
  useEffect(() => {
    if (!isFocused) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  });
  return { pull, held, setHeld, close };
}

type SongProps = {
  player: PlayerState;
  landscape: boolean;
  width: number;
  room: number;
  /** From the `Swipe` around it. */
  x: SharedValue<number>;
  pull: SharedValue<number>;
  held: boolean;
};

/** The next record rolls in from the right, and from the left when you go back. */
function Song({ player, landscape, width, room, x, pull, held }: SongProps) {
  const { fontScale } = useWindowDimensions();
  const { arrive, leave } = useMotion();
  const [seen, setSeen] = useState({ player, forward: true });
  if (seen.player !== player) {
    const before = seen.player;
    // You went back if the song you left is now the next one. In a queue of two it's both, and forward wins.
    const wentBack = player.upNext[0]?.id === before.id && before.upNext[0]?.id !== player.id;
    setSeen({ player, forward: before.id === player.id ? seen.forward : !wentBack });
  }
  // The record comes from the bar below. After that, a long title scrolls and stays off the next songs.
  const [flying, setFlying] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setFlying(false), 1200);
    return () => clearTimeout(timer);
  }, []);
  const table = PixelRatio.roundToNearestPixel(landscape ? Math.min(width * 0.46, room * 0.8) : Math.min(width, room * 0.64));
  // What the artist, the album and the next song don't need.
  const left = room - (landscape ? 0 : table) - 130 * fontScale;
  return (
    <ScrollView
      style={{ flexGrow: 0, overflow: flying || held ? 'visible' : 'hidden' }}
      contentContainerStyle={{
        flexDirection: landscape ? 'row' : 'column',
        alignItems: 'center',
        gap: landscape ? space.xl : space.sm,
        paddingHorizontal: space.edge,
        paddingBottom: space.sm,
      }}
    >
      <Turntable player={player} room={table} forward={seen.forward} x={x} pull={pull} held={held} />
      <Rise
        order={1}
        style={{ alignSelf: 'stretch', flexShrink: landscape ? 1 : 0, justifyContent: 'center' }}
      >
        <Fade pull={pull} style={{ gap: space.xs }}>
          {[
            <Title
              key="title"
              title={player.title}
              side={seen.forward ? 1 : -1}
              width={(landscape ? width - table - space.xl : width) / fontScale}
              height={left / fontScale}
            />,
            <View key="artist" style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Press
                label={`Go to ${player.artist}`}
                hitSlop={space.sm}
                onPress={() => router.dismissTo({ pathname: '/artist/[name]', params: { name: player.artist } })}
                style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center' }}
              >
                <Text variant="heading" style={{ flexShrink: 1 }}>
                  {player.artist}
                </Text>
                <Icon name="chevronRight" />
              </Press>
              {player.laufey && (
                // Taller than the line, but it takes no room from the songs below.
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginVertical: -space.md }}>
                  <LaufeyStamp song={player} size={46} />
                  <Text variant="small">{'Lauver\ncertified'}</Text>
                </View>
              )}
            </View>,
            <Text key="album" color="secondary" selectable>
              {player.album}
            </Text>,
          ].map((line, step) => (
            // The title's words come in on their own.
            <Animated.View
              key={`${player.id} ${line.key}`}
              entering={step > 0 ? arrive?.(seen.forward ? 1 : -1, step) : undefined}
              exiting={leave}
            >
              {/* Each line trails the one above it. */}
              <Carried x={x} share={1 - step * 0.18}>
                {line}
              </Carried>
            </Animated.View>
          ))}
        </Fade>
      </Rise>
    </ScrollView>
  );
}

function TopBar({ player, onClose }: { player: PlayerState | undefined; onClose: () => void }) {
  const sleep = useSleepLabel();
  const equalizerOn = useEngine('equalizer')?.enabled ?? false;
  const id = player?.id;
  const { radius } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.md }}>
      <IconButton glass icon="chevronDown" label="Close player" size={32} onPress={onClose} />
      <Glass cornerRadius={radius.full} style={{ flexDirection: 'row', alignItems: 'center' }}>
        {sleep && (
          <Text variant="label" accessible={false} style={{ paddingLeft: space.lg }}>
            {sleep}
          </Text>
        )}
        <IconButton
          icon="sleep"
          label={sleep ? `Sleep timer, ${sleep}` : 'Sleep timer, off'}
          lit={sleep !== null}
          onPress={() => router.push('/sleep')}
        />
        <IconButton
          icon="equalizer"
          label={equalizerOn ? 'Equalizer, on' : 'Equalizer, off'}
          lit={equalizerOn}
          onPress={() => router.push('/equalizer')}
        />
        {id && (
          <IconButton
            icon="more"
            label="Song options"
            onPress={() => router.push({ pathname: '/song/[id]', params: { id } })}
          />
        )}
      </Glass>
    </View>
  );
}

/** As large as its longest word, its length and the space for it allow. */
function Title({ title, side, width, height }: { title: string; side: number; width: number; height: number }) {
  const { look } = useTheme();
  const { arrive, swing } = useMotion();
  const size = Math.min(posterSize(title, width, height), 72);
  const words = title.trim().split(/\s+/);
  // Not when it may need an ellipsis, and a ransom note is one piece.
  if (words.length > 1 && title.length <= 40 && look !== 'scrapbook') {
    return (
      <View accessible accessibilityRole="header" accessibilityLabel={title} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: size * 0.2 }}>
        {words.map((word, i) => (
          <Animated.View key={i} entering={swing?.(side, i)} style={{ maxWidth: '100%' }}>
            <Text variant="poster" style={{ fontSize: size, lineHeight: size, letterSpacing: -size / 100, ...overhang(size) }}>
              {word}
            </Text>
          </Animated.View>
        ))}
      </View>
    );
  }
  return (
    <Animated.View entering={arrive?.(side)}>
      <Text
        variant="poster"
        // A very long title gives way to the artist. Not selectable: Android then cuts it without an ellipsis.
        numberOfLines={Math.max(2, Math.floor(height / size))}
        accessibilityRole="header"
        style={{ fontSize: size, lineHeight: size, letterSpacing: -size / 100, ...overhang(size) }}
      >
        {title}
      </Text>
    </Animated.View>
  );
}

function Transport({ player }: { player: PlayerState }) {
  const { radius } = useTheme();
  const { id, durationMs, isPlaying, shuffle, repeatMode } = player;
  if (!id) return null;
  const repeat = { off: 'Repeat off', one: 'Repeat one', all: 'Repeat all' }[repeatMode];
  return (
    <Deck>
      <Scrubber id={id} durationMs={durationMs} isPlaying={isPlaying} onSeek={seek} />
      <KeyRow>
        <Key label="Previous song" height={84} onPress={() => engine.previous()}>
          <Kick move="back">
            <Icon name="previous" size={44} />
          </Kick>
        </Key>
        <Key
          label={isPlaying ? 'Pause' : 'Play'}
          tone="solid"
          flex={1.7}
          height={84}
          // Round at rest, like the other keys while the music plays.
          cornerRadius={isPlaying ? radius.key : Math.min(radius.full, 42)}
          onPress={() => engine.togglePlay()}
        >
          <PlayPauseIcon isPlaying={isPlaying} size={60} color="onAccent" />
        </Key>
        <Key label="Next song" height={84} onPress={() => engine.next()}>
          <Kick move="next">
            <Icon name="next" size={44} />
          </Kick>
        </Key>
      </KeyRow>
      <KeyRow>
        <Key
          label="Shuffle"
          state={{ selected: shuffle }}
          tone={shuffle ? 'lit' : 'plain'}
          onPress={() => engine.toggleShuffle()}
        >
          <Kick move="flip">
            <Icon name="shuffle" size={22} />
          </Kick>
          <Text variant="label">{shuffle ? 'Shuffle on' : 'Shuffle off'}</Text>
        </Key>
        <Key label={repeat} tone={repeatMode === 'off' ? 'plain' : 'lit'} onPress={() => engine.cycleRepeat()}>
          <Kick move="spin">
            <Icon name={repeatMode === 'one' ? 'repeatOne' : 'repeat'} size={22} />
          </Kick>
          <Text variant="label">{repeat}</Text>
        </Key>
      </KeyRow>
    </Deck>
  );
}
