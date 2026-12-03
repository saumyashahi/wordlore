import { memo, startTransition, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
// per-weight imports, so only the faces we use are bundled
import { IMFellEnglish_400Regular } from '@expo-google-fonts/im-fell-english/400Regular';
import { IMFellEnglish_400Regular_Italic } from '@expo-google-fonts/im-fell-english/400Regular_Italic';
import { IMFellEnglishSC_400Regular } from '@expo-google-fonts/im-fell-english-sc/400Regular';
import { Caveat_500Medium } from '@expo-google-fonts/caveat/500Medium';
import { EBGaramond_400Regular } from '@expo-google-fonts/eb-garamond/400Regular';
import { EBGaramond_400Regular_Italic } from '@expo-google-fonts/eb-garamond/400Regular_Italic';
import { EBGaramond_700Bold } from '@expo-google-fonts/eb-garamond/700Bold';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { findWord, loadEntries, loadIndex, nextLetters, prefixRange, type Index } from './src/lib/dictionary';
import { DictionaryContext } from './src/lib/context';
import { SourceProvider, useSource } from './src/lib/source';
import { useScreen } from './src/lib/screen';
import { measureCharsPerLine } from './src/lib/measure';
import { columnWidth, FRONT_PAGES, pageOfEntry, paginate, typeScale, type Layout } from './src/lib/layout';
import { loadBookmark, saveBookmark, type Bookmark } from './src/lib/storage';
import { preloadSounds } from './src/lib/sound';
import { applySettings, feelSuccess, loadSettings, type Settings } from './src/lib/settings';
import { SettingsCard } from './src/components/SettingsCard';
import { Book, type BookHandle } from './src/components/Book';
import { Cover } from './src/components/Cover';
import { ENTRY_TEXT } from './src/components/DictPage';
import { Ribbon } from './src/components/Ribbon';
import { SearchSlip, type SearchOutcome } from './src/components/SearchSlip';
import { ThumbIndex } from './src/components/ThumbIndex';
import { SeekRail } from './src/components/SeekRail';
import { ReadingGlass } from './src/components/ReadingGlass';
import { MysteryCard } from './src/components/MysteryCard';
import { loadMystery, mysteryId, saveMystery, today, type MysteryState } from './src/lib/mystery';
import { useDictionary } from './src/lib/context';
import type { Entry } from './src/lib/dictionary';
import { GuideTour, type TourTargets } from './src/components/GuideTour';
import { C, F } from './src/theme';

// keep the leather launch screen up until the book is laid out, then fade it away
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 400 });


