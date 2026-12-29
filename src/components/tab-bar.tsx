import { useTabTrigger } from 'expo-router/ui';
import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { NowPlayingBar } from '@/components/now-playing-bar';
import { Shore } from '@/components/shore';
import { Text } from '@/components/text';
import { radius, space, useTheme } from '@/theme';

export const tabs = [
  { name: 'index', href: '/', title: 'Home', icon: 'home' },
  { name: 'library', href: '/library', title: 'Library', icon: 'library' },
  { name: 'search', href: '/search', title: 'Search', icon: 'search' },
] as const satisfies { name: string; href: string; title: string; icon: IconName }[];

const HEIGHT = 52;

/** The song and the tabs, on one block. */
export function TabDock() {
  const { getTrigger, switchTab } = useTabTrigger({ name: tabs[0].name });
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const landscape = width > height;
  const current = Math.max(0, tabs.findIndex(({ name }) => getTrigger(name)?.isFocused));
  const slot = (width - insets.left - insets.right - 2 * space.md) / tabs.length;
  return (
    <Shore crest={landscape ? -1 : insets.left + space.md + slot * (current + 0.5)}>
      {/* Side by side when the phone lies on its side, where height is short. */}
      <View style={{ flexDirection: landscape ? 'row' : 'column', alignItems: landscape ? 'center' : undefined, gap: space.xs }}>
        <NowPlayingBar />
        <TabBar
          current={current}
          // A second tap on the tab you're in goes back to its first screen.
          onPick={(i) => switchTab(tabs[i].name, { resetOnFocus: i === current })}
          fill={landscape}
        />
      </View>
    </Shore>
  );
}

function TabBar({ current, onPick, fill }: { current: number; onPick: (tab: number) => void; fill: boolean }) {
  const [width, setWidth] = useState(0);
  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ height: HEIGHT, flex: fill ? 1 : undefined, flexDirection: 'row' }}
    >
      {width > 0 && <Drop slot={width / tabs.length} at={current} />}
      {tabs.map(({ name, title, icon }, i) => (
        <Pressable
          key={name}
          accessibilityRole="tab"
          accessibilityLabel={title}
          accessibilityState={{ selected: i === current }}
          onPress={() => onPick(i)}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs }}
        >
          <Icon name={icon} color={i === current ? 'onAccent' : 'secondary'} />
          <Text variant="key" color={i === current ? 'onAccent' : 'secondary'} numberOfLines={1} maxFontSizeMultiplier={1.1}>
            {title}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Marks the current tab. It stretches on the way to the next one, like a drop of water. */
function Drop({ slot, at }: { slot: number; at: number }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const target = slot * at;
  const x = useSharedValue(target);
  useEffect(() => {
    x.set(reducedMotion ? target : withSpring(target, { duration: 420, dampingRatio: 0.72 }));
  }, [target, reducedMotion, x]);
  const move = useAnimatedStyle(() => {
    const away = Math.min(1, Math.abs(target - x.get()) / slot);
    return { transform: [{ translateX: x.get() }, { scaleX: 1 + 0.3 * away }, { scaleY: 1 - 0.14 * away }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', width: slot, height: HEIGHT, borderRadius: radius.full, backgroundColor: colors.accent },
        move,
      ]}
    />
  );
}
