import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';
import { router, useIsFocused } from 'expo-router';
import { memo, startTransition, useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { engine, type Track } from 'zmusic-engine';

import { useBottomSpace } from '@/components/docked';
import { LetterRail, RAIL } from '@/components/letter-rail';
import { SongTile, tileWidth, useTileHeights } from '@/components/song-tile';
import { landed, useMotion } from '@/motion';
import { space, useTheme } from '@/theme';
import { grids, toGo, type Deal, type GridName } from '@/utils/grids';
import { letterStarts, move, tileAt, type Tile } from '@/utils/library';

/** How long a finger rests on a tile before it lifts. */
const HOLD = 320;
/** How far the finger goes before the wall looks again for where the tile fits. */
const STEP = 16;
/** Near the top or the bottom the wall scrolls: how near, and its top speed in a second. */
const EDGE = 96;
const SPEED = 900;
/** How long the tiles take to come in. */
const DEAL = 1100;

type Props = {
  songs: Track[];
  /** They run from A to Z, so letters can guide you. */
  lettered: boolean;
  onOrder: (ids: string[]) => void;
};

/** The library in the grid you picked. Hold a tile and drag it: the others make room. Hold it and let go for its options. */
export function SongWall({ songs, lettered, onOrder }: Props) {
  const { width, height: screen, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { grid, radius } = useTheme();
  const bottom = useBottomSpace();
  const heights = useTileHeights();
  const reducedMotion = useReducedMotion();

  const needs = new Map(songs.map((track) => [track.id, tileWidth(track.title, fontScale)]));
  /** The tile in your hand: where the finger holds it, from 0 to 1, and its size when it left the wall. */
  const [held, setHeld] = useState<{ tile: Tile; gripX: number; gripY: number; landing: boolean } | null>(null);
  /** The order while you drag. */
  const [draft, setDraft] = useState<Track[] | null>(null);
  /** The same for the gesture, which can end before the next render. */
  const hand = useRef<{ id: string; list: Track[] } | null>(null);
  const list = draft ?? songs;
  const room = width - insets.left - insets.right - space.md - (lettered ? RAIL : space.md);
  const { tiles, height } = grids[grid].lay(list, { room, gap: space.sm, ...heights, need: ({ id }) => needs.get(id) ?? 0 });
  const starts = lettered ? letterStarts(tiles) : [];
  const slot = held && tiles.find((tile) => tile.track.id === held.tile.track.id);

  // Only the tiles near the screen exist. The first frame gets by with the ones you see.
  const [half, setHalf] = useState(0);
  const [touched, setTouched] = useState(false);
  /** The grid whose tiles have come in. */
  const [done, setDone] = useState<GridName | null>(null);
  // Not while the first ones come in, unless you scroll.
  const reach = done || touched || half > 0 ? 1 : 0;
  const top = (half * screen) / 2;
  const shown = tiles
    .filter((tile) => tile.y + tile.height > top - reach * screen && tile.y < top + (1 + 1.5 * reach) * screen)
    // By id, so a tile that moves on the wall stays where it is in the view tree.
    .sort((a, b) => (a.track.id < b.track.id ? -1 : 1));

  const view = useAnimatedRef<Animated.ScrollView>();
  const scroll = useSharedValue(0);
  const lastHalf = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => scheduleOnRN(setTouched, true),
    onScroll: (event) => {
      scroll.set(event.contentOffset.y);
      const now = Math.max(0, Math.floor((event.contentOffset.y * 2) / screen));
      if (now === lastHalf.get()) return;
      lastHalf.set(now);
      scheduleOnRN(setHalf, now);
    },
  });

  /** From 0 to 1 as the tiles come in: when the wall opens, and when you come back with a new grid. */
  const dealt = useSharedValue(reducedMotion ? 1 : 0);
  const due = done !== grid;
  const isFocused = useIsFocused();
  const endDeal = () => startTransition(() => setDone(grid));
  const dealing = useFrameCallback(({ timeSincePreviousFrame }) => {
    // A slow frame, like the first one of a wall, doesn't eat the way in.
    dealt.set(Math.min(1, dealt.get() + Math.min(timeSincePreviousFrame ?? 0, 34) / DEAL));
    if (dealt.get() === 1) scheduleOnRN(endDeal);
  }, false);
  useEffect(() => {
    if (due && !reducedMotion) dealt.set(0);
  }, [dealt, due, reducedMotion]);
  useEffect(() => dealing.setActive(due && isFocused), [dealing, due, isFocused]);

  const tall = useSharedValue(0);
  const finger = useSharedValue({ x: 0, y: 0 });
  /** The place on the wall where it last looked. */
  const looked = useSharedValue({ x: 0, y: 0 });
  const holding = useSharedValue(false);
  const dragged = useSharedValue(false);
  /** 0 in the wall, 1 in your hand. */
  const raise = useSharedValue(0);

  const look = (x: number, y: number) => {
    if (!hand.current) return;
    const { id, list } = hand.current;
    const over = tileAt(tiles, x, y).track.id;
    if (over === id) return;
    const place = (id: string) => list.findIndex((track) => track.id === id);
    hand.current.list = move(list, place(id), place(over));
    setDraft(hand.current.list);
    performAndroidHapticsAsync(AndroidHaptics.Segment_Tick);
  };

  const frames = useFrameCallback(({ timeSincePreviousFrame }) => {
    if (!holding.get()) return;
    const { x, y } = finger.get();
    const past = Math.max(0, y - (tall.get() - bottom - EDGE)) - Math.max(0, EDGE - y);
    // It has to leave the place where you picked it up first, or a hold near the edge would scroll.
    if (past !== 0 && dragged.get()) {
      const by = (Math.max(-1, Math.min(1, past / EDGE)) * SPEED * (timeSincePreviousFrame ?? 0)) / 1000;
      scrollTo(view, 0, Math.max(0, scroll.get() + by), false);
    }
    const at = { x: x - space.md, y: y + scroll.get() };
    if (Math.hypot(at.x - looked.get().x, at.y - looked.get().y) < STEP) return;
    looked.set(at);
    dragged.set(true);
    scheduleOnRN(look, at.x, at.y);
  }, false);

  const lift = (x: number, y: number) => {
    if (tiles.length === 0) return;
    const tile = tileAt(tiles, x, y);
    hand.current = { id: tile.track.id, list: songs };
    frames.setActive(true);
    setHeld({ tile, gripX: (x - tile.x) / tile.width, gripY: (y - tile.y) / tile.height, landing: false });
    setDraft(songs);
    performAndroidHapticsAsync(AndroidHaptics.Long_Press);
  };
  const settle = () => {
    setHeld(null);
    setDraft(null);
  };
  const drop = (moved: boolean) => {
    if (!hand.current) return;
    const { id, list } = hand.current;
    hand.current = null;
    frames.setActive(false);
    if (!moved) openOptions(id);
    else if (list.some((track, i) => track.id !== songs[i]?.id)) onOrder(list.map((track) => track.id));
    setHeld((held) => held && { ...held, landing: true });
    raise.set(withSpring(0, { duration: 320, dampingRatio: 0.85 }, (done) => done && scheduleOnRN(settle)));
  };

  const drag = usePanGesture({
    activateAfterLongPress: HOLD,
    onActivate: (event) => {
      const at = { x: event.x - space.md, y: event.y + scroll.get() };
      finger.set({ x: event.x, y: event.y });
      looked.set(at);
      dragged.set(false);
      holding.set(true);
      raise.set(withSpring(1, { duration: 260, dampingRatio: 0.7 }));
      scheduleOnRN(lift, at.x, at.y);
    },
    onUpdate: (event) => finger.set({ x: event.x, y: event.y }),
    onDeactivate: () => {
      holding.set(false);
      scheduleOnRN(drop, dragged.get());
    },
  });

  // Its new size as it lands, so nothing jumps when the wall has it back.
  const size = held && (held.landing && slot ? slot : held.tile);
  const float = useAnimatedStyle(() => {
    if (!held || !slot || !size) return { opacity: 0 };
    const up = raise.get();
    const { x, y } = finger.get();
    return {
      opacity: 1,
      transform: [
        { translateX: interpolate(up, [0, 1], [slot.x + space.md, x - held.gripX * size.width]) },
        { translateY: interpolate(up, [0, 1], [slot.y - scroll.get(), y - held.gripY * size.height]) },
        { scale: 1 + (reducedMotion ? 0 : 0.05 * up) },
        { rotate: `${reducedMotion ? 0 : 2 * up}deg` },
      ],
    };
  });

  const play = (index: number) => engine.play(songs.map((track) => track.id), index, false);
  const act = (name: string, index: number) => {
    if (name === 'longpress') return openOptions(songs[index].id);
    const to = index + (name === 'later' ? 1 : -1);
    if (to >= 0 && to < songs.length) onOrder(move(songs, index, to).map((track) => track.id));
  };

  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <GestureDetector gesture={drag}>
        <View
          collapsable={false}
          style={{ flex: 1 }}
          onLayout={(event) => tall.set(event.nativeEvent.layout.height)}
        >
          <Animated.ScrollView
            ref={view}
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ height: height + bottom }}
          >
            {shown.map((tile) => (
              <Slot
                key={tile.track.id}
                {...tile}
                lifted={tile.track.id === held?.tile.track.id}
                dealt={dealt}
                deal={grids[grid].deal}
                wait={Math.min(1, Math.max(0, (0.8 * (tile.y - top)) / screen + (0.2 * tile.x) / room))}
                // A tile as wide as the wall has no side, so they take turns.
                side={(tile.width > room / 2 ? tile.index % 2 : tile.x + tile.width / 2 > room / 2) ? 1 : -1}
                onPlay={play}
                onAct={act}
              />
            ))}
          </Animated.ScrollView>
          {held && size && (
            <Animated.View
              aria-hidden
              pointerEvents="none"
              // Only a tile that fills its box can have the box's shadow.
              style={[{ position: 'absolute', borderRadius: radius.md, boxShadow: grids[grid].tile === 'poster' ? '0 14px 30px #00000066' : undefined }, float]}
            >
              <SongTile track={held.tile.track} width={size.width} height={size.height} tall={size.tall} />
            </Animated.View>
          )}
        </View>
      </GestureDetector>
      {starts.length > 1 && (
        <LetterRail
          letters={starts.map((start) => start.letter)}
          bottom={bottom}
          onLetter={(i) => view.current?.scrollTo({ y: starts[i].top, animated: false })}
        />
      )}
    </View>
  );
}

