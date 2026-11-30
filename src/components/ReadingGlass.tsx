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

const LIFT = R + 28; // the lens floats this far above the fingertip, so the finger never hides the text

/**
 * A brass reading glass that follows the finger. Touch anywhere on the page and the
 * lens shows what is under your fingertip, floating just above it (or just below, near
 * the top edge). The lens doesn't stretch a picture of the page: it sets the same page
 * again at ZOOM size, so the magnified type is as crisp as the original. Everything
 * moves on the UI thread; nothing re-renders while you drag.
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
  // the point being magnified (under the finger)
  const fx = useSharedValue(width / 2);
  const fy = useSharedValue(height * 0.45);
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.set(withTiming(1, { duration: 240, easing: Easing.out(Easing.back(1.6)) }));
  }, [shown]);

  const follow = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      // glide to where the finger lands, then track it exactly
      fx.set(withTiming(Math.min(width, Math.max(0, e.x)), { duration: 90 }));
      fy.set(withTiming(Math.min(height, Math.max(0, e.y)), { duration: 90 }));
    },
    onUpdate: (e) => {
      'worklet';
      fx.set(Math.min(width, Math.max(0, e.x)));
      fy.set(Math.min(height, Math.max(0, e.y)));
    },
  });

  const glass = useAnimatedStyle(() => {
    const ly = fy.get() - LIFT < R * 0.4 ? fy.get() + LIFT : fy.get() - LIFT; // flip below near the top
    return {
      opacity: shown.get(),
      transform: [{ translateX: fx.get() - R }, { translateY: ly - R }, { scale: 0.6 + 0.4 * shown.get() }],
    };
  });
  // the enlarged page, slid so the point under the finger sits at the lens centre
  const view = useAnimatedStyle(() => ({
    transform: [{ translateX: R - fx.get() * ZOOM }, { translateY: R - fy.get() * ZOOM }],
  }));

  const dict = layout.pages[k - FRONT_PAGES];

  return (
    <GestureDetector gesture={follow}>
      <View style={[styles.surface, { width, height }]}>
        <Animated.View style={[styles.glass, glass]} pointerEvents="none">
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
            />
          </View>
          <View style={styles.rim} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const D = R * 2;
const EDGE = R + R * Math.SQRT1_2; // where the rim meets a 45° line from the centre
const HANDLE = 84;
const BOX = EDGE + HANDLE * Math.SQRT1_2 + 12;

const styles = StyleSheet.create({
  surface: { position: 'absolute', left: 0, top: 0 },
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
