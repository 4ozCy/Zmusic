import { use, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { GlassSource, useEngine } from 'zmusic-engine';

import { Backdrop } from '@/components/backdrop';
import { useBottomSpace } from '@/components/docked';
import { Icon } from '@/components/icon';
import { Deck, Key, KeyRow } from '@/components/key';
import { Press } from '@/components/press';
import { Record } from '@/components/record';
import { Rise } from '@/components/rise';
import { Text } from '@/components/text';
import { LookContext, Paint, space, type, useTheme, WearContext } from '@/theme';
import { posterSize } from '@/utils/format';
import { signature } from '@/utils/library';
import { changeStyle, modes, styles, type Look, type Mode, type StyleName } from '@/utils/look';
import { themes, type ThemeName } from '@/utils/palette';

const keys = <T extends object>(from: T) => Object.keys(from) as (keyof T)[];

export function LookPicker() {
  const { alwaysDark, detail, title } = useTheme();
  const look = use(LookContext);
  const wear = use(WearContext);
  /** Starts at the style you wear. A tap on another one leaves the row where it is. */
  const [start] = useState(() => keys(styles).indexOf(look.style) * (WIDTH + 2 * (GAP + LINE) + space.md));
  const pick = (change: Partial<Look>) => (event: { nativeEvent: { pageX: number; pageY: number } }) =>
    wear(change, event.nativeEvent.pageX, event.nativeEvent.pageY);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: useBottomSpace(), gap: space.xl }}>
      <Section order={0} title="Style" detail={detail}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: start, y: 0 }}
          contentContainerStyle={{ paddingHorizontal: space.edge, gap: space.md }}
        >
          {keys(styles).map((name) => (
            <Press
              key={name}
              label={`${styles[name].title}. ${styles[name].detail}`}
              state={{ selected: name === look.style }}
              onPress={pick(changeStyle(look, name))}
            >
              <Sample style={name} selected={name === look.style} />
            </Press>
          ))}
        </ScrollView>
      </Section>
      <Section order={1} title="Colors">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space.edge, gap: space.sm }}>
          {keys(themes).map((name) => (
            <Swatch key={name} theme={name} selected={name === look.theme} onPress={pick({ theme: name })} />
          ))}
        </View>
      </Section>
      <Section order={2} title="Light or dark" detail={alwaysDark ? `${title} is always dark` : undefined}>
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
