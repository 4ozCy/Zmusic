import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, ToastAndroid } from 'react-native';
import { engine, useEngine, type Track } from 'zmusic-engine';

import { Button } from '@/components/button';
import { useBottomSpace } from '@/components/docked';
import { Empty } from '@/components/empty';
import { Text } from '@/components/text';
import { useTracksById } from '@/hooks/use-tracks-by-id';
import { fontFamily, radius, space, type, useTheme } from '@/theme';
import { changeFile } from '@/utils/change-file';

export function Rename({ id }: { id: string }) {
  const track = useTracksById().get(id);
  const loaded = useEngine('tracks');
  if (track) return <RenameForm track={track} />;
  return loaded ? <Empty title="Song not found" body="That song is no longer in the library." /> : null;
}

function RenameForm({ track }: { track: Track }) {
  const { colors } = useTheme();
  const fileName = track.fileName ?? track.title;
  const dot = fileName.lastIndexOf('.');
  const current = dot > 0 ? fileName.slice(0, dot) : fileName;
  const [name, setName] = useState(current);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const problem = engine.nameProblem(name, fileName);
  const canSave = !problem && name.trim() !== current;

  const save = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setFailure(null);
    const result = await changeFile(() => engine.rename(track.id, name));
    setSaving(false);
    if (result.status === 'failed') setFailure(result.message);
    if (result.status !== 'done') return;
    ToastAndroid.show(`Renamed to “${result.fileName ?? name.trim()}”`, ToastAndroid.SHORT);
    router.back();
  };

  const error = problem ?? failure;
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: space.edge, paddingBottom: useBottomSpace(), gap: space.lg, alignItems: 'stretch' }}
    >
      <TextInput
        autoFocus
        multiline
        submitBehavior="blurAndSubmit"
        value={name}
        onChangeText={(text) => {
          setFailure(null);
          setName(text.replace(/\n/g, ' '));
        }}
        onSubmitEditing={save}
        editable={!saving}
        accessibilityLabel="File name"
        autoCorrect={false}
        returnKeyType="done"
        cursorColor={colors.accent}
        selectionColor={colors.accent}
        style={{
          ...type.heading,
          lineHeight: undefined,
          fontFamily,
          color: colors.text,
          padding: space.lg,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: error ? colors.danger : colors.line,
          backgroundColor: colors.pressed,
        }}
      />
      <Text color={error ? 'danger' : 'secondary'} accessibilityLiveRegion="polite">
        {error ?? 'This renames the file on your phone. Zmusic uses the file name as the title.'}
      </Text>
      <Button title="Rename" onPress={save} disabled={!canSave} loading={saving} />
    </ScrollView>
  );
}
