import { SongDock } from '@/components/now-playing-bar';
import { Page } from '@/components/page';
import { AudioExtraction } from '@/screens/audio-extraction';

export default function AudioExtractionRoute() {
  return (
    <Page title="Audio extraction" dock={<SongDock />}>
      <AudioExtraction />
    </Page>
  );
}
