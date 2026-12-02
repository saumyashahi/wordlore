import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Polygon } from 'react-native-svg';
import { C } from '../theme';

const W = 16;
const TAIL = 52; // long enough to find at a glance when it hangs below the book

/**
 * The silk bookmark, bound in at the spine as in a real book. On its own page it lies down
 * the gutter, in the inner margin, where it covers no text; elsewhere only its forked tail
 * hangs out beneath the book. Only the tail answers touches (tap: return to the marked page,
 * long-press: mark this page), so the part lying on the page never gets in the way of reading
 * or of tapping the page's edge to turn back.
 */
export function Ribbon({
  bookHeight,
  left,
  page,
  onPage,
  onPress,
  onLongPress,
}: {
  bookHeight: number;
  left: number;
  page: number; // the page open now: the tail sways a little each time a leaf lands
  onPage: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const length = useSharedValue(onPage ? bookHeight + TAIL : TAIL);
  useEffect(() => {
    length.set(withTiming(onPage ? bookHeight + TAIL : TAIL, { duration: 420, easing: Easing.out(Easing.quad) }));
  }, [onPage, bookHeight, length]);

  // a hanging ribbon stirs when the book moves: a small swing from the spine, then still
  const sway = useSharedValue(0);
  useEffect(() => {
    if (onPage) return;
    sway.set(
      withSequence(
        withTiming(7, { duration: 140, easing: Easing.out(Easing.quad) }),
        withTiming(-4, { duration: 220, easing: Easing.inOut(Easing.quad) }),
        withTiming(2, { duration: 200, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 260, easing: Easing.out(Easing.quad) }),
      ),
    );
  }, [page, onPage, sway]);

  const style = useAnimatedStyle(() => ({
    height: length.get(),
    top: bookHeight + TAIL - length.get(),
    transform: [{ rotate: `${sway.get()}deg` }],
  }));

  return (
    <Animated.View style={[styles.ribbon, { left }, style]} pointerEvents="box-none">
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <LinearGradient
          colors={[C.ribbonDark, C.ribbon, '#c2343b', C.ribbon, C.ribbonDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.fill}
        />
        <Svg width={W} height={8} style={styles.notch}>
          <Polygon points={`0,8 ${W / 2},0 ${W},8`} fill={C.desk} />
        </Svg>
      </View>
      <Pressable onPress={onPress} onLongPress={onLongPress} delayLongPress={450} style={styles.tail} hitSlop={10} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ribbon: { position: 'absolute', width: W, transformOrigin: 'top center', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 1.5, shadowOffset: { width: 1, height: 1 } },
  fill: { flex: 1 },
  notch: { position: 'absolute', bottom: 0, left: 0 },
  tail: { position: 'absolute', left: 0, right: 0, bottom: 0, height: TAIL },
});
