import type { ExpoConfig } from 'expo/config';

// CI passes the workflow run number. The in-app updater compares it with the number at the end of
// each release tag, so it has to keep going up.
const versionCode = Number(process.env.ZMUSIC_VERSION_CODE ?? 1);

const config: ExpoConfig = {
  name: 'Zmusic',
  slug: 'zmusic',
  version: `0.3.${versionCode}`,
  scheme: 'zmusic',
  platforms: ['android'],
  orientation: 'default',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  android: {
    // Same id and signing key as the Kotlin releases, so updates install over them.
    package: 'com.zmusic.app',
    versionCode,
    allowBackup: false,
    adaptiveIcon: {
      backgroundColor: '#070709',
      foregroundImage: './assets/icon-foreground.png',
      monochromeImage: './assets/icon-monochrome.png',
    },
    softwareKeyboardLayoutMode: 'resize',
    blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-light.png',
        imageWidth: 200,
        backgroundColor: '#F7F7F8',
        dark: { image: './assets/splash-dark.png', backgroundColor: '#101113' },
      },
    ],
    [
      'expo-font',
      {
        android: {
          fonts: [
            './node_modules/@expo-google-fonts/material-symbols/500Medium_Filled/MaterialSymbols_500Medium_Filled.ttf',
            {
              fontFamily: 'Schibsted Grotesk',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/schibsted-grotesk/400Regular/SchibstedGrotesk_400Regular.ttf', weight: 400 },
                { path: './node_modules/@expo-google-fonts/schibsted-grotesk/600SemiBold/SchibstedGrotesk_600SemiBold.ttf', weight: 600 },
                { path: './node_modules/@expo-google-fonts/schibsted-grotesk/800ExtraBold/SchibstedGrotesk_800ExtraBold.ttf', weight: 800 },
              ],
            },
            {
              fontFamily: 'Fira Sans Extra Condensed',
              fontDefinitions: [
                {
                  path: './node_modules/@expo-google-fonts/fira-sans-extra-condensed/800ExtraBold/FiraSansExtraCondensed_800ExtraBold.ttf',
                  weight: 800,
                },
              ],
            },
            // One for each style in `src/utils/look.ts`. Titles ask for 800, and Android would smear a lighter one to get it.
            {
              fontFamily: 'Archivo Black',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/archivo-black/400Regular/ArchivoBlack_400Regular.ttf', weight: 800 },
              ],
            },
            {
              fontFamily: 'Jersey 10',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/jersey-10/400Regular/Jersey10_400Regular.ttf', weight: 400 },
                { path: './node_modules/@expo-google-fonts/jersey-10/400Regular/Jersey10_400Regular.ttf', weight: 600 },
                { path: './node_modules/@expo-google-fonts/jersey-10/400Regular/Jersey10_400Regular.ttf', weight: 800 },
              ],
            },
            {
              fontFamily: 'Chakra Petch',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/chakra-petch/400Regular/ChakraPetch_400Regular.ttf', weight: 400 },
                { path: './node_modules/@expo-google-fonts/chakra-petch/600SemiBold/ChakraPetch_600SemiBold.ttf', weight: 600 },
                { path: './node_modules/@expo-google-fonts/chakra-petch/700Bold/ChakraPetch_700Bold.ttf', weight: 800 },
              ],
            },
            {
              fontFamily: 'DM Serif Display',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/dm-serif-display/400Regular/DMSerifDisplay_400Regular.ttf', weight: 800 },
              ],
            },
            {
              fontFamily: 'Mountains of Christmas',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/mountains-of-christmas/700Bold/MountainsofChristmas_700Bold.ttf', weight: 800 },
              ],
            },
            {
              fontFamily: 'Creepster',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/creepster/400Regular/Creepster_400Regular.ttf', weight: 800 },
              ],
            },
            {
              fontFamily: 'Shrikhand',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/shrikhand/400Regular/Shrikhand_400Regular.ttf', weight: 800 },
              ],
            },
            {
              fontFamily: 'Dela Gothic One',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/dela-gothic-one/400Regular/DelaGothicOne_400Regular.ttf', weight: 800 },
              ],
            },
            {
              fontFamily: 'Special Elite',
              fontDefinitions: [
                { path: './node_modules/@expo-google-fonts/special-elite/400Regular/SpecialElite_400Regular.ttf', weight: 400 },
                { path: './node_modules/@expo-google-fonts/special-elite/400Regular/SpecialElite_400Regular.ttf', weight: 600 },
                { path: './node_modules/@expo-google-fonts/special-elite/400Regular/SpecialElite_400Regular.ttf', weight: 800 },
              ],
            },
          ],
        },
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          minSdkVersion: 26,
          buildArchs: ['arm64-v8a', 'armeabi-v7a'],
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
        },
      },
    ],
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
};

export default config;
