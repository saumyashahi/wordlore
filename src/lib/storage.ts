import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Entry } from '../data/words';

const BOOKMARK = 'wordlore.bookmark';
const ADDENDA = 'wordlore.addenda';

export async function loadBook(): Promise<{ bookmark: number; addenda: Entry[] }> {
  const [b, a] = await Promise.all([AsyncStorage.getItem(BOOKMARK), AsyncStorage.getItem(ADDENDA)]);
  return { bookmark: b ? Number(b) : 0, addenda: a ? (JSON.parse(a) as Entry[]) : [] };
}

export const saveBookmark = (page: number) => AsyncStorage.setItem(BOOKMARK, String(page));
export const saveAddenda = (entries: Entry[]) => AsyncStorage.setItem(ADDENDA, JSON.stringify(entries));
