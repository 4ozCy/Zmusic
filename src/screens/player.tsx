import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine, type Player as PlayerState } from 'zmusic-engine';

import { Empty } from '@/components/empty';
import { IconButton } from '@/components/icon-button';
import { PlayPauseIcon } from '@/components/play-pause-icon';
import { Press } from '@/components/press';
import { Scrubber } from '@/components/scrubber';
import { Text } from '@/components/text';
import { UpNext } from '@/components/up-next';
import { useSleepLabel } from '@/hooks/use-sleep-label';
import { useMotion } from '@/motion';
import { space, useTheme } from '@/theme';

export function Player() {
  const { colors } = useTheme();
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
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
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
            <Song player={player} width={column / fontScale} />
          </LayoutAnimationConfig>
          <UpNext player={player} />
        </View>
        <View
          style={{
            flex: landscape ? 1 : undefined,
            justifyContent: 'flex-end',
            gap: space.lg,
            paddingTop: space.sm,
            paddingBottom: space.xl,
          }}
        >
          <Scrubber id={player.id} durationMs={player.durationMs} isPlaying={player.isPlaying} />
          <Transport player={player} />
        </View>
      </View>
    </View>
  );
}

/** The next song rises from the list below. Going back, the earlier one drops in from above. */
function Song({ player, width }: { player: PlayerState; width: number }) {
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
      contentContainerStyle={{ paddingHorizontal: space.edge, paddingVertical: space.lg }}
    >
      <Animated.View
        key={player.id}
        entering={seen.forward ? riseIn : dropIn}
        exiting={leave}
        style={{ gap: space.md }}
      >
        <Title title={player.title} width={width} />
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
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm, paddingVertical: space.xs }}>
      <IconButton icon="chevronDown" label="Close player" size={32} onPress={() => router.back()} />
      <View style={{ flex: 1 }} />
      {sleep && (
        <Text variant="small" color="accent" accessible={false}>
          {sleep}
        </Text>
      )}
      <IconButton
        icon="sleep"
        label={sleep ? `Sleep timer, ${sleep}` : 'Sleep timer, off'}
        color={sleep ? 'accent' : 'text'}
        onPress={() => router.push('/sleep')}
      />
      <IconButton
        icon="equalizer"
        label={equalizerOn ? 'Equalizer, on' : 'Equalizer, off'}
        color={equalizerOn ? 'accent' : 'text'}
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

/** The title is the artwork: as large as its longest word and its length allow. */
function Title({ title, width }: { title: string; width: number }) {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  // Sized for a common phone, and smaller on a narrower one so the artist stays in view.
  const base = title.length <= 12 ? 84 : title.length <= 24 ? 64 : title.length <= 48 ? 52 : 40;
  const byLength = base * Math.min(1, width / 370);
  // 0.62: an average letter's width in this weight, as a share of the font size.
  const size = Math.max(28, Math.min(byLength, Math.floor(width / (longest * 0.62))));
  return (
    <Text
      variant="poster"
      selectable
      accessibilityRole="header"
      style={{ fontSize: size, lineHeight: Math.round(size * 1.06), letterSpacing: -size / 32 }}
    >
      {title}
    </Text>
  );
}

function Transport({ player }: { player: PlayerState }) {
  const { colors } = useTheme();
  const { isPlaying, shuffle, repeatMode } = player;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.md }}>
      <IconButton
        icon="shuffle"
        label="Shuffle"
        state={{ selected: shuffle }}
        color={shuffle ? 'accent' : 'secondary'}
        onPress={() => engine.toggleShuffle()}
      />
      <IconButton icon="previous" label="Previous song" size={40} onPress={() => engine.previous()} />
      <Press
        label={isPlaying ? 'Pause' : 'Play'}
        onPress={() => engine.togglePlay()}
        style={{
          width: 80,
          height: 80,
          alignItems: 'center',
          justifyContent: 'center',
          // Round at rest, squarer while the music plays.
          borderRadius: isPlaying ? 26 : 40,
          backgroundColor: colors.accent,
        }}
      >
        <PlayPauseIcon isPlaying={isPlaying} size={44} color="onAccent" />
      </Press>
      <IconButton icon="next" label="Next song" size={40} onPress={() => engine.next()} />
      <IconButton
        icon={repeatMode === 'one' ? 'repeatOne' : 'repeat'}
        label={{ off: 'Repeat, off', one: 'Repeat this song', all: 'Repeat the queue' }[repeatMode]}
        color={repeatMode === 'off' ? 'secondary' : 'accent'}
        onPress={() => engine.cycleRepeat()}
      />
    </View>
  );
}
