import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useCurrentId, type Track } from 'zmusic-engine';

import { Jacket } from '@/components/jacket';
import { LaufeyBadge } from '@/components/laufey-badge';
import { PlayingBars } from '@/components/playing-bars';
import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { useToss } from '@/components/toss';
import { space } from '@/theme';

/** How much of the record shows: in the crate, and pulled out. */
const PEEK = 0.1;
const OUT = 0.36;

type Props = { tracks: Track[]; size: number; onPlay: (index: number) => void };

/** Sleeves to flip through. The one at the front lies flat with its record out; the rest lean back. */
export function Crate({ tracks, size, onPlay }: Props) {
  const x = useSharedValue(0);
  const step = Math.round(size * (1 + OUT)) + space.sm;
  const onScroll = useAnimatedScrollHandler((event) => x.set(event.contentOffset.x));
  return (
    <Animated.FlatList
      horizontal
      data={tracks}
      keyExtractor={(track) => track.id}
      getItemLayout={(_, index) => ({ index, length: step, offset: step * index })}
      renderItem={({ item, index }) => (
        <Leaf track={item} index={index} size={size} step={step} x={x} onPress={() => onPlay(index)} />
      )}
      onScroll={onScroll}
      scrollEventThrottle={16}
      snapToInterval={step}
      decelerationRate="fast"
      initialNumToRender={3}
      windowSize={5}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: space.edge, paddingVertical: space.sm }}
    />
  );
}

type LeafProps = { track: Track; index: number; size: number; step: number; x: SharedValue<number>; onPress: () => void };

function Leaf({ track, index, size, step, x, onPress }: LeafProps) {
  const isCurrent = useCurrentId() === track.id;
  const { toss } = useToss();
  const reducedMotion = useReducedMotion();
  /** 0 at the front, 1 for the next one, -1 for the one before. */
  const lean = useAnimatedStyle(() => {
    const away = reducedMotion ? 0 : Math.max(-1, Math.min(1, index - x.get() / step));
    return { transform: [{ perspective: 900 }, { rotateY: `${away * -34}deg` }, { scale: 1 - Math.abs(away) * 0.1 }] };
  });
  const slide = useAnimatedStyle(() => {
    const away = reducedMotion ? 0 : Math.min(1, Math.abs(index - x.get() / step));
    return { transform: [{ translateX: size * (OUT + (PEEK - OUT) * away) }] };
  });
  return (
    <View style={{ width: step }}>
      <Press
        label={`${track.title}, ${track.artist}`}
        state={{ selected: isCurrent }}
        onPress={(event) => {
          toss(track, event);
          onPress();
        }}
        onLongPress={() => router.push({ pathname: '/song/[id]', params: { id: track.id } })}
        style={{ width: size, gap: space.md }}
      >
        <Animated.View style={lean}>
          <Jacket song={track} size={size} slide={slide} />
          <LaufeyBadge song={track} size={64} style={{ position: 'absolute', right: -space.sm, top: -space.sm }} />
        </Animated.View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          {isCurrent && <PlayingBars />}
          <View style={{ flex: 1 }}>
            <Text variant="heading" numberOfLines={1}>
              {track.title}
            </Text>
            <Text variant="small" color="secondary" numberOfLines={1}>
              {track.artist}
            </Text>
          </View>
        </View>
      </Press>
    </View>
  );
}
