import { useLocalSearchParams } from 'expo-router';

import { Page } from '@/components/page';
import { Rename } from '@/screens/rename';

export default function RenameRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Page title="Rename file">
      <Rename id={id} />
    </Page>
  );
}
