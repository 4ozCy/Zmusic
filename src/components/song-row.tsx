import { router } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useCurrentId, type Track } from 'zmusic-engine';

import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { Text } from '@/components/text';
import { space, type, useTheme } from '@/theme';

/** Fixed for a given text size, so long lists can jump to a song without measuring rows. */
export function useSongRowHeight(): number {
  const { fontScale } = useWindowDimensions();
  return Math.ceil((type.label.lineHeight + type.small.lineHeight) * fontScale) + 2 * space.md;
}

type SongLineProps = {
  title: string;
  artist: string;
  isCurrent: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  /** The button at the end of the row. */
  children: React.ReactNode;
};

export function SongLine({ title, artist, isCurrent, onPress, onLongPress, children }: SongLineProps) {
  const { colors } = useTheme();
  const height = useSongRowHeight();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${artist}`}
      accessibilityState={{ selected: isCurrent }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({
        height,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: space.edge,
        paddingRight: space.xs,
        backgroundColor: pressed ? colors.pressed : 'transparent',
      })}
    >
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          {isCurrent && <Icon name="playing" size={18} color="accent" />}
          <Text variant="label" color={isCurrent ? 'accent' : 'text'} numberOfLines={1} style={{ flexShrink: 1 }}>
            {title}
          </Text>
        </View>
        <Text variant="small" color="secondary" numberOfLines={1}>
          {artist}
        </Text>
      </View>
      {children}
    </Pressable>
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
