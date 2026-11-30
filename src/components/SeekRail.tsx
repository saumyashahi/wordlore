import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F } from '../theme';

/**
 * Thumbing toward a word one letter at a time: m → ma → man. Shows the letters
 * typed so far and only the letters that can come next in this dictionary.
 */
export function SeekRail({
  trail,
  letters,
  count,
  onLetter,
  onBack,
  onClose,
}: {
  trail: string;
  letters: string[];
  count: number;
  onLetter: (c: string) => void;
  onBack: () => void;
  onClose: () => void;
}) {
  return (
    <View style={styles.rail}>
      <View style={styles.header}>
        <Text allowFontScaling={false} style={styles.seeking}>seeking</Text>
        <Text allowFontScaling={false} style={styles.trail}>{trail}</Text>
        <Text allowFontScaling={false} style={styles.count}>
          {count === 1 ? 'one word' : `${count.toLocaleString('en')} words`}
        </Text>
        <Pressable onPress={onBack} hitSlop={10} style={styles.icon}>
          <Text allowFontScaling={false} style={styles.iconText}>⌫</Text>
        </Pressable>
        <Pressable onPress={onClose} hitSlop={10} style={styles.icon}>
          <Text allowFontScaling={false} style={styles.iconText}>✕</Text>
        </Pressable>
      </View>
      <View style={styles.letters}>
        {letters.map((c) => (
          <Pressable key={c} onPress={() => onLetter(c)} style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]} hitSlop={2}>
            <Text allowFontScaling={false} style={styles.tileText}>{c}</Text>
          </Pressable>
        ))}
        {letters.length === 0 && <Text style={styles.done}>that is as far as this word goes</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { flex: 1, paddingHorizontal: 12, paddingTop: 2 },
  header: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 2 },
  seeking: { fontFamily: F.italic, fontSize: 15, color: C.goldDim },
  trail: { fontFamily: F.hand, fontSize: 28, lineHeight: 30, color: C.gold, letterSpacing: 2 },
  count: { flex: 1, fontFamily: F.italic, fontSize: 13, color: C.goldDim },
  icon: { paddingHorizontal: 6 },
  iconText: { fontSize: 18, color: C.gold },
  letters: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  tile: {
    width: 23,
    height: 24,
    borderRadius: 4,
    backgroundColor: C.leather,
    borderWidth: 1,
    borderColor: C.goldDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tilePressed: { backgroundColor: C.rubric },
  tileText: { fontFamily: F.caps, fontSize: 13, lineHeight: 15, color: C.gold },
  done: { fontFamily: F.italic, fontSize: 14, color: C.goldDim },
});
