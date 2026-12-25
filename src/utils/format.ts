/** 205000 -> "3:25", 3725000 -> "1:02:05" */
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}

/** 6120000 -> "1 hr 42 min" */
export function duration(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}

/** 1 -> "1 song", 1248 -> "1,248 songs" */
export function songs(count: number): string {
  return `${count.toLocaleString('en')} ${count === 1 ? 'song' : 'songs'}`;
}

/** 0 -> "0 dB", 2.5 -> "+2.5 dB", -3 -> "−3 dB" */
export function decibels(db: number): string {
  return `${signed(db)} dB`;
}

/** How wide the longest word of a title is in the poster typeface, as a multiple of the font size. */
export function widestWord(title: string): number {
  const width = (char: string) =>
    /[mw]/i.test(char) ? 0.7 : /[iljtfrI1.,:'’!()-]/.test(char) ? 0.28 : char > '\u052f' ? 1 : 0.48;
  return Math.max(...title.split(/\s+/).map((word) => [...word].reduce((sum, char) => sum + width(char), 0)));
}

export function signed(db: number): string {
  if (db === 0) return '0';
  return `${db > 0 ? '+' : '−'}${Math.abs(db)}`;
}
