/** One stored entry, as kept by every data source (SQLite on phones, fetched files on the web). */
export type Row = {
  id: number;
  word: string;
  ipa: string | null;
  body: string; // JSON: [pos, senses[]][]
  ety: string | null;
  example: string | null;
  featured: number; // 1 = a word with a story, 2 = a word of our times
  display: string | null;
};

/** The packed headword index: newline-joined words, comma-joined lengths and ranks. */
export type PackedIndex = { words: string; lens: string; ranks: string; mystery?: string };

/** Where the dictionary's entries come from. */
export interface Source {
  index(): Promise<PackedIndex>;
  range(from: number, to: number): Promise<Row[]>; // ids [from, to), in order
  byIds(ids: number[]): Promise<Row[]>;
}