export default function App() {
  const [fontsLoaded] = useFonts({
    IMFellEnglish_400Regular,
    IMFellEnglish_400Regular_Italic,
    IMFellEnglishSC_400Regular,
    Caveat_500Medium,
    EBGaramond_400Regular,
    EBGaramond_400Regular_Italic,
    EBGaramond_700Bold,
  });

  useEffect(() => preloadSounds(), []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <View style={styles.desk}>
          <Image source={require('./assets/textures/desk.jpg')} style={[StyleSheet.absoluteFill, styles.deskImage]} resizeMode="cover" />
          {fontsLoaded && (
            <Column>
              <Suspense fallback={null}>
                <SourceProvider>
                  <Loader />
                </SourceProvider>
              </Suspense>
            </Column>
          )}
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** On phones the book fills the screen; in a browser it sits in a centred, phone-sized column. */
function Column({ children }: { children: React.ReactNode }) {
  const { width } = useScreen();
  return <View style={[styles.column, Platform.OS === 'web' && { width, alignSelf: 'center' }]}>{children}</View>;
}

const SPINE = 10;
const FORE_EDGE = 20;
const BELOW = 92;
// below this width the bottom bar shows icons only, so its buttons all fit
const COMPACT_WIDTH = 380;
// the ribbon is bound in at the spine and lies down the inner margin, clear of the text
const RIBBON_LEFT = 3;
// the bar starts this far in, leaving room for the ribbon's tail to hang by the spine
const BAR_LEFT = 64;

/** Where the bar's buttons sit, so the tour can point at them. */
function barLayout(screenW: number) {
  const compact = screenW < COMPACT_WIDTH;
  const settingsCenter = compact ? BAR_LEFT + 30 + 28 + 12 : BAR_LEFT + 124;
  const settingsRight = compact ? BAR_LEFT + 30 + 28 + 24 : BAR_LEFT + 30 + 8 + 32 + 28 + 24 + 8 + 58;
  return { compact, seekCenter: BAR_LEFT + 15, settingsCenter, mysteryCenter: settingsRight + 28 + 15 };
}

function useBookSize() {
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useScreen();
  return { width: screenW - SPINE - FORE_EDGE, height: screenH - insets.top - insets.bottom - BELOW - 12 };
}

/** Reads the headword index, measures how the type sets on this screen, then lays out the book. */
function Loader() {
  const db = useSource();
  const { width, height } = useBookSize();
  const { width: screenW, fontScale } = useScreen();
  const scale = typeScale(screenW, fontScale);
  const [index, setIndex] = useState<Index | null>(null);
  const [sample, setSample] = useState<string | null>(null);
  // measured per type scale: if the reader changes their iOS text size, the book is set again
  const [measured, setMeasured] = useState<{ scale: number; charsPerLine: number } | null>(null);
  // the web measures with a canvas at once; phones lay a sample out and read back its lines
  const measuredNow = useMemo(
    () => (sample ? measureCharsPerLine(sample, ENTRY_TEXT.fontFamily, ENTRY_TEXT.fontSize * scale, columnWidth(width, scale)) : null),
    [sample, scale, width],
  );
  const charsPerLine = measuredNow ?? (measured?.scale === scale ? measured.charsPerLine : null);
  const [bookmark, setBookmark] = useState<Bookmark | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    loadIndex(db).then(setIndex);
    loadBookmark().then(setBookmark);
    loadSettings().then(setSettings);
    // real entries from mid-alphabet make a representative sample for measuring line length
    loadEntries(db, 40000, 40040).then((es) =>
      setSample(
        es
          .map((e) => [e.word, e.ipa, ...e.body.flatMap(([pos, ss]) => [pos, ...ss.map((s, i) => `${i + 1}. ${s}`)]), e.ety && `[${e.ety}]`].filter(Boolean).join(' '))
          .join(' '),
      ),
    );
  }, [db]);

  const layout = useMemo(
    () => (index && charsPerLine ? paginate(index, width, height, charsPerLine, scale) : null),
    [index, charsPerLine, width, height, scale],
  );

  if (!layout || !index || !bookmark || !settings) {
    return sample ? (
      <Text
        key={scale}
        allowFontScaling={false}
        style={[ENTRY_TEXT, { fontSize: ENTRY_TEXT.fontSize * scale, lineHeight: ENTRY_TEXT.lineHeight * scale }, styles.measure, { width: columnWidth(width, scale) }]}
        onTextLayout={(e) => {
          const lines = e.nativeEvent.lines.slice(0, -1); // the last line is partial
          if (lines.length) setMeasured({ scale, charsPerLine: lines.reduce((n, l) => n + l.text.length, 0) / lines.length });
        }}
      >
        {sample}
      </Text>
    ) : null;
  }
  return (
    <DictionaryContext.Provider value={{ db, index, layout }}>
      <Library index={index} layout={layout} savedBookmark={bookmark} savedSettings={settings} width={width} height={height} />
    </DictionaryContext.Provider>
  );
}

