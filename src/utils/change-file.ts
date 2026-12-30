import { PermissionsAndroid, Platform } from 'react-native';
import type { FileChange } from 'zmusic-engine';

/** Android 8 and 9 want storage permission before an app changes or adds files. Asks for it there. */
export async function canWriteFiles(): Promise<boolean> {
  if (Number(Platform.Version) >= 29) return true;
  return (await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE)) === 'granted';
}

/**
 * Runs a rename or delete. From Android 10 on,
 * the engine shows the system's own confirmation when one is needed.
 */
export async function changeFile(change: () => Promise<FileChange>): Promise<FileChange> {
  if (!(await canWriteFiles())) {
    return { status: 'failed', message: 'Zmusic needs storage access to change files. Allow it in the app settings.' };
  }
  return change();
}
