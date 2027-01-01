import { router } from 'expo-router';
import { Pressable, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { useCurrentId, type Track } from 'zmusic-engine';

import { IconButton } from '@/components/icon-button';
import { LaufeyBadge } from '@/components/laufey-badge';
import { PlayingBars } from '@/components/playing-bars';
import { Sleeve } from '@/components/sleeve';
import { Text } from '@/components/text';
import { useToss } from '@/components/toss';
import { space, touch, type, useTheme } from '@/theme';

/** Fixed for a given text size, so long lists can jump to a song without measuring rows. */
export function useSongRowHeight(): number {
  const { fontScale } = useWindowDimensions();
  return Math.ceil((type.label.lineHeight + type.small.lineHeight) * fontScale) + 2 * space.md;
}

type SongLineProps = {
  song: Pick<Track, 'id' | 'title' | 'artist' | 'laufey'>;
  isCurrent: boolean;
  onPress: (event: GestureResponderEvent) => void;
  onLongPress?: () => void;
  /** Stands in for the cover, on an album where they're all the same. */
  number?: number;
  /** The button at the end of the row. */
  children: React.ReactNode;
};

export function SongLine({ song, isCurrent, onPress, onLongPress, number, children }: SongLineProps) {
  const { colors, radius } = useTheme();
  const { title, artist } = song;
  const height = useSongRowHeight();
  return (
    // The wrapper rounds off the ripple, which ignores the row's own corners.
    <View style={{ marginHorizontal: space.sm, borderRadius: radius.md, overflow: 'hidden' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${artist}`}
        accessibilityState={{ selected: isCurrent }}
        onPress={onPress}
        onLongPress={onLongPress}
        android_ripple={{ color: colors.ripple }}
        style={{
          height,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          paddingLeft: space.sm,
          backgroundColor: isCurrent ? colors.pressed : undefined,
        }}
      >
        {number === undefined ? (
          <Sleeve song={song} isCurrent={isCurrent} />
        ) : (
          <View aria-hidden style={{ width: touch, alignItems: 'center' }}>
            {isCurrent ? <PlayingBars /> : <Text variant="key">{number}</Text>}
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text variant="label" numberOfLines={1}>
            {title}
          </Text>
          <Text variant="small" color="secondary" numberOfLines={1}>
            {artist}
          </Text>
        </View>
        <LaufeyBadge song={song} size={32} />
        {children}
      </Pressable>
    </View>
  );
}

export function SongRow({ track, number, onPress }: { track: Track; number?: number; onPress: () => void }) {
  const { toss } = useToss();
  const openOptions = () => router.push({ pathname: '/song/[id]', params: { id: track.id } });
  return (
    <SongLine
      song={track}
      number={number}
      isCurrent={useCurrentId() === track.id}
      onPress={(event) => {
        toss(track, event);
        onPress();
      }}
      onLongPress={openOptions}
    >
      <IconButton icon="more" label={`Options for ${track.title}`} color="secondary" size={22} onPress={openOptions} />
    </SongLine>
  );
}
