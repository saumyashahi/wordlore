import type { SQLiteDatabase } from 'expo-sqlite';

export type Entry = {
  id: number;
  word: string;
  ipa: string | null;
  body: [pos: string, senses: string[]][];
  ety: string | null;
  example: string | null;
  featured: boolean;
};

type Row = Omit<Entry, 'body' | 'featured'> & { body: string; featured: number };

/** The headword list lives in memory (small); full entries are read from SQLite a page at a time. */
export type Index = { words: string[]; lens: Int32Array };

export async function loadIndex(db: SQLiteDatabase): Promise<Index> {
  const rows = await db.getAllAsync<{ word: string; len: number }>('SELECT word, len FROM entries ORDER BY id');
  return { words: rows.map((r) => r.word), lens: Int32Array.from(rows, (r) => r.len) };
}

const cache = new Map<number, Entry[]>();

export async function loadEntries(db: SQLiteDatabase, from: number, to: number): Promise<Entry[]> {
  const hit = cache.get(from);
  if (hit && hit.length === to - from) return hit;
  const rows = await db.getAllAsync<Row>('SELECT * FROM entries WHERE id >= ? AND id < ? ORDER BY id', from, to);
  const entries = rows.map((r) => ({ ...r, body: JSON.parse(r.body), featured: r.featured === 1 }));
  if (cache.size > 40) cache.delete(cache.keys().next().value!);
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