const openOptions = (id: string) => router.push({ pathname: '/song/[id]', params: { id } });

type SlotProps = Tile & {
  /** It's in your hand, and leaves a shadow here. */
  lifted: boolean;
  dealt: SharedValue<number>;
  deal: Deal;
  /** When it comes in, from 0 to 1, and from which side. */
  wait: number;
  side: number;
  onPlay: (index: number) => void;
  onAct: (name: string, index: number) => void;
};

/** A tile's place on the wall. It slides when the place changes. */
const Slot = memo(function Slot({ track, index, x, y, width, height, tall, lifted, dealt, deal, wait, side, onPlay, onAct }: SlotProps) {
  const { reflow } = useMotion();
  const come = useAnimatedStyle(() => {
    if (dealt.get() === 1) return { opacity: 1, transform: [], ...landed };
    const left = toGo(dealt.get(), wait);
    return {
      opacity: Math.min(1, 3 * (1 - left)),
      transform: [
        { perspective: 900 },
        { translateX: left * side * (deal.x ?? 0) * width },
        { translateY: left * (deal.y ?? 0) * height },
        { rotateZ: `${left * side * (deal.turn ?? 0)}deg` },
        { rotateX: `${left * (deal.tip ?? 0)}deg` },
        { rotateY: `${left * side * (deal.flip ?? 0)}deg` },
        { scale: 1 + left * ((deal.scale ?? 1) - 1) },
        { scaleY: 1 + left * ((deal.tallness ?? 1) - 1) },
      ],
    };
  });
  return (
    <Animated.View
      layout={reflow}
      style={{ position: 'absolute', left: x + space.md, top: y, width, height, opacity: lifted ? 0.2 : 1 }}
    >
      <Animated.View style={[deal.tallness !== undefined && { transformOrigin: 'bottom' }, come]}>
        <SongTile
          track={track}
          width={width}
          height={height}
          tall={tall}
          onPress={() => onPlay(index)}
          onAction={(name) => onAct(name, index)}
        />
      </Animated.View>
    </Animated.View>
  );
});
