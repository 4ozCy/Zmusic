import { useEffect, useState } from 'react';
import { useEngine } from 'zmusic-engine';

import { clock } from '@/utils/format';

/** What the sleep timer is doing: "12:04", "End of song", or null when it is off. */
export function useSleepLabel(): string | null {
  const timer = useEngine('sleepTimer');
  const endsAt = timer?.kind === 'at' ? timer.endsAt : null;
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (endsAt === null) return;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [endsAt]);

  if (endsAt !== null) return clock(endsAt - now);
  return timer?.kind === 'endOfSong' ? 'End of song' : null;
}
