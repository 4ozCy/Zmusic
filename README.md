# Zmusic

A music player for the files on your Android phone. You see Expo (React Native) screens; a Kotlin engine underneath plays the music.

**Download:** get the latest `.apk` from [Releases](../../releases).

**Updates:** Zmusic checks Releases when you open it and offers new builds. While it is closed, it looks every few hours and sends you one notification for each new version. Tap Update, then Update again on Android's screen. The first time, Android asks you to let Zmusic install apps.

## Features

- **Loading screen:** the logo's bars dance to a steady beat and wavy rings pour out from behind it. Drag to bend the tunnel, tap to speed it up. Once your songs are ready, you fly through it into the app. On the first launch, Android asks for your music here.
- **Home:** a 25-song mix that changes each day, in a crate of sleeves you flip through. Below it, shuffle for the whole library, your artists and the 15 newest songs.
- **Library:** songs, albums and artists, from A to Z. The songs hang on a wall in one of ten grids, with a letter rail on the right edge. Hold a song and drag it to put it where you want. The others make room, and the library plays in your order. Hold it and let go for its options.
- **Artist and album pages:** each wears the colors of its artist. Open one from Home, Library, Search, the player or a song's options. Albums play in the order of the track numbers in your files.
- **Search:** titles, artists and albums. "beyonce" finds "Beyoncé".
- **Player:** a record that turns while the music plays, with the song's cover as its label, the songs that play next, seek, shuffle, repeat, sleep timer and equalizer. It also runs from the notification, the lock screen and your headset.
- **Song options:** tap the three dots or hold a song to play it next, queue it, share it, rename the file or delete the file. Zmusic uses the file name as the song title.
- **Equalizer:** ten faders from 31 Hz to 16 kHz. Draw across them with one finger to shape the sound, or pick one of eleven presets by its picture. There's a bass boost and a preamp too. The engine filters the audio itself, so the bands are the same on each phone.
- **Audio extraction:** paste a YouTube or SoundCloud link in Settings and Zmusic saves the audio in `Music/Zmusic`, with a square cover if you want one. A small server (zpull) fetches the song, so it sees the link. Only extract what you have the right to copy.
- **Look:** pick one of ten styles in Settings, one of twelve sets of colors, and light or dark. The styles are Liquid, Block, Pixel, Neon, Paper, Christmas, Halloween, Summer, Anime and Scrapbook. The last five bring their own colors, and you can swap those too. Ten grids change how the library shows your songs: Mosaic, Spotlight, Polaroids, Records, Shelf, Cassettes, Bubbles, Skyline, Tickets and Covers. The new look spreads over the screen from your tap.
- **Laufey badge:** songs by Laufey wear a bunny on a red seal. A song you extract gets Laufey as its artist, whichever channel it came from. Zmusic knows her songs by title and length from MusicBrainz. Run `node scripts/laufey.mjs` after a new album. If it gets one wrong, hold the song and switch "Laufey song".
- **Bluetooth volume shortcuts:** press volume up twice for the next song, down twice for the previous one, or up three times to play or pause. The phone's own volume buttons count too. You can turn this off in Settings.
- **Bug log:** crashes, playback errors and scan failures, stored on your phone. Open it from Settings.

Zmusic has no playlists, favorites or lyrics. With shuffle on, "Play next" adds the song to the shuffle, so it can play later than the next one.

## Design

- A style changes the letters, the corners, the panes, the background and the edge of the dock. `src/utils/look.ts` lists the ten, and `glass.tsx`, `edge.tsx`, `backdrop.tsx` and `ShoreView.kt` draw them. The points below describe Liquid, the first one.
- The controls are panes of glass over your music. On Android 13 and newer they blur what's behind them and bend it at the edge. Android 12 blurs it. Older versions get panes that are close to solid.
- The song and the tabs sit on a block of solid ink with waves along its top edge. The waves swell over the tab you're in and move to the music. `ShoreView.kt` draws them.
- Two large discs sit behind each screen, in the colors of the artist who is playing. "Colors of the song" has eight palettes, and a hash of the name picks one. The other sets of colors work the same way, with palettes that belong together. Each palette has a light and a dark version.
- `src/utils/grids.ts` lists the grids and places their tiles. `song-faces.tsx` draws them.
- Snow, bats, gulls and petals drift behind the holiday styles. `SceneryView.kt` draws them, and all other silhouettes, from the outlines in `src/utils/shapes.ts`.
- Scrapbook cuts each title into letters from six fonts, each on its own scrap of paper. TalkBack still reads the whole title.
- Covers come from your files. A song without one gets the app's logo in the colors of its artist.
- The record is a native view, so it turns without work for JavaScript. The arm comes down to play, moves in with the song and lifts for a pause.
- The halo, sparks and music notes around the record follow the music. `SoundLevels.kt` measures the audio on its way to the speaker, so the app needs no microphone permission.
- Turn the record with a finger to move through the song, 15 seconds per turn.
- Tap the now playing bar and its small record grows into the player's. An artist's record and an album's sleeve fly to their pages the same way.
- Drag the player or the now playing bar to the side for the next song or the one before: the record rolls with your finger. Drag the bar up to open the player, and the player down to send the record back. Each of these has a button too.
- Tilt the phone while the music plays and the record leans, with the light moving over the vinyl.
- The song that plays has a turning record on its tile in the library, and bars that move to the music in each list. The other records stand still. A turning one makes each pane of glass over it blur again in each frame.
- Skip a song and the next record rolls in, from the left when you go back. The discs behind the screen move to a new place with each song, and a wave of color runs over them. If your phone asks for less motion, songs change in place and the record stands still.
- Titles use Fira Sans Extra Condensed, the rest Schibsted Grotesk. Icons are Material Symbols.
- The equalizer's board is a native view too. The music moves inside each fader, up to the knob you set.
- Switches are native Jetpack Compose controls from `@expo/ui`.
- Type sizes and spacing live in `src/theme.ts`, colors in `src/utils/palette.ts`. A test checks each palette for readable text on the glass and on the background.

## Code

```
src/
  app/          routes, one file per screen
  screens/      what each route shows
  components/   shared pieces: rows, buttons, keys, glass
  hooks/        permission, sleep countdown, error badge
  utils/        formatting, daily mix, search, styles, colors, with tests
  theme.ts      type, spacing, the theme hook
  motion.ts     timing for the animations
modules/zmusic-engine/
  index.ts      typed functions and the useEngine() hook
  android/      Kotlin: player, equalizer, library, updater, audio extraction, bug log, glass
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
