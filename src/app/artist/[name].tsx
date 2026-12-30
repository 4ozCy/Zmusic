import { useLocalSearchParams } from 'expo-router';

import { Artist } from '@/screens/artist';

export default function ArtistRoute() {
  return <Artist name={useLocalSearchParams<{ name: string }>().name} />;
}
