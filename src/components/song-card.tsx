import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useCurrentId, type Track } from 'zmusic-engine';

import { Cover } from '@/components/cover';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Text } from '@/components/text';
import { duration, spring } from '@/motion';
import { radius, space } from '@/theme';

const COVER = 148;
const DISC = COVER * 0.94;
/** How much of the record shows. */
const PEEK = 28;
const OUT = 62;

/** A song in its sleeve. The record slides out when it plays. */
export function SongCard({ track, onPress }: { track: Track; onPress: () => void }) {
  const isCurrent = useCurrentId() === track.id;
  const reducedMotion = useReducedMotion();
  return (
    <Press
      label={`${track.title}, ${track.artist}`}
      state={{ selected: isCurrent }}
      onPress={onPress}
      onLongPress={() => router.push({ pathname: '/song/[id]', params: { id: track.id } })}
      style={{ width: COVER + OUT, gap: space.sm }}
    >
      <View style={{ height: COVER, justifyContent: 'center' }}>
        <Animated.View
          style={{
            position: 'absolute',
            left: COVER - DISC,
            transform: [{ translateX: isCurrent ? OUT : PEEK }],
            transitionProperty: 'transform',
            transitionDuration: reducedMotion ? 0 : duration.arm,
            transitionTimingFunction: spring,
          }}
        >
          {/* Still: here, under the glass, a turning record would redraw each pane in each frame. */}
          <Record song={track} size={DISC} spinning={false} />
        </Animated.View>
        <View style={{ borderRadius: radius.sm, boxShadow: '4px 6px 14px #00000040', width: COVER }}>
          <View style={{ borderRadius: radius.sm, overflow: 'hidden' }}>
            <Cover song={track} size={COVER} />
          </View>
        </View>
      </View>
      <View style={{ width: COVER }}>
        <Text variant="label" numberOfLines={1}>
          {track.title}
        </Text>
        <Text variant="small" color="secondary" numberOfLines={1}>
          {track.artist}
        </Text>
      </View>
    </Press>
  );
}
