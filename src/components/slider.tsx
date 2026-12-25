import { Host } from '@expo/ui';
import { Slider as ComposeSlider } from '@expo/ui/jetpack-compose';
import { semantics } from '@expo/ui/jetpack-compose/modifiers';

import { useTheme } from '@/theme';

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  steps?: number;
  onChange: (value: number) => void;
  onRelease?: () => void;
};

export function Slider({ label, value, min, max, steps, onChange, onRelease }: Props) {
  const { colors, isDark } = useTheme();
  return (
    <Host matchContents={{ vertical: true }} colorScheme={isDark ? 'dark' : 'light'} style={{ width: '100%' }}>
      <ComposeSlider
        value={value}
        min={min}
        max={max}
        steps={steps}
        onValueChange={onChange}
        onValueChangeFinished={onRelease}
        modifiers={[semantics({ contentDescription: label })]}
        colors={{
          thumbColor: colors.accent,
          activeTrackColor: colors.accent,
          inactiveTrackColor: colors.line,
          activeTickColor: 'transparent',
          inactiveTickColor: 'transparent',
        }}
      />
    </Host>
  );
}