function Library({
  index,
  layout,
  savedBookmark,
  savedSettings,
  width,
  height,
}: {
  index: Index;
  layout: Layout;
  savedBookmark: Bookmark;
  savedSettings: Settings;
  width: number;
  height: number;
}) {
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useScreen();
  const count = FRONT_PAGES + layout.pages.length + 1; // + colophon
  const toPage = useCallback(
    (b: Bookmark) => ('entry' in b ? pageOfEntry(layout, b.entry) : Math.min(b.front, count - 1)),
    [layout, count],
  );

  const book = useRef<BookHandle>(null);
  const [bookmark, setBookmark] = useState(() => toPage(savedBookmark));
  const [current, setCurrent] = useState(bookmark);
  const [highlight, setHighlight] = useState<{ word: string; page: number } | null>(null);
  const [cover, setCover] = useState<'shut' | 'open' | 'closing'>('shut');
  const coverShut = cover !== 'open';
  const [seeking, setSeeking] = useState(false);
  const [trail, setTrail] = useState(''); // letters chosen so far when thumbing toward a word
  const trailRange = useMemo(() => prefixRange(index, trail), [index, trail]);
  const trailLetters = useMemo(() => (trail ? nextLetters(index, trail) : []), [index, trail]);
  const [settings, setSettings] = useState(savedSettings);
  const [tuning, setTuning] = useState(false);
  const [magnifying, setMagnifying] = useState(false);
  const [touring, setTouring] = useState(false);
  const { db } = useDictionary();
  const [mystery, setMystery] = useState<MysteryState | null>(null);
  const [mysteryEntry, setMysteryEntry] = useState<Entry | null>(null);
  const [unsealing, setUnsealing] = useState(false);

  // today's sealed word, and how far the reader got with it
  useEffect(() => {
    const day = today();
    loadMystery(day).then(setMystery);
    const id = mysteryId(index, day);
    if (id !== null) loadEntries(db, id, id + 1).then((es) => setMysteryEntry(es[0] ?? null));
  }, [db, index]);
  const changeMystery = useCallback((s: MysteryState) => {
    setMystery(s);
    saveMystery(s);
  }, []);
  const turnToMystery = useCallback(
    (e: Entry) => {
      setUnsealing(false);
      setHighlight({ word: e.word, page: pageOfEntry(layout, e.id) });
    },
    [layout],
  );

  useEffect(() => {
    SplashScreen.hideAsync(); // the cover is on screen: the launch screen can go
  }, []);

  // callbacks stay identical across page turns, so memoized controls don't redraw
  const onSettle = useCallback((page: number) => {
    setCurrent(page);
    setHighlight((h) => (h && h.page !== page ? null : h));
  }, []);

  // Turn the book a moment later: whatever the tap changed on screen (the seek rail's letters,
  // the search slip closing) paints first instead of waiting behind the riffle, and quick taps
  // (m, a, n…) settle into one riffle to the final place rather than three.
  useEffect(() => {
    if (!highlight) return;
    const wait = setTimeout(() => book.current?.goTo(highlight.page), 110);
    return () => clearTimeout(wait);
  }, [highlight]);

  /** Turn to the first word beginning with `prefix` and mark it. */
  const thumbTo = useCallback(
    (prefix: string) => {
      setTrail(prefix); // urgent: the letters on the rail update at once
      const { lo, hi } = prefixRange(index, prefix);
      if (lo < hi) startTransition(() => setHighlight({ word: index.words[lo], page: pageOfEntry(layout, lo) }));
    },
    [index, layout],
  );
  const onTab = useCallback((l: string) => thumbTo(l.toLowerCase()), [thumbTo]);

  const seek = useCallback(
    async (query: string): Promise<SearchOutcome> => {
      const { id, exact } = findWord(index, query);
      const page = pageOfEntry(layout, id);
      if (exact) {
        setHighlight({ word: index.words[id], page });
        return 'found';
      }
      setTimeout(() => book.current?.goTo(page), 1400); // after the slip has said so and closed
      return 'nearby';
    },
    [index, layout],
  );

  const layBookmark = () => {
    const dict = layout.pages[current - FRONT_PAGES];
    const mark: Bookmark = dict ? { entry: dict.from } : { front: current };
    setBookmark(current);
    saveBookmark(mark);
    feelSuccess();
  };

  const changeSettings = useCallback((next: Settings) => setSettings(applySettings(next)), []);
  const setZoom = useCallback((glassZoom: number) => setSettings((s) => applySettings({ ...s, glassZoom })), []);

  const closeBook = useCallback(() => {
    setMagnifying(false);
    setTrail('');
    setCover('closing');
  }, []);
  const coverClosed = useCallback(() => setCover('shut'), []);
  const openCover = useCallback(() => {
    setCover('open');
    if (!settings.toured) setTouring(true);
  }, [settings.toured]);
  const endTour = useCallback(() => {
    setTouring(false);
    setSettings((s) => applySettings({ ...s, toured: true }));
  }, []);
  const demoTurn = useCallback((dir: 1 | -1) => {
    const b = book.current;
    if (b) b.goTo(b.page() + dir);
  }, []);

  // where things sit on screen, so the tour can point at them
  const top = insets.top + 12;
  const bar = barLayout(screenW);
  const barY = screenH - BELOW + (BELOW - insets.bottom) / 2;
  const targets = useMemo<TourTargets>(
    () => ({
      pageSwipe: [
        { x: SPINE + width * 0.88, y: top + height * 0.72 },
        { x: SPINE + width * 0.25, y: top + height * 0.6 },
      ],
      pageEdge: { x: SPINE + width * 0.85, y: top + height * 0.5 },
      tabs: { x: SPINE + width - 6, y: top + height * 0.5 },
      ribbon: { x: SPINE + RIBBON_LEFT + 7, y: top + height + 20 },
      seek: { x: bar.seekCenter, y: barY },
      settings: { x: bar.settingsCenter, y: barY },
      glass: { x: screenW - 35, y: barY },
      mystery: { x: bar.mysteryCenter, y: barY },
    }),
    [width, height, top, barY, screenW, bar.seekCenter, bar.settingsCenter, bar.mysteryCenter],
  );

  return (
    <View style={{ flex: 1, paddingTop: top }}>
      <View style={{ marginLeft: SPINE, width, height }}>
        <View style={[styles.spine, { height }]} />
        <Book
          ref={book}
          count={count}
          initialPage={bookmark}
          width={width}
          height={height}
          highlight={highlight} onSettle={onSettle}
          onPastStart={closeBook}
          interactive={!touring && !seeking && !tuning && !unsealing}
        />
        <ThumbIndex height={height} onTab={onTab} />
        {!trail && (
          <Ribbon
            bookHeight={height}
            left={RIBBON_LEFT}
            page={current}
            onPage={!coverShut && current === bookmark}
            onPress={() => book.current?.goTo(bookmark)}
            onLongPress={layBookmark}
          />
        )}
        {magnifying && !coverShut && (
          <ReadingGlass
            k={current}
            width={width}
            height={height}
            highlight={highlight?.page === current ? highlight.word : undefined}
            zoom={settings.glassZoom}
            onZoom={setZoom}
          />
        )}
        {coverShut && (
          <Cover width={width} height={height} closing={cover === 'closing'} onOpened={openCover} onClosed={coverClosed} />
        )}
      </View>

      {!coverShut && trail !== '' && (
        <View style={[styles.rail, { paddingBottom: insets.bottom }]}>
          <SeekRail
            width={screenW}
            trail={trail}
            letters={trailLetters}
            count={trailRange.hi - trailRange.lo}
            onLetter={(c) => thumbTo(trail + c)}
            onBack={() => (trail.length > 1 ? thumbTo(trail.slice(0, -1)) : setTrail(''))}
            onClose={() => setTrail('')}
          />
        </View>
      )}
      {!coverShut && trail === '' && (
        <BottomBar
          inset={insets.bottom}
          compact={bar.compact}
          magnifying={magnifying}
          onSeek={setSeeking}
          onSettings={setTuning}
          onGlass={setMagnifying}
          mysteryPending={!!mystery && !mystery.revealed}
          onMystery={setUnsealing}
        />
      )}
      {touring && <GuideTour targets={targets} screenHeight={screenH} onDemoTurn={demoTurn} onDone={endTour} />}
      {mystery && (
        <MysteryCard
          visible={unsealing}
          entry={mysteryEntry}
          state={mystery}
          onChange={changeMystery}
          onClose={() => setUnsealing(false)}
          onTurnTo={turnToMystery}
        />
      )}
      <SearchSlip visible={seeking} onClose={() => setSeeking(false)} onSeek={seek} />
      <SettingsCard
        visible={tuning}
        settings={settings}
        onChange={changeSettings}
        onClose={() => setTuning(false)}
        onTour={() => {
          setTuning(false);
          setTouring(true);
        }}
        onCloseBook={() => {
          setTuning(false);
          book.current?.goTo(0);
          setTimeout(closeBook, 700);
        }}
      />
    </View>
  );
}

