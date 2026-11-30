import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { loadEntries, type Entry } from '../lib/dictionary';
import { useDictionary } from '../lib/context';
import { PAGE_PAD, startsLetter, TYPE, type DictPage as Page } from '../lib/layout';
import { C, F } from '../theme';
import { Highlight } from './Highlight';

/** One two-column page of the dictionary, read from SQLite when it comes near. */
export function DictPage({ page, folio, highlight }: { page: Page; folio: number; highlight?: string }) {
  const { db, index, layout } = useDictionary();
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    let live = true;
    loadEntries(db, page.from, page.to).then((e) => live && setEntries(e));
    return () => {
      live = false;
    };
  }, [db, page.from, page.to]);

  const column = (from: number, to: number) => (
    <View style={[styles.column, { width: layout.colWidth }]}>
      {entries?.slice(from - page.from, to - page.from).map((e) => (
        <View key={e.id}>
          {startsLetter(index, e.id) && <LetterHeading letter={e.word[0]} />}
          <EntryText entry={e} highlighted={highlight === e.word} charWidth={layout.charWidth} />
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.guide}>{index.words[page.from]}</Text>
        <Text style={styles.guideMid}>{index.words[page.from][0].toUpperCase()}</Text>
        <Text style={styles.guide}>{index.words[page.to - 1]}</Text>
      </View>
      <View style={styles.rule} />
      <View style={styles.columns}>
        {column(page.from, page.mid)}
        <View style={styles.columnRule} />
        {column(page.mid, page.to)}
      </View>
      <Text style={styles.folio}>{folio}</Text>
    </View>
  );
}

function LetterHeading({ letter }: { letter: string }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.headingLetter}>{letter.toUpperCase()}</Text>
    </View>
  );
}

function EntryText({ entry, highlighted, charWidth }: { entry: Entry; highlighted: boolean; charWidth: number }) {
  const multi = entry.body.length > 1;
  return (
    <View style={styles.entry}>
      {highlighted && (
        <View style={styles.highlight}>
          <Highlight width={(entry.word.length + 1) * charWidth * (TYPE.head / TYPE.size) * 1.05} height={TYPE.line + 3} />
        </View>
      )}
      <Text style={styles.text}>
        {entry.featured && <Text style={styles.fleuron}>❦ </Text>}
        <Text style={styles.head}>{entry.word}</Text>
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
export const ENTRY_TEXT = { fontFamily: F.body, fontSize: TYPE.size, lineHeight: TYPE.line } as const;

const styles = StyleSheet.create({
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
  columnRule: { width: StyleSheet.hairlineWidth, backgroundColor: C.inkFaint, opacity: 0.6 },
  heading: { height: TYPE.line * 3.2, alignItems: 'center', justifyContent: 'center' },
  headingLetter: { fontFamily: F.caps, fontSize: 30, lineHeight: 34, color: C.rubric },
  entry: { marginBottom: TYPE.line * 0.3 },
  highlight: { position: 'absolute', left: 0, top: -1 },
  text: { ...ENTRY_TEXT, color: C.ink, textAlign: 'left' },
  head: { fontSize: TYPE.head, color: C.ink, letterSpacing: 0.2, textShadowColor: C.ink, textShadowRadius: 0.6 },
  fleuron: { color: C.rubric },
  ipa: { color: C.inkSoft },
  pos: { fontFamily: F.italic, color: C.inkSoft },
  sep: { color: C.inkFaint },
  num: { fontFamily: F.caps, color: C.rubric },
  example: { fontFamily: F.italic, color: C.inkSoft },
  ety: { color: C.inkFaint },
  folio: { position: 'absolute', bottom: 8, left: 0, right: 10, textAlign: 'center', fontFamily: F.body, fontSize: 12, color: C.inkFaint },
});
