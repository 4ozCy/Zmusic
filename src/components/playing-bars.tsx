import { BarsView, useEngine } from 'zmusic-engine';

import { useTheme } from '@/theme';

/** Marks the current song in a list. The bars move to the music and drop when it's paused. */
export function PlayingBars() {
  const { colors } = useTheme();
  const isPlaying = useEngine('player')?.isPlaying ?? false;
  return <BarsView aria-hidden fill={colors.accent} playing={isPlaying} style={{ width: 29, height: 24 }} />;
}
