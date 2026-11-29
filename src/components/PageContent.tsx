import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Entry } from '../data/words';
import type { PageModel } from '../lib/pages';
import { C, F } from '../theme';
import { Highlight } from './Highlight';

type Props = { page: PageModel; number: number; highlight?: string };

export function PageContent({ page, number, highlight }: Props) {
  if (page.kind === 'title') return <TitlePage />;
  if (page.kind === 'preface') return <Preface number={number} />;

  const first = page.entries[0].word;
  const last = page.entries[page.entries.length - 1].word;
  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.guide}>{first}</Text>
        <Text style={styles.guide}>{last}</Text>
      </View>
      <View style={styles.rule} />
      {page.addenda && page.entries[0] && (
        <Text style={styles.addendaTitle}>Addenda · words found on your travels</Text>
      )}
      {page.letterStart && (
        <View style={styles.initialBlock}>
          <Text style={styles.initial}>{page.letter}</Text>
          <Text style={styles.fleuron}>❦</Text>
        </View>
      )}
      {page.entries.map((e) => (
        <EntryView key={e.word} entry={e} highlighted={highlight === e.word.toLowerCase()} />
      ))}
      <Text style={styles.folio}>{number}</Text>
    </View>
  );
}

function EntryView({ entry, highlighted }: { entry: Entry; highlighted: boolean }) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  return (
    <View style={styles.entry}>
      <View style={styles.headLine}>
        <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {highlighted && box && <Highlight width={box.w} height={box.h} />}
          <Text style={styles.headword}>{entry.word}</Text>
        </View>
        {!!entry.say && <Text style={styles.say}>  ({entry.say})</Text>}
        <Text style={styles.pos}>  {entry.pos}</Text>
      </View>
      {entry.senses.map((s, i) => (
        <Text key={i} style={styles.sense}>
          {entry.senses.length > 1 && <Text style={styles.num}>{i + 1}. </Text>}
          {s}
        </Text>
      ))}
      {!!entry.example && <Text style={styles.example}>“{entry.example}”</Text>}
      {!!entry.origin && <Text style={styles.origin}>[{entry.origin}]</Text>}
    </View>
  );
}

function TitlePage() {
  return (
    <View style={[styles.page, styles.center]}>
      <Text style={styles.titleSmall}>The</Text>
      <Text style={styles.title}>Wordlore</Text>
      <Text style={styles.titleSub}>A Dictionary of Curious Words</Text>
      <Text style={[styles.fleuron, { marginVertical: 28 }]}>❦</Text>
      <Text style={styles.titleNote}>Being a collection of words{'\n'}that carry their stories with them</Text>
      <Text style={styles.titleImprint}>MMXXVI</Text>
      <Text style={styles.hint}>draw the page aside to begin  →</Text>
    </View>
  );
}

function Preface({ number }: { number: number }) {
  return (
    <View style={styles.page}>
      <Text style={styles.prefaceTitle}>To the Reader</Text>
      <View style={styles.rule} />
      <Text style={styles.prefaceBody}>
        This volume is meant to be wandered, not merely searched. Turn its leaves by drawing them aside with a finger;
        the tabs cut into the edge will carry you to any letter.
      </Text>
      <Text style={styles.prefaceBody}>
        The crimson ribbon keeps your place. Touch it to return; hold it to lay it upon the page before you.
      </Text>
      <Text style={styles.prefaceBody}>
        Should you seek a particular word, the glass beneath the book will find it. Words not yet printed here shall be
        fetched and bound into the Addenda at the back.
      </Text>
      <Text style={[styles.fleuron, { marginTop: 24 }]}>❦</Text>
      <Text style={styles.folio}>{number}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingTop: 22, paddingBottom: 34, paddingLeft: 34, paddingRight: 58 },
  center: { alignItems: 'center', justifyContent: 'center', paddingRight: 34 },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  guide: { fontFamily: F.caps, fontSize: 15, color: C.inkSoft, letterSpacing: 1 },
  rule: { height: StyleSheet.hairlineWidth * 2, backgroundColor: C.inkSoft, opacity: 0.5, marginTop: 6, marginBottom: 14 },
  addendaTitle: { fontFamily: F.italic, fontSize: 15, color: C.rubric, marginBottom: 10, textAlign: 'center' },
  initialBlock: { alignItems: 'center', marginBottom: 6 },
  initial: { fontFamily: F.caps, fontSize: 64, lineHeight: 70, color: C.rubric },
  fleuron: { fontFamily: F.body, fontSize: 20, color: C.rubric, textAlign: 'center' },
  entry: { marginBottom: 20 },
  headLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', marginBottom: 4 },
  headword: { fontFamily: F.body, fontSize: 27, color: C.ink, letterSpacing: 0.3 },
  say: { fontFamily: F.body, fontSize: 15, color: C.inkSoft },
  pos: { fontFamily: F.italic, fontSize: 16, color: C.inkSoft },
  sense: { fontFamily: F.body, fontSize: 17, lineHeight: 23, color: C.ink, marginTop: 2 },
  num: { fontFamily: F.caps, color: C.rubric },
  example: { fontFamily: F.italic, fontSize: 16, lineHeight: 22, color: C.inkSoft, marginTop: 4 },
  origin: { fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.inkFaint, marginTop: 6 },
  folio: { position: 'absolute', bottom: 12, left: 0, right: 24, textAlign: 'center', fontFamily: F.body, fontSize: 14, color: C.inkFaint },
  titleSmall: { fontFamily: F.italic, fontSize: 22, color: C.inkSoft },
  title: { fontFamily: F.caps, fontSize: 52, color: C.ink, letterSpacing: 2 },
  titleSub: { fontFamily: F.italic, fontSize: 19, color: C.rubric, marginTop: 6 },
  titleNote: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.inkSoft, textAlign: 'center' },
  titleImprint: { fontFamily: F.caps, fontSize: 16, color: C.inkSoft, marginTop: 40, letterSpacing: 4 },
  hint: { fontFamily: F.hand, fontSize: 20, color: C.inkFaint, position: 'absolute', bottom: 40 },
  prefaceTitle: { fontFamily: F.caps, fontSize: 28, color: C.ink, textAlign: 'center' },
  prefaceBody: { fontFamily: F.body, fontSize: 17, lineHeight: 25, color: C.ink, marginBottom: 14, textAlign: 'justify' },
});
