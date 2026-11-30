import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import { useDictionary } from '../lib/context';
import { FRONT_PAGES } from '../lib/layout';
import { C } from '../theme';
import { DictPage } from './DictPage';
import { BookPage } from './PageContent';
import { Paper } from './Paper';

const R = 82; // lens radius
const ZOOM = 2.1;
const RIM = 7;

/**
 * A brass reading glass to slide over the page. The lens doesn't stretch a picture
 * of the page: it sets the same page again at ZOOM size and shows the part beneath it,
 * so the magnified type is as crisp as the original.
 */
export function ReadingGlass({
  k,
  width,
  height,
  highlight,
}: {
  k: number;
  width: number;
  height: number;
  highlight?: string;
}) {
  const { layout } = useDictionary();
  const x = useSharedValue(width / 2);
  const y = useSharedValue(height * 0.38);
  const start = useSharedValue({ x: 0, y: 0 });
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.set(withTiming(1, { duration: 260, easing: Easing.out(Easing.back(1.6)) }));
  }, [shown]);

  const drag = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      start.set({ x: x.get(), y: y.get() });
    },
    onUpdate: (e) => {
      'worklet';
      x.set(Math.min(width, Math.max(0, start.get().x + e.translationX)));
      y.set(Math.min(height, Math.max(0, start.get().y + e.translationY)));
    },
  });

  const glass = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: x.get() - R }, { translateY: y.get() - R }, { scale: 0.6 + 0.4 * shown.get() }],
  }));
  // the enlarged page, slid so the point under the lens centre sits at the centre
  const view = useAnimatedStyle(() => ({
    transform: [{ translateX: R - x.get() * ZOOM }, { translateY: R - y.get() * ZOOM }],
  }));

  const dict = layout.pages[k - FRONT_PAGES];

  return (
    <GestureDetector gesture={drag}>
      <Animated.View style={[styles.glass, glass]}>
        <View style={styles.handle} />
        <View style={styles.lens}>
          <Animated.View style={[styles.view, { width: width * ZOOM, height: height * ZOOM }, view]}>
            <Paper seed={k} />
            {dict ? (
              <DictPage page={dict} folio={k + 1} highlight={highlight} zoom={ZOOM} />
            ) : (
              <View style={[styles.scaled, { width, height, transform: [{ scale: ZOOM }] }]}>
                <BookPage k={k} />
              </View>
            )}
          </Animated.View>
          {/* curved glass: a soft highlight and a darker edge */}
          <LinearGradient
            colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)', 'rgba(60,40,20,0.18)']}
            locations={[0, 0.45, 1]}
            start={{ x: 0.15, y: 0.1 }}
            end={{ x: 0.85, y: 0.95 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        </View>
        <View style={styles.rim} pointerEvents="none" />
      </Animated.View>
    </GestureDetector>
  );
}

const D = R * 2;
const EDGE = R + R * Math.SQRT1_2; // where the rim meets a 45° line from the centre
const HANDLE = 84;
const BOX = EDGE + HANDLE * Math.SQRT1_2 + 12; // big enough that the handle can be grabbed too

const styles = StyleSheet.create({
  glass: { position: 'absolute', left: 0, top: 0, width: BOX, height: BOX },
  lens: { width: D, height: D, borderRadius: R, overflow: 'hidden', backgroundColor: C.paper },
  view: { position: 'absolute', left: 0, top: 0 },
  scaled: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
  rim: {
    position: 'absolute',
    left: -RIM,
    top: -RIM,
    width: D + RIM * 2,
    height: D + RIM * 2,
    borderRadius: R + RIM,
    borderWidth: RIM,
    borderColor: '#a9853a',
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 3, height: 5 },
  },
  handle: {
    position: 'absolute',
    width: 20,
    height: HANDLE,
    borderRadius: 10,
    backgroundColor: '#3a2112',
    borderWidth: 2,
    borderColor: '#a9853a',
    left: EDGE - 10,
    top: EDGE - 4,
    transform: [{ rotate: '-45deg' }],
    transformOrigin: 'top center',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 5,
    shadowOffset: { width: 2, height: 4 },
  },
});
