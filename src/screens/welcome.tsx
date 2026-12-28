import { useEffect, useState } from 'react';
import { Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Aura } from '@/components/aura';
import { Button } from '@/components/button';
import { Record } from '@/components/record';
import { Rise } from '@/components/rise';
import { Text } from '@/components/text';
import { asksTwice } from '@/hooks/use-music-access';
import { duration, spring, useMotion } from '@/motion';
import { overhang, Paint, poster, space, useTheme } from '@/theme';
import { posterSize } from '@/utils/format';

/** Their first letters go on the labels and spell the name of the app. Each has its own set of colors. */
const RECORDS = ['Zmusic', 'Metal', 'Uptempo', 'Samba', 'Intro', 'Cumbia'];
/** Long enough for the splash screen to go. */
const FIRST = 350;
const NEXT = 3600;

/**
 * The first screen, until the user lets Zmusic read their audio files. Records roll in one after
 * another, and the screen takes the colors of each.
 */
export function Welcome({ blocked, onAllow }: { blocked: boolean; onAllow: () => void }) {
  const { isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const [turn, setTurn] = useState(reducedMotion ? 0 : -1);
  useEffect(() => {
    if (reducedMotion) return;
    const timer = setTimeout(() => setTurn(turn + 1), turn < 0 ? FIRST : NEXT);
    return () => clearTimeout(timer);
  }, [turn, reducedMotion]);
  const at = turn % RECORDS.length;
  return (
    <Paint value={poster(RECORDS[Math.max(at, 0)], isDark)}>
      <Aura />
      <Poster at={at} blocked={blocked} onAllow={onAllow} />
    </Paint>
  );
}

/** `at` is the record that shows, or -1 before the first. */
function Poster({ at, blocked, onAllow }: { at: number; blocked: boolean; onAllow: () => void }) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { rollIn, shrink } = useMotion();
  const landscape = width > height;
  // The words and the button take the rest, so the button shows without a scroll.
  const free = height - insets.top - insets.bottom - 85 - 260 * fontScale;
  const disc = landscape ? Math.min(height * 1.1, width * 0.5) : Math.min(width * 1.2, Math.max(free / 0.9, width * 0.5));
  const column = landscape ? width - disc - insets.left : width - 2 * space.edge;
  const size = posterSize('Zmusic', column, height);
  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: landscape ? 'center' : 'flex-end',
        overflow: 'hidden',
        paddingLeft: insets.left + space.edge,
        paddingRight: insets.right + space.edge,
        paddingTop: insets.top + space.lg + (landscape ? 0 : disc * 0.9),
        paddingBottom: insets.bottom + space.xl,
      }}
    >
      <View
        style={{
          position: 'absolute',
          // Always runs off the right edge, never off the left.
          right: Math.min(disc * -0.16, width - disc - space.lg),
          top: landscape ? (height - disc) / 2 : insets.top + disc * -0.08,
        }}
      >
        {at >= 0 && (
          <Animated.View key={at} entering={rollIn?.(1)} exiting={shrink}>
            <Record song={{ id: null, title: '', artist: RECORDS[at] }} size={disc} spinning />
          </Animated.View>
        )}
      </View>
      <View style={{ width: column, gap: space.lg }}>
        <View accessible accessibilityRole="header" accessibilityLabel="Zmusic" style={{ flexDirection: 'row' }}>
          {[...'Zmusic'].map((letter, i) => (
            <Rise key={i} order={i}>
              <Hop up={i === at}>
                <Text variant="poster" allowFontScaling={false} style={{ fontSize: size, lineHeight: size, ...overhang(size) }}>
                  {letter}
                </Text>
              </Hop>
            </Rise>
          ))}
        </View>
        <Rise order={6} style={{ gap: space.sm }}>
          <Text variant="label">{'Plays the songs on this phone.\nNo account, no ads.'}</Text>
          <Text color="secondary">
            {blocked
              ? 'Android won’t ask again. Open the app settings, tap Permissions, and allow music and audio.'
              : asksTwice
                ? 'Android asks two things: to show the player in your notifications, and to read your music. Your songs stay on the phone.'
                : 'Android will ask if Zmusic may read your files. Your songs stay on the phone.'}
          </Text>
        </Rise>
        <Rise order={7}>
          {blocked ? (
            <Button title="Open app settings" onPress={() => Linking.openSettings()} />
          ) : (
            <Button title="Allow access to music" onPress={onAllow} />
          )}
        </Rise>
      </View>
    </ScrollView>
  );
}

/** Lifts the letter whose record is on. */
function Hop({ up, children }: { up: boolean; children: React.ReactNode }) {
  const reducedMotion = useReducedMotion();
  return (
    <Animated.View
      style={{
        transform: [{ translateY: up && !reducedMotion ? -space.lg : 0 }],
        transitionProperty: 'transform',
        transitionDuration: duration.arm,
        transitionTimingFunction: spring,
      }}
    >
      {children}
    </Animated.View>
  );
}
