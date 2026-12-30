import { useLocalSearchParams } from 'expo-router';

import { Album } from '@/screens/album';

export default function AlbumRoute() {
  return <Album id={useLocalSearchParams<{ id: string }>().id} />;
}
