import { View, type ViewStyle } from 'react-native';
import { SceneryView, type Track } from 'zmusic-engine';

import { isLaufey } from '@/utils/library';
import { shapes } from '@/utils/shapes';

// Its own colors in each look, so you know it anywhere.
const WINE = '#6B1230';
const CREAM = '#FFF3E4';
const PINK = '#FF9DB8';

/** A bunny with a bow on a wine red seal, for songs by Laufey. Nothing for the rest. */
export function LaufeyBadge({ song, size, style }: { song: Pick<Track, 'title' | 'artist'>; size: number; style?: ViewStyle }) {
  if (!isLaufey(song)) return null;
  const layer = (shape: string, fill: string, share: number, x = 0.5, y = 0.5) => (
    <SceneryView
      shape={shape}
      fill={fill}
      style={{ position: 'absolute', width: size * share, height: size * share, left: size * (x - share / 2), top: size * (y - share / 2) }}
    />
  );
  return (
    <View aria-hidden pointerEvents="none" style={[{ width: size, height: size, transform: [{ rotate: '10deg' }] }, style]}>
      {layer(shapes.seal, CREAM, 1)}
      {layer(shapes.seal, WINE, 0.88)}
      {layer(shapes.bunny, CREAM, 0.62, 0.5, 0.48)}
      {layer(shapes.bow, PINK, 0.3, 0.63, 0.44)}
    </View>
  );
}
