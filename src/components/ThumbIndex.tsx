import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F } from '../theme';

export const TAB_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Half-moon notches cut into the fore-edge, one per letter. Tapping one starts a seek. */
export const ThumbIndex = memo(function ThumbIndex({ height, onTab }: { height: number; onTab: (letter: string) => void }) {
  const tabH = Math.min(30, (height - 12) / TAB_LETTERS.length);
  return (
    <View style={[styles.strip, { height }]} pointerEvents="box-none">
      {TAB_LETTERS.map((l) => (
        <Pressable key={l} onPress={() => onTab(l)} hitSlop={{ left: 10, right: 8, top: 1, bottom: 1 }} style={[styles.tab, { height: tabH - 2 }]}>
          <Text allowFontScaling={false} style={styles.letters}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  strip: { position: 'absolute', right: -6, top: 0, width: 26, justifyContent: 'center', gap: 2 },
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
  letters: { fontFamily: F.caps, fontSize: 12, lineHeight: 14, color: C.gold },
});
