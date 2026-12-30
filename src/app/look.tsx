import { SongDock } from '@/components/now-playing-bar';
import { Page } from '@/components/page';
import { LookPicker } from '@/screens/look-picker';

export default function LookRoute() {
  return (
    <Page title="Look" dock={<SongDock />}>
      <LookPicker />
    </Page>
  );
}
