import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine, type Player as PlayerState } from 'zmusic-engine';

import { Empty } from '@/components/empty';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { Deck, Key, KeyRow } from '@/components/key';
import { Painted } from '@/components/painted';
import { PlayPauseIcon } from '@/components/play-pause-icon';
import { Scrubber } from '@/components/scrubber';
import { Text } from '@/components/text';
import { UpNext } from '@/components/up-next';
import { useSleepLabel } from '@/hooks/use-sleep-label';
import { useMotion } from '@/motion';
import { overhang, radius, space } from '@/theme';
import { widestWord } from '@/utils/format';
import { signature } from '@/utils/library';

export function Player() {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const player = useEngine('player');
  const landscape = width > height;

  if (!player?.id) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <TopBar player={player} />
        <Empty title="Nothing is playing" body="Pick a song from Home or your library." />
      </View>
    );
  }

  const column = (landscape ? width / 2 : width) - 2 * space.edge;
  // What the bars above and below, and in portrait the deck, leave for the song.
  const room = height - (landscape ? 130 : 330);
  return (
    <Painted
      name={signature(player)}
      style={{
        flex: 1,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <TopBar player={player} />
      <View style={{ flex: 1, flexDirection: landscape ? 'row' : 'column' }}>
        <View style={{ flex: 1 }}>
          <LayoutAnimationConfig skipEntering>
            <Song player={player} width={column / fontScale} height={room / fontScale} />
          </LayoutAnimationConfig>
          <UpNext player={player} />
        </View>
        <View
          style={{
            flex: landscape ? 1 : undefined,
            justifyContent: 'flex-end',
            paddingHorizontal: space.md,
            paddingTop: space.sm,
            paddingBottom: space.md,
          }}
        >
          <Transport player={player} />
        </View>
      </View>
    </Painted>
  );
}

/** The next song rises from the list below. Going back, the earlier one drops in from above. */
function Song({ player, width, height }: { player: PlayerState; width: number; height: number }) {
  const { dropIn, leave, riseIn } = useMotion();
  const [seen, setSeen] = useState({ player, forward: true });
  if (seen.player !== player) {
    const before = seen.player;
    // You went back if the song you left is now the next one. In a queue of two it's both, and forward wins.
    const wentBack = player.upNext[0]?.id === before.id && before.upNext[0]?.id !== player.id;
    setSeen({ player, forward: before.id === player.id ? seen.forward : !wentBack });
  }
  return (
    <ScrollView
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: space.edge, paddingVertical: space.md }}
    >
      <Animated.View
        key={player.id}
        entering={seen.forward ? riseIn : dropIn}
        exiting={leave}
        style={{ gap: space.md }}
      >
        <Title title={player.title} width={width} height={height} />
        <Text variant="heading" color="secondary" selectable>
          {player.artist}
        </Text>
        <Text color="secondary" selectable>
          {player.album}
        </Text>
      </Animated.View>
    </ScrollView>
  );
}

function TopBar({ player }: { player: PlayerState | undefined }) {
  const sleep = useSleepLabel();
  const equalizerOn = useEngine('equalizer')?.enabled ?? false;
  const id = player?.id;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.sm, paddingVertical: space.xs }}>
      <IconButton icon="chevronDown" label="Close player" size={32} onPress={() => router.back()} />
      <View style={{ flex: 1 }} />
      {sleep && (
        <Text variant="label" accessible={false} style={{ paddingRight: space.sm }}>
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
    </View>
  );
}

/** The title is the artwork: as large as its longest word, its length and the space for it allow. */
function Title({ title, width, height }: { title: string; width: number; height: number }) {
  const base = title.length <= 12 ? 168 : title.length <= 24 ? 112 : title.length <= 48 ? 84 : 56;
  // Sized for a common phone, and smaller on a smaller one so the artist stays in view.
  const byLength = base * Math.min(1, width / 350, height / 450);
  // 1.06: the width is an estimate, and a word that runs over would break in two.
  const size = Math.floor(Math.max(28, Math.min(byLength, width / (widestWord(title) * 1.06))));
  return (
    <Text
      variant="poster"
      selectable
      accessibilityRole="header"
      style={{ fontSize: size, lineHeight: size, letterSpacing: -size / 100, ...overhang(size) }}
    >
      {title}
    </Text>
  );
}

function Transport({ player }: { player: PlayerState }) {
  const { id, durationMs, isPlaying, shuffle, repeatMode } = player;
  if (!id) return null;
  const repeat = { off: 'Repeat off', one: 'Repeat one', all: 'Repeat all' }[repeatMode];
  return (
    <Deck>
      <Scrubber id={id} durationMs={durationMs} isPlaying={isPlaying} />
      <KeyRow>
        <Key label="Previous song" height={84} onPress={() => engine.previous()}>
          <Icon name="previous" size={44} />
        </Key>
        <Key
          label={isPlaying ? 'Pause' : 'Play'}
          tone="solid"
          flex={1.7}
          height={84}
          // Round at rest, square like the others while the music plays.
          cornerRadius={isPlaying ? radius.sm : 42}
          onPress={() => engine.togglePlay()}
        >
          <PlayPauseIcon isPlaying={isPlaying} size={60} color="onAccent" />
        </Key>
        <Key label="Next song" height={84} onPress={() => engine.next()}>
          <Icon name="next" size={44} />
        </Key>
      </KeyRow>
      <KeyRow>
        <Key
          label="Shuffle"
          state={{ selected: shuffle }}
          tone={shuffle ? 'lit' : 'plain'}
          onPress={() => engine.toggleShuffle()}
        >
          <Icon name="shuffle" size={22} />
          <Text variant="label">{shuffle ? 'Shuffle on' : 'Shuffle off'}</Text>
        </Key>
        <Key label={repeat} tone={repeatMode === 'off' ? 'plain' : 'lit'} onPress={() => engine.cycleRepeat()}>
          <Icon name={repeatMode === 'one' ? 'repeatOne' : 'repeat'} size={22} />
          <Text variant="label">{repeat}</Text>
        </Key>
      </KeyRow>
    </Deck>
  );
}
