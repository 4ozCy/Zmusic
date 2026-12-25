# Zmusic

An offline music player for Android. You see Expo (React Native) screens; a Kotlin engine underneath plays the music.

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
- **Bug log:** crashes, playback errors and scan failures, stored on your phone. Open it from Settings.

Zmusic has no playlists, favorites, album art or lyrics. With shuffle on, "Play next" adds the song to the shuffle, so it can play later than the next one.

## Design

- The app draws type instead of artwork. The player sets the song title as large as it fits.
- Each artist gets one of eight two-color posters, picked by a hash of the name. The player, the mini player, the song rows and Search use it. In the dark theme the two colors trade places.
- The rest of the app is black and white. Switches, sliders and buttons take the color of the artist who is playing.
- The player's controls are one deck of keys. The top key fills as the song plays, and you drag it to seek.
- Skip a song and the next title rises out of the list below it. If your phone asks for less motion, titles change in place.
- Titles use Fira Sans Extra Condensed, the rest Schibsted Grotesk. Icons are Material Symbols.
- Switches and the equalizer's sliders are native Jetpack Compose controls from `@expo/ui`.
- Colors, type sizes and spacing live in `src/theme.ts`.

## Code

```
src/
  app/          routes, one file per screen
  screens/      what each route shows
  components/   shared pieces: rows, buttons, sliders, mini player
  hooks/        permission, sleep countdown, error badge
  utils/        formatting, daily mix, search, with tests
  theme.ts      colors, type, spacing
  motion.ts     timing for the animations
modules/zmusic-engine/
  index.ts      typed functions and the useEngine() hook
  android/      Kotlin: player, equalizer, library, updater, bug log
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
