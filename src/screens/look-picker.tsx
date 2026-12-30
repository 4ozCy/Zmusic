import { startTransition, use, useEffect, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GlassSource, useEngine, type Track } from 'zmusic-engine';

import { Backdrop } from '@/components/backdrop';
import { useBottomSpace } from '@/components/docked';
import { Icon } from '@/components/icon';
import { Deck, Key, KeyRow } from '@/components/key';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Rise } from '@/components/rise';
import { SongTile, tileWidth, useTileHeights } from '@/components/song-tile';
import { Text } from '@/components/text';
import { LookContext, Paint, space, type, useTheme, WearContext } from '@/theme';
import { posterSize } from '@/utils/format';
import { grids, type GridName } from '@/utils/grids';
import { signature } from '@/utils/library';
import { changeStyle, modes, styles, type Look, type Mode, type StyleName } from '@/utils/look';
import { themes, type ThemeName } from '@/utils/palette';

const keys = <T extends object>(from: T) => Object.keys(from) as (keyof T)[];

export function LookPicker() {
  const { alwaysDark, detail, title } = useTheme();
  const look = use(LookContext);
  const wear = use(WearContext);
  /** Each row starts at what you wear. A tap on another one leaves the row where it is. */
  const [start] = useState(() => ({ style: keys(styles).indexOf(look.style), grid: keys(grids).indexOf(look.grid) }));
  const pick = (change: Partial<Look>) => (event: { nativeEvent: { pageX: number; pageY: number } }) =>
    wear(change, event.nativeEvent.pageX, event.nativeEvent.pageY);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: useBottomSpace(), gap: space.xl }}>
      <Section order={0} title="Style" detail={detail}>
        <FlatList
          {...row}
          data={keys(styles)}
          extraData={look}
          initialScrollIndex={start.style}
          renderItem={({ item: name }) => (
            <Press
              label={`${styles[name].title}. ${styles[name].detail}`}
              state={{ selected: name === look.style }}
              onPress={pick(changeStyle(look, name))}
              style={{ width: SAMPLE, marginRight: space.md }}
            >
              <Sample style={name} selected={name === look.style} />
            </Press>
          )}
        />
      </Section>
      <Section order={1} title="Library grid" detail={grids[look.grid].detail}>
        <FlatList
          {...row}
          data={keys(grids)}
          extraData={look}
          initialScrollIndex={start.grid}
          renderItem={({ item: name }) => (
            <Press
              label={`${grids[name].title}. ${grids[name].detail}`}
              state={{ selected: name === look.grid }}
              onPress={pick({ grid: name })}
              style={{ width: SAMPLE, marginRight: space.md, gap: space.sm }}
            >
              <GridSample grid={name} selected={name === look.grid} />
              <Text variant="label" color={name === look.grid ? 'accent' : 'text'} style={{ textAlign: 'center' }}>
                {grids[name].title}
              </Text>
            </Press>
          )}
        />
      </Section>
      <Section order={2} title="Colors">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space.edge, gap: space.sm }}>
          {keys(themes).map((name) => (
            <Swatch key={name} theme={name} selected={name === look.theme} onPress={pick({ theme: name })} />
          ))}
        </View>
      </Section>
      <Section order={3} title="Light or dark" detail={alwaysDark ? `${title} is always dark` : undefined}>
        <View style={{ paddingHorizontal: space.md }}>
          <Deck>
            <KeyRow>
              {keys(modes).map((name: Mode) => {
                const on = name === (alwaysDark ? 'dark' : look.mode);
                return (
                  <Key key={name} label={modes[name]} state={{ selected: on }} tone={on ? 'solid' : 'plain'} disabled={alwaysDark} onPress={pick({ mode: name })}>
                    <Text variant="key" color={on ? 'onAccent' : 'text'}>
                      {modes[name]}
                    </Text>
                  </Key>
                );
              })}
            </KeyRow>
          </Deck>
        </View>
      </Section>
    </ScrollView>
  );
}

function Section({ order, title, detail, children }: { order: number; title: string; detail?: string; children: React.ReactNode }) {
  return (
    <Rise order={order} style={{ gap: space.md }}>
      <View style={{ paddingHorizontal: space.edge }}>
        <Text variant="heading" accessibilityRole="header">
          {title}
        </Text>
        {detail && (
          <Text variant="small" color="secondary">
            {detail}
          </Text>
        )}
      </View>
      {children}
    </Rise>
  );
}

const WIDTH = 160;
const HEIGHT = 256;
/** Between a sample and the line that marks the one you wear. */
const GAP = 4;
const LINE = 3;
const SAMPLE = WIDTH + 2 * (GAP + LINE);
const STEP = SAMPLE + space.md;

/** A row of samples. Each holds a screen of parts, so only those in view and the next ones exist. */
const row = {
  horizontal: true,
  keyExtractor: (name: string) => name,
  getItemLayout: (_: unknown, index: number) => ({ index, length: STEP, offset: STEP * index }),
  initialNumToRender: 3,
  maxToRenderPerBatch: 1,
  windowSize: 3,
  showsHorizontalScrollIndicator: false,
  contentContainerStyle: { paddingHorizontal: space.edge },
} as const;

