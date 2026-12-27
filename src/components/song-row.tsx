import { router } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useCurrentId, type Track } from 'zmusic-engine';

import { IconButton } from '@/components/icon-button';
import { Sleeve } from '@/components/sleeve';
import { Text } from '@/components/text';
import { radius, space, type, useTheme } from '@/theme';
import { signature } from '@/utils/library';

/** Fixed for a given text size, so long lists can jump to a song without measuring rows. */
export function useSongRowHeight(): number {
  const { fontScale } = useWindowDimensions();
  return Math.ceil((type.label.lineHeight + type.small.lineHeight) * fontScale) + 2 * space.md;
}

type SongLineProps = {
  title: string;
  artist: string;
  isCurrent: boolean;
  /** Replaces the sleeve, for songs that have a cover. */
  art?: React.ReactNode;
  onPress: () => void;
  onLongPress?: () => void;
  /** The button at the end of the row. */
  children: React.ReactNode;
};

export function SongLine({ title, artist, isCurrent, art, onPress, onLongPress, children }: SongLineProps) {
  const { colors } = useTheme();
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
        {art ?? <Sleeve name={signature({ title, artist })} isCurrent={isCurrent} />}
        <View style={{ flex: 1 }}>
          <Text variant="label" numberOfLines={1}>
            {title}
          </Text>
          <Text variant="small" color="secondary" numberOfLines={1}>
            {artist}
          </Text>
        </View>
        {children}
      </Pressable>
    </View>
  );
}

export function SongRow({ track, onPress }: { track: Track; onPress: () => void }) {
  const openOptions = () => router.push({ pathname: '/song/[id]', params: { id: track.id } });
  return (
    <SongLine
      title={track.title}
      artist={track.artist}
      isCurrent={useCurrentId() === track.id}
      onPress={onPress}
      onLongPress={openOptions}
    >
      <IconButton icon="more" label={`Options for ${track.title}`} color="secondary" size={22} onPress={openOptions} />
    </SongLine>
  );
}
