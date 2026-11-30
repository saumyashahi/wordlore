import { createContext, useContext } from 'react';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { Index } from './dictionary';
import type { Layout } from './layout';

export type DictionaryState = { db: SQLiteDatabase; index: Index; layout: Layout };

export const DictionaryContext = createContext<DictionaryState | null>(null);

export function useDictionary(): DictionaryState {
  const value = useContext(DictionaryContext);
  if (!value) throw new Error('useDictionary outside DictionaryContext');
  return value;
}
