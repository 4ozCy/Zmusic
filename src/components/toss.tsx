import { createContext, use, useEffect, useRef, useState, type RefObject } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type HostInstance } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Track } from 'zmusic-engine';

import { Record } from '@/components/record';
import { touch } from '@/theme';

type Song = Pick<Track, 'id' | 'title' | 'artist'>;
type Spot = { x: number; y: number };
type Throw = { song: Song; from: Spot; to: Spot; count: number };

type Game = {
  toss: (song: Song, event: GestureResponderEvent) => void;
  /** The record in the dock. */
  hand: RefObject<HostInstance | null>;
  /** 1 as a record lands in the dock, then back to 0. */
  caught: SharedValue<number> | null;
};

const Toss = createContext<Game>({ toss: () => {}, hand: { current: null }, caught: null });
export const useToss = () => use(Toss);

const SIZE = 120;

/** Tap a song in here and its record flies from your finger to the dock. */
export function TossField({ children }: { children: React.ReactNode }) {
  const hand = useRef<HostInstance>(null);
  const caught = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  const [thrown, setThrown] = useState<Throw | null>(null);
  const toss = (song: Song, { nativeEvent: { pageX, pageY } }: GestureResponderEvent) => {
    // TalkBack taps without a finger. The first song ever has no dock to land in.
    if (reducedMotion || !(pageX > 0)) return;
    hand.current?.measureInWindow((x, y, width, height) =>
      setThrown((last) => ({
        song,
        from: { x: pageX, y: pageY },
        to: { x: x + width / 2, y: y + height / 2 },
        count: (last?.count ?? 0) + 1,
      })),
    );
  };
  return (
    <Toss value={{ toss, hand, caught }}>
      {children}
      {thrown && <Disc key={thrown.count} {...thrown} caught={caught} onGone={() => setThrown(null)} />}
    </Toss>
  );
}

function Disc({ song, from, to, caught, onGone }: Throw & { caught: SharedValue<number>; onGone: () => void }) {
  const way = useSharedValue(0);
  useEffect(() => {
    way.set(
      withTiming(1, { duration: 620, easing: Easing.bezier(0.35, 0, 0.7, 1) }, (done) => {
        if (!done) return;
        caught.set(withSequence(withTiming(1, { duration: 70 }), withSpring(0, { duration: 480, dampingRatio: 0.4 })));
        scheduleOnRN(onGone);
      }),
    );
    // Only once: `onGone` changes with each render of the parent.
  }, []);
  const fly = useAnimatedStyle(() => {
    const at = way.get();
    // Up first, then down into the dock.
    const arc = Math.min(200, from.y * 0.6) * 4 * at * (1 - at);
    const grown = Math.min(1, at * 5);
    return {
      opacity: grown,
      transform: [
        { translateX: from.x + (to.x - from.x) * at - SIZE / 2 },
        { translateY: from.y + (to.y - from.y) * at - arc - SIZE / 2 },
        { rotate: `${at * 540}deg` },
        { scale: (0.4 + 0.6 * grown) * (1 + (touch / SIZE - 1) * at * at) },
      ],
    };
  });
  return (
    <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, fly]}>
        <View renderToHardwareTextureAndroid collapsable={false}>
          <Record song={song} size={SIZE} spinning={false} />
        </View>
      </Animated.View>
    </View>
  );
}
