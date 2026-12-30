// Reads Laufey's recordings from MusicBrainz and writes LaufeySongs.kt. Run it after a new album: node scripts/laufey.mjs
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const ARTIST = '21a89505-10a9-4ac0-8388-833bc07b9f86';
const PAGE = 100;

async function page(offset) {
  // The server is often busy, and allows one request a second.
  for (let tries = 0; tries < 15; tries++) {
    await sleep(1500);
    const url = `https://musicbrainz.org/ws/2/recording?artist=${ARTIST}&fmt=json&limit=${PAGE}&offset=${offset}`;
    const response = await fetch(url, { headers: { 'User-Agent': 'tag-list-script/1.0' } }).catch(() => null);
    if (response?.ok) return response.json();
  }
  throw new Error('MusicBrainz is busy. Try again later.');
}

const songs = new Map();
for (let offset = 0, count = 1; offset < count; offset += PAGE) {
  const { recordings, ...rest } = await page(offset);
  count = rest['recording-count'];
  for (const { title, length } of recordings) {
    // Without "(instrumental)", "- Live at ..." and the names of concerts.
    const name = title.replace(/\s*[([].*| - .*/, '').replaceAll('’', "'").toLowerCase().trim();
    if (!name || /[|:"$]/.test(name)) continue;
    const lengths = songs.get(name) ?? new Set();
    if (length) lengths.add(Math.round(length / 1000));
    songs.set(name, lengths);
  }
}

const lines = [...songs]
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .map(([name, lengths]) => `    "${name}" to listOf(${[...lengths].sort((a, b) => a - b).join(', ')}),`);
writeFileSync(
  new URL('../modules/zmusic-engine/android/src/main/java/com/zmusic/app/data/LaufeySongs.kt', import.meta.url),
  `package com.zmusic.app.data

// Written by scripts/laufey.mjs from MusicBrainz (CC0).

/** Laufey's songs, and how many seconds their studio, live and video versions last. */
internal val LAUFEY_SONGS: Map<String, List<Int>> = mapOf(
${lines.join('\n')}
)
`,
);
console.log(`${songs.size} songs`);
