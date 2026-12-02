import { createContext, useContext } from 'react';
import type { Source } from './source-types';
import type { Index } from './dictionary';
import type { Layout } from './layout';

export type DictionaryState = { db: Source; index: Index; layout: Layout };

export const DictionaryContext = createContext<DictionaryState | null>(null);

export function useDictionary(): DictionaryState {
  const value = useContext(DictionaryContext);
  if (!value) throw new Error('useDictionary outside DictionaryContext');
  return value;
}
