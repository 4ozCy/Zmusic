import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { engine, useEngine } from 'zmusic-engine';

import { Button } from '@/components/button';
import { useBottomSpace } from '@/components/docked';
import { Record } from '@/components/record';
import { Rise } from '@/components/rise';
import { SwitchRow } from '@/components/switch-row';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { useTracksById } from '@/hooks/use-tracks-by-id';
import { useMotion } from '@/motion';
import { space } from '@/theme';
import { canWriteFiles } from '@/utils/change-file';
import { linkIn } from '@/utils/link';

/** On the turntable until there's a song. */
const BLANK = { id: null, title: 'Zmusic', artist: 'Zmusic' };

export function AudioExtraction() {
  const extraction = useEngine('extraction');
  const player = useEngine('player');
  const { rollIn, shrink, arrive } = useMotion();
  const { width, height } = useWindowDimensions();
  const [link, setLink] = useState('');
  const [cover, setCover] = useState(true);
  /** What's wrong before the engine starts. */
  const [problem, setProblem] = useState<string | null>(null);
  const status = extraction?.status ?? 'idle';
  const song = useTracksById().get(extraction?.status === 'done' ? extraction.id : '');
  const room = Math.min(width, height) * 0.72;

  const extract = async () => {
    const found = linkIn(link);
    if (!found) return setProblem('Paste a YouTube or SoundCloud link.');
    if (!(await canWriteFiles())) return setProblem('Zmusic needs storage access to save songs. Allow it in the app settings.');
    engine.extract(found, cover);
  };
  const error = problem ?? (extraction?.status === 'failed' ? extraction.message : null);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ flexGrow: 1, paddingTop: space.sm, paddingBottom: useBottomSpace(), gap: space.xl }}
    >
      <Rise order={0}>
        {status === 'idle' || status === 'failed' ? (
          <View style={{ gap: space.lg }}>
            <View style={{ paddingHorizontal: space.edge, gap: space.md }}>
              <TextField
                value={link}
                onChangeText={(text) => {
                  setLink(text);
                  setProblem(null);
                  if (status === 'failed') engine.clearExtraction();
                }}
                onSubmitEditing={extract}
                placeholder="https://youtu.be/…"
                accessibilityLabel="YouTube link"
                autoCapitalize="none"
                inputMode="url"
                returnKeyType="go"
                invalid={!!error}
              />
              <Text color={error ? 'danger' : 'secondary'} accessibilityLiveRegion="polite">
                {error ?? 'Paste a link from YouTube or SoundCloud. Zmusic saves the audio in Music/Zmusic on your phone.'}
              </Text>
            </View>
            <SwitchRow title="Album cover" detail="Puts a square picture in the file" value={cover} onChange={setCover} />
            <View style={{ paddingHorizontal: space.edge }}>
              <Button title="Extract audio" onPress={extract} disabled={link.trim() === ''} />
            </View>
          </View>
        ) : (
          <Animated.View key={status} entering={arrive?.(1)} style={{ paddingHorizontal: space.edge, gap: space.lg }}>
            <View accessible accessibilityLiveRegion="polite" style={{ gap: space.xs }}>
              <Text variant="title" numberOfLines={3}>
                {extraction?.status === 'done' ? (song?.title ?? extraction.fileName.replace(/\.\w+$/, '')) : 'Getting the audio'}
              </Text>
              <Text color="secondary">
                {status === 'working'
                  ? 'The server fetches the song first. That can take a minute. You can leave this page.'
                  : 'Saved in Music/Zmusic.'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
              {song && <Button title="Play" icon="play" onPress={() => engine.play([song.id], 0, false)} />}
              <Button
                title={status === 'working' ? 'Cancel' : 'Another link'}
                variant="secondary"
                onPress={() => {
                  if (status === 'done') setLink('');
                  engine.clearExtraction();
                }}
              />
            </View>
          </Animated.View>
        )}
      </Rise>
      <Rise order={1} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {/* The new song's record rolls in and pushes the blank one out. */}
        <View style={{ width: room, height: room }}>
          <Animated.View key={song?.id ?? ''} entering={song && rollIn?.(1)} exiting={shrink} style={{ position: 'absolute' }}>
            <Record
              song={song ?? BLANK}
              size={room * 0.84}
              room={room}
              spinning={status === 'working' || (!!song && player?.id === song.id && player.isPlaying)}
              progress={extraction?.status === 'working' ? Math.max(0, extraction.progress) : -1}
            />
          </Animated.View>
        </View>
      </Rise>
    </ScrollView>
  );
}
