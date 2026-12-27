import { useRef, useState } from 'react';
import { Keyboard, Linking, ScrollView, TextInput, ToastAndroid, View, type ScrollViewInstance } from 'react-native';
import { spotifyRemote } from 'zmusic-engine';

import { Button } from '@/components/button';
import { useBottomSpace } from '@/components/docked';
import { Glass } from '@/components/glass';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { SpotifyLogo } from '@/components/spotify-parts';
import { Text } from '@/components/text';
import { redirectUri, signIn } from '@/spotify/account';
import { isClientId } from '@/spotify/parse';
import { fontFamily, radius, space, type, useTheme } from '@/theme';

const DASHBOARD = 'https://developer.spotify.com/dashboard';

/** How to connect Spotify. With a `savedId` the user did the steps before, and only has to sign in again. */
export function SpotifySetup({ savedId }: { savedId?: string }) {
  const { colors } = useTheme();
  const scroll = useRef<ScrollViewInstance>(null);
  const [clientId, setClientId] = useState(savedId ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const connect = async () => {
    setBusy(true);
    setProblem(null);
    const failure = await signIn(clientId);
    // Signed in, this screen is gone.
    setProblem(failure);
    setBusy(false);
  };

  return (
    <ScrollView
      ref={scroll}
      // The keyboard adds space at the end. The field and the button are the last things above it.
      onContentSizeChange={() => Keyboard.isVisible() && scroll.current?.scrollToEnd()}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: space.edge, paddingBottom: useBottomSpace(), gap: space.xl }}
    >
      <View style={{ gap: space.md }}>
        <SpotifyLogo width={148} />
        <Text variant="title" accessibilityRole="header">
          {savedId ? 'Sign in to Spotify again' : 'Play your Spotify songs here'}
        </Text>
        <Text color="secondary">
          {savedId
            ? 'Spotify ends a sign-in after six months, or when you remove Zmusic from your account.'
            : 'Zmusic plays them through the Spotify app on this phone. You need Spotify Premium and a Client ID, which you make once and for free.'}
        </Text>
      </View>
      {!savedId && (
        <>
          <Step number={1} text="Create an app on Spotify’s developer site. Tick Web API and Android.">
            <View style={{ padding: space.lg, paddingTop: 0, alignItems: 'flex-start' }}>
              <Button title="Open the site" icon="open" onPress={() => Linking.openURL(DASHBOARD)} />
            </View>
          </Step>
          <Step number={2} text="Copy these into the app’s settings.">
            <Copy name="Redirect URI" value={redirectUri} />
            <Copy name="Android package name" value={spotifyRemote.packageName} />
            <Copy name="Android SHA-1 fingerprint" value={spotifyRemote.fingerprint} />
          </Step>
        </>
      )}
      <Step number={savedId ? null : 3} text={savedId ? 'Your Client ID' : 'Paste the app’s Client ID here and sign in.'}>
        <View style={{ padding: space.lg, paddingTop: 0, gap: space.md }}>
          <TextInput
            value={clientId}
            onChangeText={(text) => {
              setClientId(text.trim());
              setProblem(null);
            }}
            editable={!busy}
            placeholder="Client ID"
            placeholderTextColor={colors.secondary}
            accessibilityLabel="Client ID"
            autoCorrect={false}
            autoCapitalize="none"
            cursorColor={colors.accent}
            selectionColor={colors.accent}
            style={{
              ...type.body,
              lineHeight: undefined,
              fontFamily,
              color: colors.text,
              minHeight: 56,
              paddingHorizontal: space.lg,
              borderRadius: radius.md,
              backgroundColor: colors.pressed,
            }}
          />
          {clientId !== '' && !isClientId(clientId) && (
            <Text color="danger">A Client ID has 32 letters and digits.</Text>
          )}
          {problem && (
            <Text color="danger" accessibilityLiveRegion="polite">
              {problem}
            </Text>
          )}
          <Button title="Sign in to Spotify" disabled={!isClientId(clientId)} loading={busy} onPress={connect} />
        </View>
      </Step>
    </ScrollView>
  );
}

function Step({ number, text, children }: { number: number | null; text: string; children: React.ReactNode }) {
  return (
    <Glass cornerRadius={radius.key}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md, padding: space.lg, paddingBottom: space.md }}>
        {number && <Text variant="key">{number}</Text>}
        <Text variant="label" style={{ flex: 1 }}>
          {text}
        </Text>
      </View>
      {children}
    </Glass>
  );
}

function Copy({ name, value }: { name: string; value: string }) {
  return (
    <ListRow
      title={name}
      detail={value}
      accessibilityLabel={`Copy ${name}`}
      trailing={<Icon name="copy" color="secondary" />}
      onPress={() => {
        spotifyRemote.copy(value);
        ToastAndroid.show('Copied', ToastAndroid.SHORT);
      }}
    />
  );
}
