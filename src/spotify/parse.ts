/** The parts of Spotify's answers that Zmusic shows. Spotify may leave out or null any of them. */
type Json = any;

export type SpotifyTrack = {
  uri: string;
  title: string;
  artist: string;
  image: string | null;
  /** Its place in the list on Spotify, which counts the entries Zmusic leaves out. */
  index: number;
};

export type SpotifyPlaylist = { id: string; uri: string; name: string; image: string | null; count: number | null };

/** `next` is the offset of the page after this one. */
export type Page<T> = { items: T[]; next: number | null };

function parsePage<T>(json: Json, parse: (row: Json, index: number) => T | null): Page<T> {
  const offset = json.offset ?? 0;
  const items = (json.items ?? []).map((row: Json, i: number) => parse(row, offset + i));
  return { items: items.filter((item: T | null) => item !== null), next: json.next ? offset + json.limit : null };
}

/** Large enough for a list row on a sharp screen. Playlist covers come without a size. */
function cover(images: Json): string | null {
  return images?.findLast((image: Json) => image.width >= 128)?.url ?? images?.[0]?.url ?? null;
}

/** Leaves out podcasts, files from someone's computer and songs that Spotify removed. */
function parseTrack(track: Json, index: number): SpotifyTrack | null {
  if (track?.type !== 'track' || track.is_local || !track.uri) return null;
  return {
    uri: track.uri,
    title: track.name,
    artist: (track.artists ?? []).map((artist: Json) => artist.name).join(', '),
    image: cover(track.album?.images),
    index,
  };
}

/** Liked songs keep the song in `track`, playlists in `item`. */
export const parseSaved = (json: Json) => parsePage(json, (row, i) => parseTrack(row?.item ?? row?.track, i));

export const parseSearch = (json: Json) => parsePage(json.tracks ?? {}, parseTrack);

export const parsePlaylists = (json: Json) =>
  parsePage<SpotifyPlaylist>(json, (row) =>
    row?.uri
      ? { id: row.id, uri: row.uri, name: row.name, image: cover(row.images), count: row.items?.total ?? null }
      : null,
  );

/** What to tell the user when Spotify turns a request down. */
export function refusal(status: number, retryAfter: string | null): string {
  if (status === 429) {
    const minutes = Math.ceil(Number(retryAfter) / 60);
    const wait = !minutes ? 'later' : minutes > 90 ? `in ${Math.round(minutes / 60)} hours` : `in ${minutes} min`;
    return `Your Client ID reached Spotify’s limit. Try again ${wait}.`;
  }
  if (status === 401) return 'Spotify didn’t accept your sign-in. Disconnect, then sign in again.';
  if (status === 403) return 'Spotify said no. The owner of this Client ID has to add your account on Spotify’s developer site.';
  return `Spotify had a problem (${status}). Try again in a moment.`;
}

/** "spotify:image:ab67" -> the address of the picture. */
export function imageUrl(uri: string | null): string | null {
  const id = uri?.match(/^spotify:image:(\w+)$/)?.[1];
  return id ? `https://i.scdn.co/image/${id}` : null;
}

/** "spotify:track:4uLU" -> a link that opens the Spotify app, or its site without the app. */
export function webLink(uri: string): string {
  return `https://open.spotify.com/${uri.split(':').slice(1).join('/')}`;
}

export function isClientId(text: string): boolean {
  return /^[0-9a-f]{32}$/i.test(text);
}