/** Seek, settings, and the reading glass, beneath the book. */
const BottomBar = memo(function BottomBar({
  inset,
  compact,
  magnifying,
  onSeek,
  onSettings,
  onGlass,
  mysteryPending,
  onMystery,
}: {
  inset: number;
  compact: boolean;
  magnifying: boolean;
  mysteryPending: boolean;
  onMystery: (open: boolean) => void;
  onSeek: (open: boolean) => void;
  onSettings: (open: boolean) => void;
  onGlass: (update: (m: boolean) => boolean) => void;
}) {
  return (
    <View style={[styles.below, { paddingBottom: inset }]} pointerEvents="box-none">
      <Pressable onPress={() => onSeek(true)} style={styles.glass} hitSlop={12}>
        <Svg width={30} height={30} viewBox="0 0 30 30">
          <Circle cx={12} cy={12} r={8.5} stroke={C.gold} strokeWidth={2.2} fill="rgba(201,162,74,0.12)" />
          <Line x1={18.5} y1={18.5} x2={27} y2={27} stroke={C.gold} strokeWidth={3.2} strokeLinecap="round" />
        </Svg>
        {!compact && (
          <Text allowFontScaling={false} style={styles.glassLabel}>
            seek
          </Text>
        )}
      </Pressable>
      <Pressable onPress={() => onSettings(true)} style={styles.glass} hitSlop={12}>
        <Text allowFontScaling={false} style={styles.prefsIcon}>❧</Text>
        {!compact && (
          <Text allowFontScaling={false} style={styles.glassLabel}>
            settings
          </Text>
        )}
      </Pressable>
      {/* today's Mystery Word: a wax seal, with a gold dot until it has been opened today */}
      <Pressable onPress={() => onMystery(true)} style={styles.glass} hitSlop={12}>
        <Svg width={30} height={30} viewBox="0 0 30 30">
          <Circle cx={15} cy={15} r={12} fill="#8f1d1d" />
          <Circle cx={15} cy={15} r={12} fill="none" stroke="#5e0e13" strokeWidth={2} strokeDasharray="2 2" />
          <Circle cx={15} cy={15} r={7.5} fill="none" stroke="#c2444a" strokeWidth={1} />
          {mysteryPending && <Circle cx={25} cy={5} r={4} fill={C.gold} stroke={C.desk} strokeWidth={1.5} />}
        </Svg>
      </Pressable>
      <Pressable onPress={() => onGlass((m) => !m)} style={[styles.glass, styles.loupe]} hitSlop={12}>
        <Svg width={34} height={34} viewBox="0 0 34 34">
          <Circle cx={13} cy={13} r={9.5} stroke={C.gold} strokeWidth={magnifying ? 3.4 : 2.4} fill={magnifying ? 'rgba(201,162,74,0.35)' : 'rgba(201,162,74,0.12)'} />
          {/* a plus in the lens: this glass magnifies, the one by Seek searches */}
          <Line x1={8.5} y1={13} x2={17.5} y2={13} stroke={C.gold} strokeWidth={2.2} strokeLinecap="round" />
          <Line x1={13} y1={8.5} x2={13} y2={17.5} stroke={C.gold} strokeWidth={2.2} strokeLinecap="round" />
          <Line x1={20} y1={20} x2={31} y2={31} stroke="#6b4226" strokeWidth={5} strokeLinecap="round" />
          <Line x1={20} y1={20} x2={31} y2={31} stroke={C.gold} strokeWidth={1.4} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  desk: { flex: 1, backgroundColor: C.desk },
  deskImage: { width: '100%', height: '100%' },
  column: { flex: 1 },
  measure: { position: 'absolute', opacity: 0, left: 0, top: 0 },
  spine: {
    position: 'absolute',
    left: -SPINE,
    top: 0,
    width: SPINE + 4,
    backgroundColor: C.leatherDark,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
  },
  below: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: BELOW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
    paddingLeft: BAR_LEFT,
  },
  rail: { position: 'absolute', left: 0, right: 0, bottom: 0, height: BELOW + 8 },
  loupe: { marginLeft: 'auto', marginRight: 18 },
  prefsIcon: { fontFamily: F.body, color: C.gold, fontSize: 24, lineHeight: 28 },
  glass: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' },
  glassLabel: { fontFamily: F.italic, color: C.gold, fontSize: 18 },
});
