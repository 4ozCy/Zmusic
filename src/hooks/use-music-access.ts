import { useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { engine } from 'zmusic-engine';

const { READ_MEDIA_AUDIO, READ_EXTERNAL_STORAGE, POST_NOTIFICATIONS } = PermissionsAndroid.PERMISSIONS;
const hasAudioPermission = Number(Platform.Version) >= 33;
const audio = hasAudioPermission ? READ_MEDIA_AUDIO : READ_EXTERNAL_STORAGE;

type Access = 'checking' | 'granted' | 'needed' | 'blocked';

/** Whether Zmusic may read the phone's music. `blocked`: Android won't ask again, only Settings helps. */
export function useMusicAccess() {
  const [access, setAccess] = useState<Access>('checking');

  useEffect(() => {
    // The user can change this in Android's settings, so look again on each return.
    const check = async () => {
      const granted = await PermissionsAndroid.check(audio);
      setAccess((current) => (granted ? 'granted' : current === 'blocked' ? 'blocked' : 'needed'));
    };
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, []);

  const request = async () => {
    // Android 13 also asks before it shows the playback notification. Music plays without it.
    const result = await PermissionsAndroid.requestMultiple(hasAudioPermission ? [audio, POST_NOTIFICATIONS] : [audio]);
    if (result[audio] === 'granted') engine.rescan();
    setAccess(result[audio] === 'granted' ? 'granted' : result[audio] === 'never_ask_again' ? 'blocked' : 'needed');
  };

  return { access, request };
}
