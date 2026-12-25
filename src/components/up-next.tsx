import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { engine, type Player } from 'zmusic-engine';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { useTracksById } from '@/hooks/use-tracks-by-id';
import { useMotion } from '@/motion';
import { space, touch, type, useTheme } from '@/theme';
import { rowKeys } from '@/utils/library';

/**
 * Fills the space it gets with the songs that play next, as many as fit. When one starts, it leaves
 * the top of the list and the rest move up.
 */
export function UpNext({ player }: { player: Player }) {
  const { colors } = useTheme();
  const { appear, leave, reflow } = useMotion();
  const { fontScale } = useWindowDimensions();
  const tracks = useTracksById();
  const [height, setHeight] = useState(0);

  const row = Math.max(touch, type.body.lineHeight * fontScale + 2 * space.md);
  const shown = player.upNext.slice(0, Math.max(0, Math.floor(height / row) - 1));
  const keys = rowKeys(shown.map((next) => next.id));
  const label = player.repeatMode === 'one' ? 'Next, after repeat' : 'Next';
  // Without room for a row, the heading names the song.
  const first = shown.length === 0 && tracks.get(player.upNext[0]?.id ?? '')?.title;
  const heading = player.upNext.length === 0 ? 'Last song in the queue' : first ? `${label}: ${first}` : label;

  return (
    <View
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      style={{ flexGrow: 1, flexBasis: 0, minHeight: row, justifyContent: 'flex-end' }}
    >
      {/* Waits for its size, so the list is complete when you open the player and only moves after that. */}
      {height > 0 && (
        <LayoutAnimationConfig skipEntering>
          <Animated.View layout={reflow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${heading}. Open the queue`}
              onPress={() => router.push('/queue')}
              android_ripple={{ color: colors.ripple }}
              style={{ height: row, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.edge }}
            >
              <Text variant="label" color="secondary" numberOfLines={1} style={{ flex: 1 }}>
                {heading}
              </Text>
              <Icon name="queue" color="secondary" />
            </Pressable>
          </Animated.View>
          {shown.map(({ index, id }, i) => {
            const title = tracks.get(id)?.title ?? 'Missing song';
            const artist = tracks.get(id)?.artist ?? '';
            return (
              <Animated.View key={keys[i]} entering={appear} exiting={leave} layout={reflow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Play ${title}, ${artist}`}
                  onPress={() => engine.skipTo(index)}
                  android_ripple={{ color: colors.ripple }}
                  style={{ height: row, justifyContent: 'center', paddingHorizontal: space.edge }}
                >
                  <Text numberOfLines={1} color="secondary">
                    <Text variant="label">{title}</Text>
                    {`   ${artist}`}
                  </Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </LayoutAnimationConfig>
      )}
    </View>
  );
}
