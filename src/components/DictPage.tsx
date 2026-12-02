import { memo, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cachedEntries, loadEntries, type Entry } from '../lib/dictionary';
import { useDictionary } from '../lib/context';
import { FRONT_PAGES, PAGE_PAD, startsLetter, TYPE, type DictPage as Page } from '../lib/layout';
import { C, F } from '../theme';
import { Highlight } from './Highlight';

/**
 * One two-column page of the dictionary, read from SQLite when it comes near.
 * `zoom` is the type scale to set it at (default: the device's scale; the reading glass
 * asks for more). Every measurement scales together, so lines break exactly as on the page beneath and type stays sharp.
 */
export const DictPage = memo(function DictPage({
  page,
  folio,
  highlight,
  zoom,
}: {
  page: Page;
  folio: number;
  highlight?: string;
  zoom?: number;
}) {
  const { db, index, layout } = useDictionary();
  const z = zoom ?? layout.scale; // the page's own type size unless the reading glass asks for more
  const rel = z / layout.scale; // the layout was measured at layout.scale
  const styles = stylesFor(z);
  // pages near the reader are prefetched, so this is usually filled on the very first frame
  const [entries, setEntries] = useState<Entry[] | null>(() => cachedEntries(page.from, page.to));

  useEffect(() => {
    let live = true;
    if (!entries) loadEntries(db, page.from, page.to).then((e) => live && setEntries(e));
    // warm the neighbours, so the next leaf to come into view needs no wait
    const at = folio - 1 - FRONT_PAGES; // this page's position among dictionary pages
    for (const n of [layout.pages[at - 1], layout.pages[at + 1]]) if (n) loadEntries(db, n.from, n.to);
    return () => {
      live = false;
    };
  }, [db, page.from, page.to, entries, layout, folio]);

  const column = (from: number, to: number) => (
    <View style={[styles.column, { width: layout.colWidth * rel }]}>
      {entries?.slice(from - page.from, to - page.from).map((e) => (
        <View key={e.id}>
          {startsLetter(index, e.id) && <LetterHeading letter={e.word[0]} styles={styles} />}
          <EntryText entry={e} highlighted={highlight === e.word} charWidth={layout.charWidth * rel} styles={styles} />
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text allowFontScaling={false} style={styles.guide}>{index.words[page.from]}</Text>
        <Text allowFontScaling={false} style={styles.guideMid}>{index.words[page.from][0].toUpperCase()}</Text>
        <Text allowFontScaling={false} style={styles.guide}>{index.words[page.to - 1]}</Text>
      </View>
      <View style={styles.rule} />
      <View style={styles.columns}>
        {column(page.from, page.mid)}
        {layout.columns === 2 && <View style={styles.columnRule} />}
        {layout.columns === 2 && column(page.mid, page.to)}
      </View>
      <Text allowFontScaling={false} style={styles.folio}>{folio}</Text>
    </View>
  );
});

type Styles = ReturnType<typeof stylesFor>;

function LetterHeading({ letter, styles }: { letter: string; styles: Styles }) {
  return (
    <View style={styles.heading}>
      <Text allowFontScaling={false} style={styles.headingLetter}>{letter.toUpperCase()}</Text>
    </View>
  );
}

function EntryText({ entry, highlighted, charWidth, styles }: { entry: Entry; highlighted: boolean; charWidth: number; styles: Styles }) {
  const multi = entry.body.length > 1;
  return (
    <View style={styles.entry}>
      {highlighted && (
        <View style={styles.highlight}>
          <Highlight width={((entry.display ?? entry.word).length + 1) * charWidth * 1.12} height={styles.text.lineHeight + 3} />
        </View>
      )}
      <Text allowFontScaling={false} style={styles.text}>
        {entry.featured && <Text style={styles.fleuron}>❦ </Text>}
        {entry.modern && <Text style={styles.fleuron}>✧ </Text>}
        <Text style={styles.head}>{entry.display ?? entry.word}</Text>
        {!!entry.ipa && <Text style={styles.ipa}> {entry.ipa}</Text>}
        {entry.body.map(([pos, senses], p) => (
          <Text key={p}>
            {multi && p > 0 ? <Text style={styles.sep}> ‖</Text> : null}
            <Text style={styles.pos}> {pos} </Text>
            {senses.map((s, i) => (
              <Text key={i}>
                {senses.length > 1 && <Text style={styles.num}>{i + 1}. </Text>}
                {s}
                {i < senses.length - 1 ? ' ' : ''}
              </Text>
            ))}
          </Text>
        ))}
        {!!entry.example && <Text style={styles.example}> “{entry.example}”</Text>}
        {!!entry.ety && <Text style={styles.ety}> [{entry.ety}]</Text>}
      </Text>
    </View>
  );
}

/** Shared with the calibration pass in App, so measurement and rendering use identical type. */
export const ENTRY_TEXT = { fontFamily: F.text, fontSize: TYPE.size, lineHeight: TYPE.line } as const;

const BASE = {
  page: {
    flex: 1,
    paddingTop: PAGE_PAD.top,
    paddingBottom: PAGE_PAD.bottom,
    paddingLeft: PAGE_PAD.left,
    paddingRight: PAGE_PAD.right,
  },
  header: { height: PAGE_PAD.header - 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  guide: { fontFamily: F.caps, fontSize: 12, color: C.inkSoft, letterSpacing: 0.6 },
  guideMid: { fontFamily: F.caps, fontSize: 12, color: C.rubric },
  rule: { height: 1, backgroundColor: C.inkSoft, opacity: 0.45, marginTop: 3, marginBottom: 4 },
  columns: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', overflow: 'hidden' },
  column: { overflow: 'hidden' },
  columnRule: { width: 0.5, backgroundColor: C.inkFaint, opacity: 0.6 },
  heading: { height: TYPE.line * 3.2, alignItems: 'center', justifyContent: 'center' },
  headingLetter: { fontFamily: F.caps, fontSize: 30, lineHeight: 34, color: C.rubric },
  entry: { marginBottom: TYPE.line * 0.3 },
  highlight: { position: 'absolute', left: 0, top: -1 },
  text: { ...ENTRY_TEXT, color: C.ink, textAlign: 'left' },
  head: { fontFamily: F.textBold, fontSize: TYPE.head, color: C.ink },
  fleuron: { color: C.rubric },
  ipa: { color: C.inkSoft },
  pos: { fontFamily: F.textItalic, color: C.inkSoft },
  sep: { color: C.inkFaint },
  num: { fontFamily: F.textBold, color: C.rubric },
  example: { fontFamily: F.textItalic, color: C.inkSoft },
  ety: { color: C.inkSoft },
  folio: { position: 'absolute', bottom: 8, left: 0, right: 10, textAlign: 'center', fontFamily: F.body, fontSize: 12, color: C.inkFaint },
} as const;

const UNSCALED = new Set(['opacity', 'flex']);
const cache = new Map<number, ReturnType<typeof scaled>>();

function scaled(z: number) {
  const out: Record<string, Record<string, unknown>> = {};
  for (const [name, style] of Object.entries(BASE)) {
    out[name] = Object.fromEntries(
      Object.entries(style).map(([k, v]) => [k, typeof v === 'number' && !UNSCALED.has(k) ? v * z : v]),
    );
  }
  return StyleSheet.create(out as unknown as typeof BASE);
}

function stylesFor(z: number) {
  let s = cache.get(z);
  if (!s) cache.set(z, (s = scaled(z)));
  return s;
}
