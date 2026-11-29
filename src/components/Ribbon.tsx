import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Polygon } from 'react-native-svg';
import { C } from '../theme';

const W = 16;
const TAIL = 38;

/**
 * The silk bookmark. On its own page it lies the full length of the leaf;
 * elsewhere only the forked tail hangs out beneath the book.
 */
export function Ribbon({
  bookHeight,
  right,
  onPage,
  onPress,
  onLongPress,
}: {
  bookHeight: number;
  right: number;
  onPage: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const length = useSharedValue(onPage ? bookHeight + TAIL : TAIL);
  useEffect(() => {
    length.set(withTiming(onPage ? bookHeight + TAIL : TAIL, { duration: 420, easing: Easing.out(Easing.quad) }));
  }, [onPage, bookHeight, length]);

  const style = useAnimatedStyle(() => ({ height: length.get(), top: bookHeight + TAIL - length.get() }));

  return (
    <Animated.View style={[styles.ribbon, { right }, style]}>
      <Pressable onPress={onPress} onLongPress={onLongPress} delayLongPress={450} style={styles.fill} hitSlop={10}>
        <LinearGradient
          colors={[C.ribbonDark, C.ribbon, '#c2343b', C.ribbon, C.ribbonDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.fill}
        />
        <Svg width={W} height={8} style={styles.notch}>
          <Polygon points={`0,8 ${W / 2},0 ${W},8`} fill={C.desk} />
        </Svg>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ribbon: { position: 'absolute', width: W, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 2, shadowOffset: { width: 1, height: 1 } },
  fill: { flex: 1 },
  notch: { position: 'absolute', bottom: 0, left: 0 },
});
