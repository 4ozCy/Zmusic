import { engine, useEngine } from 'zmusic-engine';

import { Button } from '@/components/button';
import { Empty } from '@/components/empty';

/** Home and Library show this while the phone has no songs. */
export function NoMusic() {
  const scan = useEngine('scan');
  return (
    <Empty
      title={scan?.error ? 'Zmusic couldn’t read your music' : 'No music on this phone yet'}
      body={scan?.error ?? 'Copy some audio files to this phone, then scan again.'}
    >
      <Button title={scan?.scanning ? 'Scanning' : 'Scan again'} loading={scan?.scanning} onPress={() => engine.rescan()} />
    </Empty>
  );
}
