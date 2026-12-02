import type { ReactNode } from 'react';
import type { PackedIndex, Row, Source } from './source-types';

// On the web the dictionary is a set of small files beside the page (see scripts/export_web_data.py):
// the headword index, then entries in chunks fetched only when their pages come near.
const CHUNK = 500;
type Packed = [number, string, string | null, string, string | null, string | null, number, string | null];

const chunks = new Map<number, Promise<Row[]>>();

function chunk(n: number): Promise<Row[]> {
  let p = chunks.get(n);
  if (!p) {
    p = fetch(`data/e/${n}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`entries ${n}: ${r.status}`);
        return r.json() as Promise<Packed[]>;
      })
      .then((rows) => rows.map(([id, word, ipa, body, ety, example, featured, display]) => ({ id, word, ipa, body, ety, example, featured, display })));
    p.catch(() => chunks.delete(n)); // let a later page try again
    chunks.set(n, p);
  }
  return p;
}

const source: Source = {
  index: () => fetch('data/meta.json').then((r) => r.json() as Promise<PackedIndex>),
  async range(from, to) {
    const parts = [];
    for (let n = Math.floor(from / CHUNK); n <= Math.floor((to - 1) / CHUNK); n++) parts.push(chunk(n));
    return (await Promise.all(parts)).flat().filter((r) => r.id >= from && r.id < to);
  },
  async byIds(ids) {
    const all = await Promise.all([...new Set(ids.map((id) => Math.floor(id / CHUNK)))].map(chunk));
    const want = new Set(ids);
    return all.flat().filter((r) => want.has(r.id));
  },
};

export function SourceProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useSource(): Source {
  return source;
}
