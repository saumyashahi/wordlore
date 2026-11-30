import type { Index } from './dictionary';

export const TYPE = { size: 11.5, line: 13.5, head: 11.5 };
export const PAGE_PAD = { top: 14, bottom: 26, left: 20, right: 26, gap: 10, header: 26 };
const ENTRY_GAP = 0.3; // lines of space after each entry
const HEADING = 3.2; // lines taken by a letter heading

export type DictPage = { from: number; mid: number; to: number };

export const FRONT_PAGES = 2; // title, preface
/** `scale` is the size of type for this screen; colWidth and charWidth are at that scale. */
export type Layout = { pages: DictPage[]; columns: 1 | 2; colWidth: number; charWidth: number; scale: number };

const MIN_CHARS_PER_LINE = 24; // below this, two columns read badly: set one wide column instead

const REFERENCE_WIDTH = 393; // the iPhone 15 the type was set for

/**
 * One size for all dictionary type on this device: a little larger on wider screens, and
 * following the reader's iOS text size, both kept within limits so a page stays a page.
 */
export function typeScale(screenWidth: number, fontScale: number): number {
  const bySize = Math.min(1.3, Math.max(0.9, screenWidth / REFERENCE_WIDTH));
  const byReader = Math.min(1.6, Math.max(0.85, fontScale));
  return Math.round(Math.min(1.8, bySize * byReader) * 100) / 100;
}

/** True when entry i begins a new letter of the alphabet. */
export const startsLetter = (index: Index, i: number) => i === 0 || index.words[i][0] !== index.words[i - 1][0];

/**
 * Lays the whole dictionary out into two-column pages without rendering it,
 * using each entry's character count and the measured characters-per-line of a column.
 */
export const columnWidth = (pageWidth: number, scale: number) =>
  (pageWidth - (PAGE_PAD.left + PAGE_PAD.right + PAGE_PAD.gap) * scale) / 2;

export function paginate(index: Index, pageWidth: number, pageHeight: number, twoColumnChars: number, scale: number): Layout {
  // charsPerLine is measured for the two-column width; large type falls back to one column
  const columns: 1 | 2 = twoColumnChars < MIN_CHARS_PER_LINE ? 1 : 2;
  const colWidth = columns === 2 ? columnWidth(pageWidth, scale) : pageWidth - (PAGE_PAD.left + PAGE_PAD.right) * scale;
  const charsPerLine = twoColumnChars * (colWidth / columnWidth(pageWidth, scale));
  const capacity = (pageHeight - (PAGE_PAD.top + PAGE_PAD.header + PAGE_PAD.bottom) * scale) / (TYPE.line * scale) - 0.6;
  const cpl = charsPerLine * 0.94; // leave room for estimation error
  const pages: DictPage[] = [];
  const n = index.words.length;

  let i = 0;
  while (i < n) {
    const page: DictPage = { from: i, mid: i, to: i };
    for (let col = 0; col < columns; col++) {
      let used = 0;
      while (i < n) {
        const h = (startsLetter(index, i) ? HEADING : 0) + Math.ceil((index.lens[i] + 6) / cpl) + ENTRY_GAP;
        if (used + h > capacity && used > 0) break;
        used += h;
        i++;
      }
      if (col === 0) page.mid = i; // with one column, mid === to
    }
    page.to = i;
    pages.push(page);
  }
  return { pages, columns, colWidth, charWidth: colWidth / charsPerLine, scale };
}

/** Book page number (0-based, including front matter) holding entry `id`. */
export function pageOfEntry(layout: Layout, id: number): number {
  let lo = 0;
  let hi = layout.pages.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (layout.pages[mid].from <= id) lo = mid;
    else hi = mid - 1;
  }
  return lo + FRONT_PAGES;
}
