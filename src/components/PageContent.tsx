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
      <Text maxFontSizeMultiplier={1.25} style={styles.titleSmall}>The</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.25} style={styles.title}>Wordlore</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.25} style={styles.titleSub}>An Old School Dictionary</Text>
      <Text maxFontSizeMultiplier={1.25} style={[styles.fleuron, { marginVertical: 28 }]}>❦</Text>
      <Text maxFontSizeMultiplier={1.25} style={styles.titleNote}>Being a collection of words{'\n'}that carry their stories with them</Text>
      <Text maxFontSizeMultiplier={1.25} style={styles.titleImprint}>MMXXVI</Text>
      <Text maxFontSizeMultiplier={1.25} style={styles.hint}>draw the page aside to begin  →</Text>
    </View>
  );
}

function Colophon({ number }: { number: number }) {
  const { index } = useDictionary();
  return (
    <View style={[styles.page, styles.center]}>
      <Text maxFontSizeMultiplier={1.25} style={styles.prefaceTitle}>Colophon</Text>
      <Text maxFontSizeMultiplier={1.25} style={[styles.fleuron, { marginVertical: 16 }]}>❦</Text>
      <Text maxFontSizeMultiplier={1.25} style={styles.colophon}>
        This volume holds {index.words.length.toLocaleString('en')} words.{'\n\n'}
        Definitions and origins are drawn from Wiktionary, the free dictionary, by way of kaikki.org, and are shared
        under the Creative Commons Attribution-ShareAlike licence (CC BY-SA 4.0).{'\n\n'}
        Many definitions are drawn from Open English WordNet (CC BY 4.0).{'\n\n'}
        The choice of words follows the FrequencyWords lists of Hermit Dave (CC BY-SA 4.0).{'\n\n'}
        The sounds of turning leaves were recorded by Kenney Vleugels and given to the public domain (CC0).
      </Text>
      <Text maxFontSizeMultiplier={1.25} style={styles.folio}>{number}</Text>
    </View>
  );
}

const HOW_TO: [string, string][] = [
  ['Turn a page', 'draw it aside from the right edge, or tap near the right or left edge.'],
  ['Thumb index', 'tap a letter on the edge, then the next letters below (m, a, n…) to close in on a word.'],
  ['Ribbon', 'tap its tail to return to your place; long-press it to mark this page.'],
  ['Seek', 'type a word; suggestions follow every letter, and slips of spelling are forgiven.'],
  ['Reading glass', 'tap the glass at the lower right, drag it by its handle, and turn its brass knob for more power.'],
  ['Mystery Word', 'tap the wax seal: a new sealed word each day, guessed from its clues.'],
  ['Settings', 'page sounds, silent mode, gentle taps, the glass, and this tour again.'],
  ['Close the book', 'turn back past the title page, or choose it in Settings.'],
  ['❦', 'marks a word with a story worth stopping for.'],
  ['✧', 'marks a word of our own times: AI terms and the slang of now.'],
];

function Preface({ number }: { number: number }) {
  return (
    <View style={styles.page}>
      <Text maxFontSizeMultiplier={1.25} style={styles.prefaceTitle}>How to Use This Book</Text>
      <View style={styles.rule} />
      {HOW_TO.map(([what, how]) => (
        <Text key={what} style={styles.howTo}>
          <Text maxFontSizeMultiplier={1.25} style={styles.howToHead}>{what}: </Text>
          {how}
        </Text>
      ))}
      <Text maxFontSizeMultiplier={1.25} style={[styles.fleuron, { marginTop: 10 }]}>❦</Text>
      <Text maxFontSizeMultiplier={1.25} style={styles.folio}>{number}</Text>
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
  howTo: { fontFamily: F.text, fontSize: 14.5, lineHeight: 19.5, color: C.ink, marginBottom: 7 },
  howToHead: { fontFamily: F.textBold, color: C.rubric },
});
