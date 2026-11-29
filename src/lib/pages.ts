import type { Entry } from '../data/words';

export type PageModel =
  | { kind: 'title' }
  | { kind: 'preface' }
  | { kind: 'entries'; letter: string; letterStart: boolean; entries: Entry[]; addenda: boolean };

const PER_PAGE = 2;

export const TAB_GROUPS = ['AB', 'CD', 'EF', 'GH', 'IJ', 'KL', 'MN', 'OP', 'QR', 'ST', 'UV', 'WX', 'YZ'];

function chunk(entries: Entry[], addenda: boolean, letterOf: (e: Entry) => string): PageModel[] {
  const pages: PageModel[] = [];
  let i = 0;
  while (i < entries.length) {
    const letter = letterOf(entries[i]);
    const group: Entry[] = [];
    while (i < entries.length && group.length < PER_PAGE && letterOf(entries[i]) === letter) {
      group.push(entries[i++]);
    }
    const prev = pages[pages.length - 1];
    const letterStart = !addenda && !(prev?.kind === 'entries' && prev.letter === letter);
    pages.push({ kind: 'entries', letter, letterStart, entries: group, addenda });
  }
  return pages;
}

export function buildPages(words: Entry[], addenda: Entry[]): PageModel[] {
  const first = (e: Entry) => e.word[0].toUpperCase();
  return [
    { kind: 'title' },
    { kind: 'preface' },
    ...chunk(words, false, first),
    ...chunk(addenda, true, () => 'Addenda'),
  ];
}

export function findWord(pages: PageModel[], word: string): number {
  const w = word.toLowerCase();
  return pages.findIndex((p) => p.kind === 'entries' && p.entries.some((e) => e.word.toLowerCase() === w));
}

/** First page whose letter falls in the tab group, or the nearest following page. */
export function pageForTab(pages: PageModel[], group: string): number {
  const idx = pages.findIndex((p) => p.kind === 'entries' && !p.addenda && p.letter >= group[0]);
  return idx < 0 ? pages.length - 1 : idx;
}
