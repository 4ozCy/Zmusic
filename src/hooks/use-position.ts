import { useEffect, useState } from 'react';
import { engine } from 'zmusic-engine';

/** Where the song is, in ms, read each `every` ms while it plays. The setter shows a seek before the next read. */
export function usePosition(id: string | null, isPlaying: boolean, every = 500) {
  const [position, setPosition] = useState(0);
  const [song, setSong] = useState(id);
  if (song !== id) {
    setSong(id);
    setPosition(0);
  }

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    // Each read waits for the last one, so they can't pile up on a slow phone.
    const read = async () => {
      const ms = await engine.getPosition();
      if (!mounted) return;
      setPosition(ms);
      // Paused, the position only moves by a seek from outside (a headset, the notification).
      timer = setTimeout(read, isPlaying ? every : Math.max(every, 1000));
    };
    read();
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [id, isPlaying, every]);

  return [position, setPosition] as const;
}
