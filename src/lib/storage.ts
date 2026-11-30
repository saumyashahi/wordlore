import AsyncStorage from '@react-native-async-storage/async-storage';

// The bookmark is kept as the first entry on its page (or a front-matter page),
// so it survives a different screen size re-paginating the book.
export type Bookmark = { entry: number } | { front: number };

const KEY = 'wordlore.bookmark.v2';

export async function loadBookmark(): Promise<Bookmark> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as Bookmark) : { front: 0 };
}

export const saveBookmark = (b: Bookmark) => AsyncStorage.setItem(KEY, JSON.stringify(b));
