# Zmusic

A music player for the files on your Android phone. With Spotify Premium, it plays your Spotify songs too. You see Expo (React Native) screens; a Kotlin engine underneath plays the music.

**Download:** get the latest `.apk` from [Releases](../../releases).

**Updates:** Zmusic checks Releases when you open it and offers new builds. Tap Update, then Update again on Android's screen. The first time, Android asks you to let Zmusic install apps.

## Features

- **Home:** a 25-song mix that changes each day, shuffle for the whole library, and the 15 newest songs.
- **Library:** your songs from A to Z, with a letter rail on the right edge.
- **Search:** titles, artists and albums. "beyonce" finds "Beyoncé".
- **Player:** the songs that play next, seek, shuffle, repeat, sleep timer and equalizer. It also runs from the notification, the lock screen and your headset.
- **Song options:** tap the three dots or hold a song to play it next, queue it, share it, rename the file or delete the file. Zmusic uses the file name as the song title.
- **Equalizer:** ten bands from 31 Hz to 16 kHz, eleven presets, bass boost and preamp. The engine filters the audio itself, so the bands are the same on each phone.
- **Bluetooth volume shortcuts:** press volume up twice for the next song, down twice for the previous one, or up three times to play or pause. The phone's own volume buttons count too. You can turn this off in Settings.
- **Spotify:** sign in to see your playlists and liked songs, search Spotify, and play what you find. See [Spotify](#spotify).
- **Bug log:** crashes, playback errors and scan failures, stored on your phone. Open it from Settings.

For your own files, Zmusic has no playlists, favorites, album art or lyrics. With shuffle on, "Play next" adds the song to the shuffle, so it can play later than the next one.

## Spotify

Zmusic asks the Spotify app on your phone to play. You need that app and Spotify Premium.

Spotify lets a hobby app sign in five people, so Zmusic can't share one sign-in with everyone. You make your own, once, for free:

1. Open the Spotify tab in Zmusic, tap "Open the site" and create an app there. Tick Web API and Android.
2. Copy the redirect address, package name and fingerprint from Zmusic into your Spotify app.
3. Copy the Client ID from Spotify into Zmusic and sign in.

A few limits come from Spotify:

- You sign in again after six months.
- Zmusic lists the songs of playlists you made. It can play other playlists, but can't show their songs.
- After a song from Liked Songs or search, Spotify picks what plays next.
- The equalizer, sleep timer and volume shortcuts work on your own files only.

Zmusic keeps the sign-in encrypted on your phone. Disconnect in the Spotify tab to delete it.

## Design

- The controls are panes of glass over your music. On Android 13 and newer they blur what's behind them and bend it at the edge. Android 12 blurs it. Older versions get panes that are close to solid.
- Two large discs sit behind each screen, in the colors of the artist who is playing. Zmusic has eight sets of colors, picks one by a hash of the name, and makes a light and a dark version of each.
- The app draws type instead of artwork for your files. The player sets the song title as large as it fits.
- Skip a song and the next title rises out of the list below it. If your phone asks for less motion, titles change in place.
- Titles use Fira Sans Extra Condensed, the rest Schibsted Grotesk. Icons are Material Symbols.
- Switches and the equalizer's sliders are native Jetpack Compose controls from `@expo/ui`.
- Type sizes and spacing live in `src/theme.ts`, colors in `src/utils/palette.ts`. A test checks that text stays readable on the glass.

## Code

```
src/
  app/          routes, one file per screen
  screens/      what each route shows
  components/   shared pieces: rows, buttons, sliders, glass
  hooks/        permission, sleep countdown, error badge
  spotify/      sign-in, Web API and the Spotify player's state
  utils/        formatting, daily mix, search, with tests
  theme.ts      type, spacing, the theme hook
  motion.ts     timing for the animations
modules/zmusic-engine/
  index.ts      typed functions and the useEngine() hook
  android/      Kotlin: player, equalizer, library, updater, bug log, glass, Spotify remote
```

The engine sends its state to JavaScript as events. `useEngine('player')` gives a screen the latest value and re-renders it on each change. The music lives in an Android media service, so it keeps playing after you leave the app.

## Build it

You need Node 22.18 or newer, JDK 17 and the Android SDK. Expo Go can't run Zmusic because of the Kotlin module.

```
npm install
npm run android     # build, install and start on a phone or emulator
npm run typecheck
npm test
cd android && ./gradlew :zmusic-engine:testDebugUnitTest
```

Expo generates `android/` from `app.config.ts`. Change the config, not the folder.

## Releases and signing

A push to `main` builds a signed APK and publishes it as a GitHub Release. The signing key sits in `ci/` so each build installs over the last one. Anyone can read that key, so don't use it for the Play Store.
