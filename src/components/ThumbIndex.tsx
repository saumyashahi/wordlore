import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F } from '../theme';

export const TAB_GROUPS = ['AB', 'CD', 'EF', 'GH', 'IJ', 'KL', 'MN', 'OP', 'QR', 'ST', 'UV', 'WX', 'YZ'];

/** Half-moon notches cut into the fore-edge, one per pair of letters. */
export function ThumbIndex({ height, onTab }: { height: number; onTab: (group: string) => void }) {
  const tabH = Math.min(46, (height - 40) / TAB_GROUPS.length);
  return (
    <View style={[styles.strip, { height }]} pointerEvents="box-none">
      {TAB_GROUPS.map((g) => (
        <Pressable key={g} onPress={() => onTab(g)} hitSlop={{ left: 8, right: 8 }} style={[styles.tab, { height: tabH - 3 }]}>
          <Text style={styles.letters}>{g[0]}</Text>
          <Text style={styles.letters}>{g[1]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { position: 'absolute', right: -6, top: 0, width: 30, justifyContent: 'center', gap: 3 },
  tab: {
    backgroundColor: C.leather,
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: C.goldDim,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 2,
    shadowOffset: { width: -1, height: 1 },
  },
  letters: { fontFamily: F.caps, fontSize: 11, lineHeight: 12, color: C.gold },
});
