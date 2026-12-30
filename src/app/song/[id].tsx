import { useLocalSearchParams } from 'expo-router';

import { SongOptions } from '@/screens/song-options';

export default function SongOptionsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SongOptions id={id} />;
}
