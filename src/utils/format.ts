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

/** 1 -> "1 album", 12 -> "12 albums" */
export function albums(count: number): string {
  return `${count.toLocaleString('en')} ${count === 1 ? 'album' : 'albums'}`;
}

/** 0 -> "0 dB", 2.5 -> "+2.5 dB", -3 -> "−3 dB" */
export function decibels(db: number): string {
  return `${signed(db)} dB`;
}

/** How wide a word is in the poster typeface, as a multiple of the font size. */
function wordWidth(word: string): number {
  let width = 0;
  for (const char of word) {
    width += /[mwжмфшщыю]/i.test(char) ? 0.7 : /[iljtfrI1.,:'’!()-]/.test(char) ? 0.28 : char > '\u052f' ? 1 : 0.48;
  }
  return width;
}

/** The largest font size, from `least` up, at which a title fits a box without breaking a word. Short titles may grow larger. */
export function posterSize(title: string, width: number, height: number, least = 28): number {
  const words = title.split(/\s+/).map(wordWidth);
  for (let size = title.length <= 12 ? 168 : 112; size > least; size -= 2) {
    // 1.06: the widths are estimates, and a word that runs over would break in two.
    const line = width / (size * 1.06);
    let lines = 1;
    let used = 0;
    for (const word of words) {
      if (used > 0 && used + 0.2 + word > line) {
        lines++;
        used = word;
      } else {
        used += (used > 0 ? 0.2 : 0) + word;
      }
    }
    if (Math.max(...words) <= line && lines * size <= height) return size;
  }
  return least;
}

/** The width a title needs for two lines at this font size. */
export function posterWidth(title: string, size: number): number {
  const words = title.trim().split(/\s+/).map(wordWidth);
  const line = (part: number[]) => part.reduce((sum, word) => sum + word, 0) + 0.2 * Math.max(0, part.length - 1);
  // 1.08: a little more than `posterSize` counts with, so it fits there too.
  return Math.min(...words.map((_, i) => Math.max(line(words.slice(0, i)), line(words.slice(i))))) * size * 1.08;
}

function signed(db: number): string {
  if (db === 0) return '0';
  return `${db > 0 ? '+' : '−'}${Math.abs(db)}`;
}
