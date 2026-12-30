import { PixelRatio, View, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion, type AnimatedStyle } from 'react-native-reanimated';
import type { Track } from 'zmusic-engine';

import { Cover } from '@/components/cover';
import { Edge } from '@/components/edge';
import { Record } from '@/components/record';
import { duration, spring } from '@/motion';
import { useTheme } from '@/theme';

/** Room for the sleeve's shadow. */
const SHADE = 24;

type Props = {
  song: Pick<Track, 'id' | 'title' | 'artist'>;
  size: number;
  /** How much of the record shows, as a share of the sleeve. A change slides it there. */
  out?: number;
  /** Moves the record in place of `out`. */
  slide?: AnimatedStyle<ViewStyle>;
};

/** A sleeve with its record. The record sticks out on the right, past the size. */
export function Jacket({ song, size, out = 0.14, slide }: Props) {
  const { radius } = useTheme();
  const reducedMotion = useReducedMotion();
  const disc = PixelRatio.roundToNearestPixel(size * 0.94);
  return (
    <View style={{ width: size, height: size, justifyContent: 'center' }}>
      <Animated.View
        style={[
          { position: 'absolute', left: size - disc },
          slide ?? {
            transform: [{ translateX: size * out }],
            transitionProperty: 'transform',
            transitionDuration: reducedMotion ? 0 : duration.arm,
            transitionTimingFunction: spring,
          },
        ]}
      >
        {/* Still: here, under the glass, a turning record would redraw each pane in each frame. */}
        <Record song={song} size={disc} spinning={false} />
      </Animated.View>
      {/* One picture on the GPU, shadow included, so it can tilt and scroll without a redraw. */}
      <View renderToHardwareTextureAndroid collapsable={false} style={{ margin: -SHADE, padding: SHADE }}>
        <View style={{ borderRadius: radius.sm, boxShadow: '4px 6px 14px #00000040' }}>
          <View style={{ borderRadius: radius.sm, overflow: 'hidden' }}>
            <Cover song={song} size={size} />
            <Edge cornerRadius={radius.sm} />
          </View>
        </View>
      </View>
    </View>
  );
}
