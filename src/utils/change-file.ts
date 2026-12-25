import { PermissionsAndroid, Platform } from 'react-native';
import type { FileChange } from 'zmusic-engine';

/**
 * Runs a rename or delete. Android 8 and 9 want storage permission first. From Android 10 on,
 * the engine shows the system's own confirmation when one is needed.
 */
export async function changeFile(change: () => Promise<FileChange>): Promise<FileChange> {
  if (Number(Platform.Version) < 29) {
    const answer = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
    if (answer !== 'granted') {
      return { status: 'failed', message: 'Zmusic needs storage access to change files. Allow it in the app settings.' };
    }
  }
  return change();
}
