import { StyleSheet, Text, View } from 'react-native';
import { useDictionary } from '../lib/context';
import { FRONT_PAGES } from '../lib/layout';
import { C, F } from '../theme';
import { DictPage } from './DictPage';

/** Renders book page k: front matter, a dictionary page, or the colophon at the back. */
export function BookPage({ k, highlight }: { k: number; highlight?: string }) {
  const { layout } = useDictionary();
  if (k === 0) return <TitlePage />;
  if (k === 1) return <Preface number={k + 1} />;
  const page = layout.pages[k - FRONT_PAGES];
  if (page) return <DictPage page={page} folio={k + 1} highlight={highlight} />;
  return <Colophon number={k + 1} />;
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

function Colophon({ number }: { number: number }) {
  const { index } = useDictionary();
  return (
    <View style={[styles.page, styles.center]}>
      <Text style={styles.prefaceTitle}>Colophon</Text>
      <Text style={[styles.fleuron, { marginVertical: 16 }]}>❦</Text>
      <Text style={styles.colophon}>
        This volume holds {index.words.length.toLocaleString('en')} words.{'\n\n'}
        Definitions and origins are drawn from Wiktionary, the free dictionary, by way of kaikki.org, and are shared
        under the Creative Commons Attribution-ShareAlike licence (CC BY-SA 4.0).{'\n\n'}
        The choice of words follows the FrequencyWords lists of Hermit Dave (CC BY-SA 4.0).{'\n\n'}
        The sounds of turning leaves were recorded by Kenney Vleugels and given to the public domain (CC0).
      </Text>
      <Text style={styles.folio}>{number}</Text>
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
        Should you seek a particular word, the glass beneath the book will find it. Words marked with a ❦ carry
        stories worth stopping for.
      </Text>
      <Text style={[styles.fleuron, { marginTop: 24 }]}>❦</Text>
      <Text style={styles.folio}>{number}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingTop: 22, paddingBottom: 34, paddingLeft: 34, paddingRight: 58 },
  center: { alignItems: 'center', justifyContent: 'center', paddingRight: 34 },
  rule: { height: StyleSheet.hairlineWidth * 2, backgroundColor: C.inkSoft, opacity: 0.5, marginTop: 6, marginBottom: 14 },
  fleuron: { fontFamily: F.body, fontSize: 20, color: C.rubric, textAlign: 'center' },
  folio: { position: 'absolute', bottom: 12, left: 0, right: 24, textAlign: 'center', fontFamily: F.body, fontSize: 14, color: C.inkFaint },
  titleSmall: { fontFamily: F.italic, fontSize: 22, color: C.inkSoft },
  title: { fontFamily: F.caps, fontSize: 52, color: C.ink, letterSpacing: 2 },
  titleSub: { fontFamily: F.italic, fontSize: 19, color: C.rubric, marginTop: 6 },
  titleNote: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.inkSoft, textAlign: 'center' },
  titleImprint: { fontFamily: F.caps, fontSize: 16, color: C.inkSoft, marginTop: 40, letterSpacing: 4 },
  hint: { fontFamily: F.hand, fontSize: 20, color: C.inkFaint, position: 'absolute', bottom: 40 },
  prefaceTitle: { fontFamily: F.caps, fontSize: 28, color: C.ink, textAlign: 'center' },
  colophon: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.inkSoft, textAlign: 'center' },
  prefaceBody: { fontFamily: F.body, fontSize: 17, lineHeight: 25, color: C.ink, marginBottom: 14, textAlign: 'justify' },
});
