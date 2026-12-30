import { hash } from './library.ts';

/** Paper and ink. */
export const papers = [
  ['#FFFDF6', '#191613'],
  ['#191613', '#FFFDF6'],
  ['#C81E3A', '#FFFFFF'],
  ['#FFD23F', '#191613'],
  ['#1A716B', '#FFFFFF'],
  ['#F7A6C4', '#191613'],
  ['#2D4FD1', '#FFFFFF'],
] as const;

/** The fonts the app already has. `scale` makes each as wide as Fira Sans, as in `styles`. */
export const cuts = [
  { family: 'Archivo Black', scale: 0.68 },
  { family: 'DM Serif Display', scale: 0.84 },
  { family: 'Special Elite', scale: 0.76 },
  { family: 'Fira Sans Extra Condensed', scale: 1 },
  { family: 'Shrikhand', scale: 0.74 },
  { family: 'Creepster', scale: 0.96 },
] as const;

export type Scrap = { text: string; paper: (typeof papers)[number]; cut: (typeof cuts)[number]; tilt: number };

// In these scripts a letter on its own keeps its shape. Arabic or Hindi would fall apart, so there a word is one scrap.
const APART = /^[!-\u02ff\u0370-\u0482\u048a-\u052f\u1e00-\u1fff\u2010-\u2030]+$/;
/** Chinese, Japanese and Korean have no spaces to break a line at. */
const WORDS = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]|[^\s\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]+/g;

/** A title as words of cut-out letters. The same title gets the same scraps each time. */
export function ransom(title: string): Scrap[][] {
  let last = 0;
  let i = 0;
  return (title.normalize('NFC').match(WORDS) ?? []).map((word) =>
    (APART.test(word) ? [...word] : [word]).map((text) => {
      const luck = hash(`${title}${i++}`);
      // Never the same paper twice in a row.
      last = (last + 1 + (luck % (papers.length - 1))) % papers.length;
      return {
        text: (luck >>> 9) % 3 === 0 ? text.toUpperCase() : text,
        paper: papers[last],
        cut: cuts[(luck >>> 4) % cuts.length],
        tilt: ((luck >>> 13) % 13) - 6,
      };
    }),
  );
}
