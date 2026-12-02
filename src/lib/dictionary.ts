import type { SQLiteDatabase } from 'expo-sqlite';

export type Entry = {
  id: number;
  word: string;
  ipa: string | null;
  body: [pos: string, senses: string[]][];
  ety: string | null;
  example: string | null;
  featured: boolean; // a word with a story (❦)
  modern: boolean; // a word of our own times (✧): AI terms, current slang
  display: string | null; // headword as printed, when it isn't just the lowercase key ("LLM")
};

type Row = Omit<Entry, 'body' | 'featured' | 'modern'> & { body: string; featured: number };

/** The headword list lives in memory (small); full entries are read from SQLite a page at a time. */
export type Index = { words: string[]; lens: Int32Array; ranks: Int32Array };

export async function loadIndex(db: SQLiteDatabase): Promise<Index> {
  // packed into one row at build time: one read and three splits beat fetching 100k rows
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM meta');
  const meta = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const numbers = (csv: string) => Int32Array.from(csv.split(','), Number);
  return { words: meta.words.split('\n'), lens: numbers(meta.lens), ranks: numbers(meta.ranks) };
}

const cache = new Map<number, Entry[]>();
const CACHE_PAGES = 48;

/** Entries already in memory, so a page can render complete on its first frame. */
export function cachedEntries(from: number, to: number): Entry[] | null {
  const hit = cache.get(from);
  return hit && hit.length === to - from ? hit : null;
}

export async function loadEntries(db: SQLiteDatabase, from: number, to: number): Promise<Entry[]> {
  const hit = cachedEntries(from, to);
  if (hit) return hit;
  const rows = await db.getAllAsync<Row>('SELECT * FROM entries WHERE id >= ? AND id < ? ORDER BY id', from, to);
  const entries = rows.map((r) => ({ ...r, body: JSON.parse(r.body), featured: r.featured === 1, modern: r.featured === 2 }));
  if (cache.size >= CACHE_PAGES) cache.delete(cache.keys().next().value!);
  cache.set(from, entries);
  return entries;
}

/** Exact match, or the entry the word would sit before (where a reader's thumb would land). */
export function findWord(index: Index, word: string): { id: number; exact: boolean } {
  let lo = 0;
  let hi = index.words.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (index.words[mid] < word) lo = mid + 1;
    else hi = mid;
  }
  const id = Math.min(lo, index.words.length - 1);
  return { id, exact: index.words[id] === word };
}

export function firstOfLetter(index: Index, letter: string): number {
  return findWord(index, letter.toLowerCase()).id;
}

/** Entries [lo, hi) that start with `prefix` (empty when none do). */
export function prefixRange(index: Index, prefix: string): { lo: number; hi: number } {
  const lo = findWord(index, prefix).id;
  const hi = prefix ? findWord(index, prefix + '{').id : index.words.length; // '{' sorts just after 'z'
  const end = index.words[hi]?.startsWith(prefix) ? hi + 1 : hi; // findWord clamps to the last entry
  return index.words[lo]?.startsWith(prefix) ? { lo, hi: end } : { lo, hi: lo };
}

/** The letters that can follow `prefix` in this dictionary, in order. */
export function nextLetters(index: Index, prefix: string): string[] {
  const { lo, hi } = prefixRange(index, prefix);
  const seen = new Set<string>();
  for (let i = lo; i < hi; i++) {
    const c = index.words[i][prefix.length];
    if (c) seen.add(c);
  }
  return [...seen].sort();
}

export type Suggestion = { id: number; word: string; near: boolean };

/**
 * Up to `n` words for what has been typed so far: an exact match first, then the
 * most common words with that beginning. If nothing begins that way (a typo),
 * the closest spellings instead, marked `near`.
 */
export function suggest(index: Index, typed: string, n = 5): Suggestion[] {
  const q = typed.trim().toLowerCase();
  if (!q) return [];
  const { lo, hi } = prefixRange(index, q);
  if (lo < hi) {
    // an exact match leads only if it's a real, reasonably common word (not 'ser' for 'ser…')
    const exact = index.words[lo] === q && (q.length >= 4 || (q.length === 3 && index.ranks[lo] < 20000)) ? [lo] : [];
    const others = Array.from({ length: hi - lo - exact.length }, (_, i) => lo + exact.length + i);
    others.sort((x, y) => index.ranks[x] - index.ranks[y]); // a single letter is ~3k words at most
    return [...exact, ...others].slice(0, n).map((id) => ({ id, word: index.words[id], near: false }));
  }
  return nearest(index, q, n);
}

/** Closest spellings by edit distance among words sharing the first letter, common words first on ties. */
function nearest(index: Index, q: string, n: number): Suggestion[] {
  const { lo, hi } = prefixRange(index, q[0]);
  const limit = q.length <= 4 ? 1 : 2;
  const found: { id: number; d: number }[] = [];
  for (let i = lo; i < hi; i++) {
    const w = index.words[i];
    if (Math.abs(w.length - q.length) > limit) continue;
    const d = editDistance(q, w, limit);
    if (d <= limit) found.push({ id: i, d });
  }
  found.sort((a, b) => a.d - b.d || index.ranks[a.id] - index.ranks[b.id]);
  return found.slice(0, n).map(({ id }) => ({ id, word: index.words[id], near: true }));
}

/**
 * Edit distance where swapping two neighbouring letters counts as one slip
 * ('exprot' is one away from 'export'). Gives up once it exceeds `limit`.
 */
function editDistance(a: string, b: string, limit: number): number {
  let before: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], before[j - 2] + 1);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > limit) return limit + 1;
    before = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** Part of speech and first sense for a handful of entries, for suggestion previews. */
export async function loadPreviews(db: SQLiteDatabase, ids: number[]): Promise<Map<number, string>> {
  if (!ids.length) return new Map();
  const rows = await db.getAllAsync<{ id: number; body: string }>(
    `SELECT id, body FROM entries WHERE id IN (${ids.map(() => '?').join(',')})`,
    ...ids,
  );
  return new Map(
    rows.map((r) => {
      const [[pos, senses]] = JSON.parse(r.body) as Entry['body'];
      return [r.id, `${pos} ${senses[0]}`];
    }),
  );
}
