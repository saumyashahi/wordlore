import { useMemo, type ReactNode } from 'react';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import type { PackedIndex, Row, Source } from './source-types';

// Phones read the dictionary from a bundled SQLite file (the web build uses source.web.tsx).
// Bump the file name whenever assets/dictionary.db is rebuilt, so phones copy the new one.
const DB_NAME = 'wordlore-dictionary-6.db';

export function SourceProvider({ children }: { children: ReactNode }) {
  return (
    <SQLiteProvider databaseName={DB_NAME} assetSource={{ assetId: require('../../assets/dictionary.db') }} useSuspense>
      {children}
    </SQLiteProvider>
  );
}

export function useSource(): Source {
  const db = useSQLiteContext();
  return useMemo<Source>(
    () => ({
      async index() {
        const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM meta');
        return Object.fromEntries(rows.map((r) => [r.key, r.value])) as PackedIndex;
      },
      range: (from, to) => db.getAllAsync<Row>('SELECT * FROM entries WHERE id >= ? AND id < ? ORDER BY id', from, to),
      byIds: (ids) =>
        ids.length ? db.getAllAsync<Row>(`SELECT * FROM entries WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids) : Promise.resolve([]),
    }),
    [db],
  );
}
