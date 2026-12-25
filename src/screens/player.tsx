import { router } from 'expo-router';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine, type Player as PlayerState } from 'zmusic-engine';

import { Empty } from '@/components/empty';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { Press } from '@/components/press';
import { Scrubber } from '@/components/scrubber';
import { Text } from '@/components/text';
import { useSleepLabel } from '@/hooks/use-sleep-label';
import { useTracksById } from '@/hooks/use-tracks-by-id';
import { radius, space, useTheme } from '@/theme';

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
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: space.edge, paddingVertical: space.lg, gap: space.md }}
        >
          <Title title={player.title} width={column / fontScale} />
          <Text variant="heading" color="secondary" selectable>
            {player.artist}
          </Text>
          <Text color="secondary" selectable>
            {player.album}
          </Text>
        </ScrollView>
        <View style={{ flex: landscape ? 1 : undefined, justifyContent: 'flex-end', gap: space.lg, paddingBottom: space.sm }}>
          <Scrubber key={player.id} durationMs={player.durationMs} isPlaying={player.isPlaying} />
          <Transport player={player} />
          <UpNext player={player} />
        </View>
      </View>
    </View>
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
  const byLength = (title.length <= 24 ? 64 : title.length <= 48 ? 52 : 40) * Math.min(1, width / 370);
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
          borderRadius: radius.full,
          backgroundColor: colors.accent,
        }}
      >
        <Icon name={isPlaying ? 'pause' : 'play'} size={44} color="onAccent" />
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

function UpNext({ player }: { player: PlayerState }) {
  const { colors } = useTheme();
  const next = useTracksById().get(player.nextId ?? '');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={next ? `Queue. Next: ${next.title}` : 'Queue'}
      onPress={() => router.push('/queue')}
      style={({ pressed }) => ({
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.lg,
        paddingHorizontal: space.edge,
        paddingVertical: space.sm,
        backgroundColor: pressed ? colors.pressed : 'transparent',
      })}
    >
      <Text color="secondary" numberOfLines={1} style={{ flex: 1 }}>
        {next ? 'Next: ' : 'Last song in the queue'}
        {next && <Text variant="label">{next.title}</Text>}
      </Text>
      <Icon name="queue" color="secondary" />
    </Pressable>
  );
}
