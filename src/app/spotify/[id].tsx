import { useLocalSearchParams } from 'expo-router';

import { SpotifyBar } from '@/components/now-playing-bar';
import { Page } from '@/components/page';
import { SpotifySongs } from '@/screens/spotify-songs';

export default function SpotifySongsRoute() {
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  return (
    <Page title={name} dock={<SpotifyBar />}>
      <SpotifySongs id={id} />
    </Page>
  );
}
