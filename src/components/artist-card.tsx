import { router } from 'expo-router';
import { useRef } from 'react';
import { useWindowDimensions, View, type HostInstance, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';

import { Edge } from '@/components/edge';
import { takeOff } from '@/components/flight';
import { LaufeyBadge } from '@/components/laufey-badge';
import { Painted } from '@/components/painted';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Text } from '@/components/text';
import { space, useTheme } from '@/theme';
import { posterSize, songs } from '@/utils/format';
import type { Artist } from '@/utils/library';

type Props = {
  artist: Artist;
  width: number;
  height: number;
  /** Turns the record as the list moves. */
  scroll?: SharedValue<number>;
};

/** An artist's poster, in their colors. Tap it and its record flies to their page. */
export function ArtistCard({ artist, width, height, scroll }: Props) {
  const { radius } = useTheme();
  const { fontScale } = useWindowDimensions();
  const record = useRef<HostInstance>(null);
  const { name, tracks } = artist;
  const wide = width > height;
  // Runs off the bottom of a tall card, and off the end of a wide one.
  const disc = wide ? height * 1.5 : width * 1.05;
  const place: ViewStyle = wide
    ? { right: -disc * 0.24, top: (height - disc) / 2 }
    : { right: -disc * 0.24, bottom: -disc * 0.42 };
  const room = { width: wide ? width - disc * 0.76 - space.edge : width - 2 * space.lg, height: wide ? height - 24 - 22 * fontScale : height * 0.36 };
  const size = Math.min(posterSize(name, room.width / fontScale, room.height / fontScale), 46);
  const reducedMotion = useReducedMotion();
  const turn = useAnimatedStyle(() => ({
    transform: [{ rotate: `${reducedMotion || !scroll ? 0 : scroll.get() * 0.3}deg` }],
  }));
  return (
    <Press
      label={`${name}, ${songs(tracks.length)}`}
      onPress={() => {
        takeOff(record.current);
        router.push({ pathname: '/artist/[name]', params: { name } });
      }}
    >
      <Painted name={name} style={{ width, height, borderRadius: radius.key, overflow: 'hidden' }}>
        <View ref={record} collapsable={false} style={[{ position: 'absolute' }, place]}>
          <Animated.View style={turn}>
            <Record song={tracks[0]} size={disc} spinning={false} />
          </Animated.View>
        </View>
        <View style={{ width: room.width + space.lg, flex: 1, paddingLeft: space.lg, paddingVertical: space.md, justifyContent: wide ? 'center' : undefined }}>
          <Text variant="title" numberOfLines={wide ? 2 : 3} style={{ fontSize: size, lineHeight: size * 1.05 }}>
            {name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Text variant="small">{songs(tracks.length)}</Text>
            <LaufeyBadge song={{ laufey: /\blaufey\b/i.test(name) }} size={36} />
          </View>
        </View>
        <Edge cornerRadius={radius.key} />
      </Painted>
    </Press>
  );
}
