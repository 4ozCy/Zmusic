import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, FaderBoard, useEngine } from 'zmusic-engine';

import { Chip } from '@/components/chip';
import { FillKey } from '@/components/fill-key';
import { Page } from '@/components/page';
import { PRESET_WIDTH, PresetKey } from '@/components/preset-key';
import { Rise } from '@/components/rise';
import { SwitchLook } from '@/components/switch-row';
import { Text } from '@/components/text';
import { space, touch, useTheme } from '@/theme';
import { decibels } from '@/utils/format';

const LIMIT = 12;

/** "31" -> "31 Hz", "16k" -> "16 kHz" */
const hertz = (band: string) => (band.endsWith('k') ? `${band.slice(0, -1)} kHz` : `${band} Hz`);

export function Equalizer() {
  const { colors, display, radius } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const eq = useEngine('equalizer');
  const playing = useEngine('player')?.isPlaying ?? false;
  /** The fader under the finger. The title reads it out, as the finger covers it. */
  const [held, setHeld] = useState<{ band: number; db: number } | null>(null);
  if (!eq) return null;

  const wide = width > height;
  const untouched = eq.preset === 'Flat' && eq.bassDb === 0 && eq.preampDb === 0;

  const board = (
    <Rise order={0} style={{ flex: 1, minHeight: wide ? undefined : 240, paddingHorizontal: space.md }}>
      <FaderBoard
        style={{ flex: 1, flexDirection: 'row' }}
        gains={eq.gainsDb}
        on={eq.enabled}
        playing={playing}
        fill={colors.accent}
        ink={colors.onAccent}
        text={colors.text}
        track={colors.pressed}
        rest={colors.line}
        cornerRadius={radius.key}
        fontFamily={display.family}
        onSet={({ nativeEvent: { band, db, held } }) => {
          setHeld(held ? { band, db } : null);
          if (held) engine.setEqBand(band, db);
        }}
      >
        {engine.eqBands.map((band, i) => {
          const db = eq.gainsDb[i];
          return (
            <View
              key={band}
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={hertz(band)}
              accessibilityValue={{ text: decibels(db) }}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={({ nativeEvent }) =>
                engine.setEqBand(i, Math.min(LIMIT, Math.max(-LIMIT, db + (nativeEvent.actionName === 'increment' ? 1 : -1))))
              }
              style={{ flex: 1 }}
            />
          );
        })}
      </FaderBoard>
    </Rise>
  );

  const controls = (
    <>
      <Rise order={1}>
        <Presets preset={eq.enabled ? eq.preset : null} />
      </Rise>
      <Rise order={2} style={{ paddingHorizontal: space.md, gap: space.sm }}>
        <Level title="Bass boost" db={eq.bassDb} min={0} max={10} onChange={(db) => engine.setEqBass(db)} />
        <Level title="Preamp" db={eq.preampDb} min={-12} max={6} onChange={(db) => engine.setEqPreamp(db)} />
        <View style={{ minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingLeft: space.sm }}>
          <Text variant="small" color="secondary" style={{ flex: 1 }}>
            Crackling? Turn the preamp down.
          </Text>
          {!untouched && <Chip title="Reset all" onPress={() => engine.resetEq()} />}
        </View>
      </Rise>
    </>
  );

  return (
    <Page
      still
      over={held ? hertz(engine.eqBands[held.band]) : 'Equalizer'}
      title={held ? decibels(held.db) : eq.enabled ? (eq.preset ?? 'Custom') : 'Off'}
      trailing={
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Equalizer"
          accessibilityState={{ checked: eq.enabled }}
          onPress={() => engine.setEqEnabled(!eq.enabled)}
          style={{ minWidth: 64, minHeight: touch, alignItems: 'center', justifyContent: 'center' }}
        >
          <SwitchLook value={eq.enabled} />
        </Pressable>
      }
    >
      {wide ? (
        <View style={{ flex: 1, flexDirection: 'row', paddingBottom: insets.bottom + space.sm }}>
          {board}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: space.md }}>
            {controls}
          </ScrollView>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ flexGrow: 1, gap: space.lg, paddingBottom: insets.bottom + space.sm }}>
          {board}
          {controls}
        </ScrollView>
      )}
    </Page>
  );
}

function Presets({ preset }: { preset: string | null }) {
  // Opens at the preset in use, with a bit of the one before it. After that only a finger moves the row.
  const [start] = useState(() => {
    const chosen = engine.eqPresets.findIndex(({ label }) => label === preset);
    return { x: Math.max(0, chosen * (PRESET_WIDTH + space.sm) - space.xxl), y: 0 };
  });
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentOffset={start}
      contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.md }}
    >
      {engine.eqPresets.map(({ label, gainsDb }) => (
        <PresetKey
          key={label}
          title={label}
          gainsDb={gainsDb}
          selected={label === preset}
          onPress={() => engine.setEqPreset(label)}
        />
      ))}
    </ScrollView>
  );
}

type LevelProps = { title: string; db: number; min: number; max: number; onChange: (db: number) => void };

function Level({ title, db, min, max, onChange }: LevelProps) {
  return (
    <FillKey
      inScroll
      label={title}
      valueText={decibels(db)}
      left={title}
      right={decibels(db)}
      share={(db - min) / (max - min)}
      stops={(max - min) * 2}
      onDrag={(share) => {
        const next = Math.round((min + share * (max - min)) * 2) / 2;
        onChange(next);
        performAndroidHapticsAsync(next === 0 ? AndroidHaptics.Segment_Tick : AndroidHaptics.Segment_Frequent_Tick);
      }}
      onNudge={(by) => onChange(Math.min(max, Math.max(min, db + by)))}
    />
  );
}