/** A small screen in a style, with its real parts. */
function Sample({ style, selected }: { style: StyleName; selected: boolean }) {
  const look = use(LookContext);
  const { colors } = useTheme();
  return (
    <View style={{ padding: GAP, borderWidth: LINE, borderColor: selected ? colors.accent : 'transparent', borderRadius: styles[style].radius.md + GAP }}>
      <LookContext value={{ ...look, ...changeStyle(look, style) }}>
        <Screen />
      </LookContext>
    </View>
  );
}

function Screen() {
  const { isDark, poster, radius, title } = useTheme();
  const player = useEngine('player');
  const song = player?.id ? player : { id: null, title: 'Zmusic', artist: 'Zmusic' };
  return (
    <Paint value={poster(signature(song), isDark)}>
      <View style={{ width: WIDTH, height: HEIGHT, borderRadius: radius.md, overflow: 'hidden' }}>
        <GlassSource style={StyleSheet.absoluteFill}>
          <Backdrop width={WIDTH} height={HEIGHT} seed={0} />
          <View style={{ position: 'absolute', left: (WIDTH - 116) / 2, top: 54 }}>
            <Record song={song} size={116} spinning={false} />
          </View>
        </GlassSource>
        <View style={{ flex: 1, padding: space.md, justifyContent: 'space-between' }}>
          <Text variant="title" numberOfLines={1} allowFontScaling={false} style={{ fontSize: Math.min(posterSize(title, WIDTH - 2 * space.md, HEIGHT), type.title.fontSize) }}>
            {title}
          </Text>
          <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
            <Deck>
              <KeyRow>
                <Key label="" tone="solid" onPress={() => {}}>
                  <Icon name="play" color="onAccent" />
                </Key>
                <Key label="" onPress={() => {}}>
                  <Icon name="next" />
                </Key>
              </KeyRow>
            </Deck>
          </View>
        </View>
      </View>
    </Paint>
  );
}

const GRID_HEIGHT = 224;
/** The width of the wall a sample shows, and how much smaller it draws it. */
const WALL = 360;
const SHRINK = (WIDTH - 2 * space.sm) / WALL;
const STAND_IN: Track = { id: '0', title: 'Zmusic', artist: 'Zmusic', laufey: false, album: '', albumId: '', trackNumber: 0, durationMs: 180_000, dateAdded: 0, fileName: null };

/** The top of your library in a grid, small. */
function GridSample({ grid, selected }: { grid: GridName; selected: boolean }) {
  const look = use(LookContext);
  const { colors, radius } = useTheme();
  const { fontScale } = useWindowDimensions();
  const heights = useTileHeights();
  const all = useEngine('tracks');
  const songs = all?.length ? all : [STAND_IN];
  // A small library goes round again, so each sample is full.
  const tracks = Array.from({ length: 18 }, (_, i) => songs[i % songs.length]);
  // After the page has opened. All these tiles would hold it up.
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => startTransition(() => setOpen(true)), 300);
    return () => clearTimeout(timer);
  }, []);
  const { tiles } = grids[grid].lay(open ? tracks : [], { room: WALL, gap: space.sm, ...heights, need: ({ title }) => tileWidth(title, fontScale) });
  return (
    <View style={{ padding: GAP, borderWidth: LINE, borderColor: selected ? colors.accent : 'transparent', borderRadius: radius.md + GAP }}>
      <LookContext value={{ ...look, grid }}>
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          style={{ height: GRID_HEIGHT, padding: space.sm, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.pressed }}
        >
          <View style={{ width: WALL, transformOrigin: 'top left', transform: [{ scale: SHRINK }] }}>
            {tiles
              .filter((tile) => tile.y * SHRINK < GRID_HEIGHT)
              .map(({ index, x, y, ...tile }) => (
                <View key={index} style={{ position: 'absolute', left: x, top: y }}>
                  <SongTile track={tile.track} width={tile.width} height={tile.height} tall={tile.tall} still />
                </View>
              ))}
          </View>
        </View>
      </LookContext>
    </View>
  );
}

const DISC = 40;

/** A theme as three small records in its colors. */
function Swatch({ theme, selected, onPress }: { theme: ThemeName; selected: boolean; onPress: React.ComponentProps<typeof Press>['onPress'] }) {
  const { colors, radius } = useTheme();
  const { title, palettes } = themes[theme];
  return (
    <Press
      label={title}
      state={{ selected }}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.sm,
        paddingRight: space.lg,
        borderRadius: radius.key,
        backgroundColor: selected ? colors.accent : colors.pressed,
      }}
    >
      <View style={{ flexDirection: 'row' }}>
        {palettes.slice(0, 3).map(({ light }, i) => (
          <View
            key={light.near}
            style={{ width: DISC, height: DISC, marginLeft: i && -DISC / 2, borderRadius: DISC / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: light.accent, borderWidth: 1, borderColor: light.near }}
          >
            <View style={{ width: DISC * 0.6, height: DISC * 0.6, borderRadius: DISC / 2, backgroundColor: light.near }} />
          </View>
        ))}
      </View>
      <Text variant="label" color={selected ? 'onAccent' : 'text'}>
        {title}
      </Text>
    </Press>
  );
}
