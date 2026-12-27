import { useEffect, useState } from 'react';

import { accessToken } from '@/spotify/account';
import { parsePlaylists, parseSaved, parseSearch, refusal, type Page } from '@/spotify/parse';

/** Spotify answered, but with a no. */
export class Refused extends Error {
  readonly status: number;
  constructor(status: number, retryAfter: string | null) {
    super(refusal(status, retryAfter));
    this.status = status;
  }
}

async function get(path: string, refused?: string): Promise<unknown> {
  const token = await accessToken(refused);
  const response = await fetch(`https://api.spotify.com/v1/${path}`, { headers: { Authorization: `Bearer ${token}` } }).catch(
    () => {
      throw new Error('No connection to Spotify. Check your internet and try again.');
    },
  );
  if (response.status === 401 && !refused) return get(path, token);
  if (!response.ok) throw new Refused(response.status, response.headers.get('Retry-After'));
  return response.json();
}

export const getPlaylists = async (offset: number) => parsePlaylists(await get(`me/playlists?limit=50&offset=${offset}`));

export const getLikedSongs = async (offset: number) => parseSaved(await get(`me/tracks?limit=50&offset=${offset}`));

export const getPlaylistSongs = async (id: string, offset: number) =>
  parseSaved(await get(`playlists/${encodeURIComponent(id)}/items?limit=50&offset=${offset}`));

/** Spotify gives 10 results at a time and no more. */
export const search = async (query: string, offset: number) =>
  parseSearch(await get(`search?type=track&limit=10&offset=${offset}&q=${encodeURIComponent(query)}`));

type Pages<T> = { key: string; items: T[]; next: number | null; loading: boolean; error: Error | null };

const start = <T>(key: string): Pages<T> => ({ key, items: [], next: 0, loading: false, error: null });

/** A long list, loaded a page at a time. A new `key` starts a new list. */
export function usePages<T>(key: string, load: (offset: number) => Promise<Page<T>>) {
  const [pages, setPages] = useState<Pages<T>>(() => start(key));
  if (pages.key !== key) setPages(start(key));
  const { items, next, loading, error } = pages;

  const more = () => {
    if (loading || next === null) return;
    // An answer counts only if the list still waits for that page.
    const answer = (change: (now: Pages<T>) => Partial<Pages<T>>) =>
      setPages((now) => (now.key === key && now.next === next ? { ...now, loading: false, ...change(now) } : now));
    setPages((now) => ({ ...now, loading: true, error: null }));
    load(next).then(
      (page) => answer((now) => ({ items: [...now.items, ...page.items], next: page.next })),
      (e) => answer(() => ({ error: e })),
    );
  };

  // The first page, and the one after it if Zmusic left out all of the first.
  const empty = items.length === 0 && next !== null && !loading && !error;
  useEffect(() => {
    if (empty) more();
    // `more` is left out on purpose: another render must not ask for the same page twice.
  }, [empty, key]);

  return { items, loading: loading || empty, error, more };
}
