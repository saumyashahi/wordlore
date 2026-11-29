import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { IMFellEnglish_400Regular, IMFellEnglish_400Regular_Italic } from '@expo-google-fonts/im-fell-english';
import { IMFellEnglishSC_400Regular } from '@expo-google-fonts/im-fell-english-sc';
import { Caveat_500Medium } from '@expo-google-fonts/caveat';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Line } from 'react-native-svg';
import { WORDS, type Entry } from './src/data/words';
import { buildPages, findWord, pageForTab } from './src/lib/pages';
import { loadBook, saveAddenda, saveBookmark } from './src/lib/storage';
import { lookupWord } from './src/lib/lookup';
import { preloadSounds } from './src/lib/sound';
import { Book, type BookHandle } from './src/components/Book';
import { Cover } from './src/components/Cover';
import { Ribbon } from './src/components/Ribbon';
import { SearchSlip, type SearchOutcome } from './src/components/SearchSlip';
import { ThumbIndex } from './src/components/ThumbIndex';
import { C, F } from './src/theme';

export default function App() {
  const [fontsLoaded] = useFonts({
    IMFellEnglish_400Regular,
    IMFellEnglish_400Regular_Italic,
    IMFellEnglishSC_400Regular,
    Caveat_500Medium,
  });
  const [saved, setSaved] = useState<{ bookmark: number; addenda: Entry[] } | null>(null);

  useEffect(() => {
    preloadSounds();
    loadBook().then(setSaved);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <View style={styles.desk}>
          <LinearGradient colors={[C.deskLight, C.desk]} style={StyleSheet.absoluteFill} />
          {fontsLoaded && saved && <Library initial={saved} />}
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const SPINE = 10;
const FORE_EDGE = 20;
const BELOW = 92;

function Library({ initial }: { initial: { bookmark: number; addenda: Entry[] } }) {
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const width = screenW - SPINE - FORE_EDGE;
  const height = screenH - insets.top - insets.bottom - BELOW - 12;

  const book = useRef<BookHandle>(null);
  const [addenda, setAddenda] = useState(initial.addenda);
  const pages = useMemo(() => buildPages(WORDS, addenda), [addenda]);
  const [bookmark, setBookmark] = useState(Math.min(initial.bookmark, pages.length - 1));
  const [current, setCurrent] = useState(bookmark);
  const [highlight, setHighlight] = useState<{ word: string; page: number } | null>(null);
  const [coverShut, setCoverShut] = useState(true);
  const [seeking, setSeeking] = useState(false);

  const onSettle = useCallback((page: number) => {
    setCurrent(page);
    setHighlight((h) => (h && h.page !== page ? null : h));
  }, []);

  // after a fetched word is bound into the Addenda, wait for the new page to exist before turning to it
  useEffect(() => {
    if (highlight) book.current?.goTo(highlight.page);
  }, [highlight]);

  const seek = async (word: string): Promise<SearchOutcome> => {
    let page = findWord(pages, word);
    if (page < 0) {
      let entry: Entry | null;
      try {
        entry = await lookupWord(word);
      } catch {
        return 'offline';
      }
      if (!entry) return 'missing';
      const known = entry.word.toLowerCase();
      const next = addenda.some((e) => e.word.toLowerCase() === known) ? addenda : [...addenda, entry];
      setAddenda(next);
      saveAddenda(next);
      page = findWord(buildPages(WORDS, next), known);
      word = known;
    }
    setHighlight({ word, page });
    return 'found';
  };

  const layBookmark = () => {
    setBookmark(current);
    saveBookmark(current);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top + 12 }}>
      <View style={{ marginLeft: SPINE, width, height }}>
        <View style={[styles.spine, { height }]} />
        <Book ref={book} pages={pages} initialPage={bookmark} width={width} height={height} highlight={highlight} onSettle={onSettle} />
        <ThumbIndex height={height} onTab={(g) => book.current?.goTo(pageForTab(pages, g))} />
        <Ribbon
          bookHeight={height}
          right={40}
          onPage={!coverShut && current === bookmark}
          onPress={() => book.current?.goTo(bookmark)}
          onLongPress={layBookmark}
        />
        {coverShut && <Cover width={width} height={height} onOpened={() => setCoverShut(false)} />}
      </View>

      {!coverShut && (
        <View style={[styles.below, { paddingBottom: insets.bottom }]} pointerEvents="box-none">
          <Pressable onPress={() => setSeeking(true)} style={styles.glass} hitSlop={12}>
            <Svg width={30} height={30} viewBox="0 0 30 30">
              <Circle cx={12} cy={12} r={8.5} stroke={C.gold} strokeWidth={2.2} fill="rgba(201,162,74,0.12)" />
              <Line x1={18.5} y1={18.5} x2={27} y2={27} stroke={C.gold} strokeWidth={3.2} strokeLinecap="round" />
            </Svg>
            <Text style={styles.glassLabel}>seek</Text>
          </Pressable>
        </View>
      )}
      <SearchSlip visible={seeking} onClose={() => setSeeking(false)} onSeek={seek} />
    </View>
  );
}

const styles = StyleSheet.create({
  desk: { flex: 1, backgroundColor: C.desk },
  spine: {
    position: 'absolute',
    left: -SPINE,
    top: 0,
    width: SPINE + 4,
    backgroundColor: C.leatherDark,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
  },
  below: { position: 'absolute', left: 0, right: 0, bottom: 0, height: BELOW, justifyContent: 'center', paddingLeft: 26 },
  glass: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' },
  glassLabel: { fontFamily: F.italic, color: C.gold, fontSize: 18 },
});
