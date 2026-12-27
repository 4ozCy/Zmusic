import { Image, View } from 'react-native';

import { Icon } from '@/components/icon';
import { useTheme } from '@/theme';

const LOGO = 480 / 131;

/** Spotify asks for its logo beside its content, at least 70 wide, in black or white on a color. */
export function SpotifyLogo({ width }: { width: number }) {
  const { isDark } = useTheme();
  return (
    <Image
      accessibilityLabel="Spotify"
      source={isDark ? require('../../assets/spotify-white.png') : require('../../assets/spotify-black.png')}
      style={{ width, height: width / LOGO }}
    />
  );
}

/** For places too small for the logo. Spotify wants it at least 21 wide. */
export function SpotifyIcon() {
  const { isDark } = useTheme();
  return (
    <Image
      accessibilityLabel="Spotify"
      source={isDark ? require('../../assets/spotify-icon-white.png') : require('../../assets/spotify-icon-black.png')}
      style={{ width: 24, height: 24 }}
    />
  );
}

/** A cover from Spotify, whole and with the small corners they ask for. */
export function Cover({ url, size, icon = 'spotify' }: { url: string | null; size: number; icon?: 'spotify' | 'heart' }) {
  const { colors } = useTheme();
  return (
    <View
      aria-hidden
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: size > 200 ? 8 : 4,
        overflow: 'hidden',
        backgroundColor: colors.pressed,
      }}
    >
      {url ? <Image source={{ uri: url }} style={{ width: size, height: size }} /> : <Icon name={icon} size={size / 2} />}
    </View>
  );
}
