import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { engine, useEngine } from 'zmusic-engine';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { EqBand } from '@/components/eq-band';
import { Slider } from '@/components/slider';
import { SwitchRow } from '@/components/switch-row';
import { Text } from '@/components/text';
import { space } from '@/theme';
import { decibels } from '@/utils/format';

const halfStep = (db: number) => Math.round(db * 2) / 2;

export function Equalizer() {
  const insets = useSafeAreaInsets();
  const eq = useEngine('equalizer');
  if (!eq) return null;
  return (
    <ScrollView contentContainerStyle={{ gap: space.xl, paddingBottom: insets.bottom + space.xl }}>
      <SwitchRow
        title="Use equalizer"
        detail={eq.enabled ? (eq.preset ?? 'Your own settings') : 'Off. Moving a slider turns it on.'}
        value={eq.enabled}
        onChange={(on) => engine.setEqEnabled(on)}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.edge }}
      >
        {engine.eqPresets.map((preset) => (
          <Chip key={preset} title={preset} selected={preset === eq.preset} onPress={() => engine.setEqPreset(preset)} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', paddingHorizontal: space.md, opacity: eq.enabled ? 1 : 0.5 }}>
        {engine.eqBands.map((frequency, band) => (
          <EqBand
            key={frequency}
            frequency={frequency}
            db={eq.gainsDb[band]}
            onChange={(db) => engine.setEqBand(band, db)}
          />
        ))}
      </View>
      <Level
        title="Bass boost"
        db={eq.bassDb}
        min={0}
        max={10}
        onChange={(db) => engine.setEqBass(db)}
      />
      <Level
        title="Preamp"
        detail="Turn this down if loud songs crackle."
        db={eq.preampDb}
        min={-12}
        max={6}
        onChange={(db) => engine.setEqPreamp(db)}
      />
      <View style={{ paddingHorizontal: space.edge, alignItems: 'flex-start' }}>
        <Button title="Reset all" variant="secondary" onPress={() => engine.resetEq()} />
      </View>
    </ScrollView>
  );
}

type LevelProps = {
  title: string;
  detail?: string;
  db: number;
  min: number;
  max: number;
  onChange: (db: number) => void;
};

function Level({ title, detail, db, min, max, onChange }: LevelProps) {
  return (
    <View style={{ paddingHorizontal: space.edge }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.lg }}>
        <Text variant="label">{title}</Text>
        <Text color="secondary">
          {decibels(db)}
        </Text>
      </View>
      {detail && (
        <Text variant="small" color="secondary">
          {detail}
        </Text>
      )}
      <Slider
        label={title}
        value={db}
        min={min}
        max={max}
        onChange={(value) => {
          if (halfStep(value) !== db) onChange(halfStep(value));
        }}
      />
    </View>
  );
}
