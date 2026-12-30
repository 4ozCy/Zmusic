import { useMemo } from 'react';
import { useEngine, type Track } from 'zmusic-engine';

export function useTracksById(): Map<string, Track> {
  const tracks = useEngine('tracks');
  return useMemo(() => new Map(tracks?.map((track) => [track.id, track])), [tracks]);
}
