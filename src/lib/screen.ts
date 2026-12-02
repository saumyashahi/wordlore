import { Platform, useWindowDimensions } from 'react-native';

// In a desktop browser the window can be any size; the book keeps the proportions of a phone,
// centred, so pages read the same everywhere.
const WEB_MAX = { width: 460, height: 960 };

/** The area the book is laid out in: the window on phones, a phone-sized column on the web. */
export function useScreen() {
  const win = useWindowDimensions();
  if (Platform.OS !== 'web') return win;
  return { ...win, width: Math.min(win.width, WEB_MAX.width), height: Math.min(win.height, WEB_MAX.height) };
}
