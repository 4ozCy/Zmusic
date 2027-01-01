import { engine, type Track } from 'zmusic-engine';

import { Icon } from '@/components/icon';
import { Kick } from '@/components/kick';
import { Deck, Key, KeyRow } from '@/components/key';
import { Text } from '@/components/text';

type Props = {
  label: string;
  tracks: Track[];
  shuffleTitle?: string;
  /** What Shuffle plays, if not the same songs. */
  shuffleTracks?: Track[];
};

export function PlayKeys({ label, tracks, shuffleTitle = 'Shuffle', shuffleTracks = tracks }: Props) {
  const ids = (list: Track[]) => list.map((track) => track.id);
  return (
    <Deck>
      <KeyRow>
        <Key label={label} tone="solid" height={64} onPress={() => engine.play(ids(tracks), 0, false)}>
          <Icon name="play" size={32} color="onAccent" />
          <Text variant="key" color="onAccent">
            Play
          </Text>
        </Key>
        <Key
          label={shuffleTitle}
          height={64}
          onPress={() => engine.play(ids(shuffleTracks), Math.floor(Math.random() * shuffleTracks.length), true)}
        >
          <Kick move="flip">
            <Icon name="shuffle" />
          </Kick>
          <Text variant="key">{shuffleTitle}</Text>
        </Key>
      </KeyRow>
    </Deck>
  );
}
