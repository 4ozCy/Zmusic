import { useTabTrigger } from 'expo-router/ui';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { Glass } from '@/components/glass';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { radius, space, useTheme } from '@/theme';

export const tabs = [
  { name: 'index', href: '/', title: 'Home', icon: 'home' },
  { name: 'library', href: '/library', title: 'Library', icon: 'library' },
  { name: 'search', href: '/search', title: 'Search', icon: 'search' },
  { name: 'spotify', href: '/spotify', title: 'Spotify', icon: 'spotify' },
] as const satisfies { name: string; href: string; title: string; icon: IconName }[];

const HEIGHT = 60;
const GAP = 4;

export function TabBar() {
  const { getTrigger, switchTab } = useTabTrigger({ name: tabs[0].name });
  const [width, setWidth] = useState(0);
  const slot = (width - 2 * GAP) / tabs.length;
  const current = Math.max(0, tabs.findIndex(({ name }) => getTrigger(name)?.isFocused));
  return (
    <Glass
      thick
      cornerRadius={radius.full}
      accessibilityRole="tablist"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ height: HEIGHT, flexDirection: 'row', padding: GAP }}
    >
      {width > 0 && <Drop slot={slot} at={current} />}
      {tabs.map(({ name, title, icon }, i) => (
        <Pressable
          key={name}
          accessibilityRole="tab"
          accessibilityLabel={title}
          accessibilityState={{ selected: i === current }}
          // A second tap on the tab you're in goes back to its first screen.
          onPress={() => switchTab(name, { resetOnFocus: i === current })}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}
        >
          <Icon name={icon} size={24} color={i === current ? 'text' : 'secondary'} />
          <Text variant="tiny" color={i === current ? 'text' : 'secondary'} maxFontSizeMultiplier={1.3}>
            {title}
          </Text>
        </Pressable>
      ))}
    </Glass>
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
        {
          position: 'absolute',
          top: GAP,
          left: GAP,
          width: slot,
          height: HEIGHT - 2 * GAP,
          borderRadius: radius.full,
          backgroundColor: colors.pressed,
          borderWidth: 1,
          borderColor: colors.pressed,
        },
        move,
      ]}
    />
  );
}
