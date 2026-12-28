import { useState } from 'react';

import { FillKey } from '@/components/fill-key';
import { usePosition } from '@/hooks/use-position';
import { clock } from '@/utils/format';

const STEP = 10_000;

type Props = {
  id: string;
  durationMs: number;
  isPlaying: boolean;
  /** Left out when the song can't be moved. */
  onSeek?: (ms: number) => void;
};

/** The top key of the player's deck. It fills as the song plays, and you drag it to seek. */
export function Scrubber({ id, durationMs, isPlaying, onSeek }: Props) {
  const [position, setPosition] = usePosition(id, isPlaying);
  /** Where the finger is. The song keeps playing from its old place until the finger lifts. */
  const [dragged, setDragged] = useState<number | null>(null);
  const [song, setSong] = useState(id);
  if (song !== id) {
    setSong(id);
    setDragged(null);
  }

  const length = Math.max(durationMs, 1);
  const seek = (ms: number) => {
    const target = Math.min(length, Math.max(0, ms));
    onSeek?.(target);
    setPosition(target);
    setDragged(null);
  };

  const shown = Math.min(dragged ?? position, durationMs);
  return (
    <FillKey
      label="Position in the song"
      valueText={`${clock(shown)} of ${clock(durationMs)}`}
      left={clock(shown)}
      right={clock(durationMs)}
      share={Math.min(1, position / length)}
      disabled={!onSeek}
      onDrag={(share) => setDragged(share * length)}
      onRelease={(share) => seek(share * length)}
      onNudge={(by) => seek(position + by * STEP)}
    />
  );
}
