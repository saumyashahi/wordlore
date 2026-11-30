import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import { useDictionary } from '../lib/context';
import { FRONT_PAGES } from '../lib/layout';
import { GLASS_POWERS } from '../lib/settings';
import { C, F } from '../theme';
import { DictPage } from './DictPage';
import { BookPage } from './PageContent';
import { Paper } from './Paper';

const R = 82; // lens radius
const RIM = 9;

const BRASS = '#b08a3e';
const BRASS_DARK = '#5a4318';
const BRASS_LIGHT = '#ecd28c';
const WOOD = ['#2a160b', '#6b3d1f', '#8a5430', '#5a3119', '#24130a'] as const;

/**
 * An antique reading glass. Only its wooden handle can be grabbed: drag the handle and
 * the lens slides over the page. Every other touch, including on the lens itself, passes
 * through to the book, so pages turn exactly as they do without the glass.
 *
 * The brass knob on the rim steps through the glass's powers (1.5× to 3×).
 *
 * The lens doesn't stretch a picture of the page: it sets the same page again at the
 * glass's power and shows the part beneath its centre, so the magnified type is as crisp as the
 * original. Dragging moves only transforms on the UI thread; nothing re-renders.
 */
export function ReadingGlass({
  k,
  width,
  height,
  highlight,
  zoom,
  onZoom,
}: {
  k: number;
  width: number;
  height: number;
  highlight?: string;
  zoom: number;
  onZoom: (zoom: number) => void;
}) {
  const { layout } = useDictionary();
  const x = useSharedValue(width * 0.45); // lens centre, in page coordinates
  const y = useSharedValue(height * 0.4);
  const start = useSharedValue({ x: 0, y: 0 });
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.set(withTiming(1, { duration: 260, easing: Easing.out(Easing.back(1.5)) }));
  }, [shown]);

  const drag = usePanGesture({
    minDistance: 0,
    hitSlop: 14,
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
    transform: [{ translateX: R - x.get() * zoom }, { translateY: R - y.get() * zoom }],
  }));

  const dict = layout.pages[k - FRONT_PAGES];

  return (
    <Animated.View style={[styles.glass, glass]} pointerEvents="box-none">
      <GestureDetector gesture={drag}>
        <View style={styles.handle}>
          <View style={styles.collar}>
            <LinearGradient colors={[BRASS_DARK, BRASS_LIGHT, BRASS, BRASS_DARK]} locations={[0, 0.35, 0.65, 1]} start={X0} end={X1} style={StyleSheet.absoluteFill} />
          </View>
          <View style={styles.neck}>
            <LinearGradient colors={[BRASS_DARK, BRASS_LIGHT, BRASS_DARK]} start={X0} end={X1} style={StyleSheet.absoluteFill} />
          </View>
          <View style={styles.grip}>
            {/* turned wood: dark at the sides, lit down the middle */}
            <LinearGradient colors={WOOD} locations={[0, 0.3, 0.5, 0.72, 1]} start={X0} end={X1} style={StyleSheet.absoluteFill} />
            {[0.22, 0.3, 0.7, 0.78].map((t) => (
              <View key={t} style={[styles.groove, { top: `${t * 100}%` }]} />
            ))}
          </View>
          <View style={styles.cap}>
            <LinearGradient colors={[BRASS_DARK, BRASS_LIGHT, BRASS, BRASS_DARK]} locations={[0, 0.35, 0.65, 1]} start={X0} end={X1} style={StyleSheet.absoluteFill} />
          </View>
        </View>
      </GestureDetector>

      <View style={styles.lens} pointerEvents="none">
        <Animated.View style={[styles.view, { width: width * zoom, height: height * zoom }, view]}>
          <Paper seed={k} />
          {dict ? (
            <DictPage page={dict} folio={k + 1} highlight={highlight} zoom={zoom} />
          ) : (
            <View style={[styles.scaled, { width, height, transform: [{ scale: zoom }] }]}>
              <BookPage k={k} />
            </View>
          )}
        </Animated.View>
        {/* old glass: a warm tint, darker toward the edge, and a window's reflection */}
        <View style={[StyleSheet.absoluteFill, styles.tint]} />
        <View style={styles.edge} />
        <View style={styles.glint} />
      </View>

      <View style={styles.rimShadow} pointerEvents="none" />
      <View style={styles.rim} pointerEvents="none">
        <View style={styles.rimBevel} />
      </View>
      <View style={styles.rivet} pointerEvents="none" />
      <Pressable
        style={styles.knob}
        hitSlop={12}
        onPress={() => onZoom(GLASS_POWERS[(GLASS_POWERS.indexOf(zoom) + 1) % GLASS_POWERS.length])}
      >
        <LinearGradient colors={[BRASS_LIGHT, BRASS, BRASS_DARK]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
        <Text style={styles.knobText}>{zoom}×</Text>
      </Pressable>
    </Animated.View>
  );
}

const X0 = { x: 0, y: 0 };
const X1 = { x: 1, y: 0 };
const EDGE = R + (R + RIM) * Math.SQRT1_2; // where the rim meets a 45° line from the centre
const GRIP = 66;
const KNOB_AT = { x: R + (R + RIM / 2) * Math.SQRT1_2, y: R - (R + RIM / 2) * Math.SQRT1_2 };
const HANDLE = 12 + 7 + GRIP + 7;
// big enough to contain the hanging handle (iOS only delivers touches inside a parent's box);
// the empty area is box-none, so it never blocks the page
const BOX = EDGE + HANDLE * Math.SQRT1_2 + 24;

const ring = (r: number) => ({ position: 'absolute' as const, left: R - r, top: R - r, width: r * 2, height: r * 2, borderRadius: r });

const styles = StyleSheet.create({
  glass: { position: 'absolute', left: 0, top: 0, width: BOX, height: BOX },
  lens: { ...ring(R), overflow: 'hidden', backgroundColor: C.paper },
  view: { position: 'absolute', left: 0, top: 0 },
  scaled: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
  tint: { backgroundColor: 'rgba(255,236,190,0.07)' },
  edge: { ...ring(R), left: 0, top: 0, borderWidth: 12, borderColor: 'rgba(70,45,15,0.13)' },
  glint: {
    position: 'absolute',
    left: R * 0.28,
    top: R * 0.2,
    width: R * 0.55,
    height: R * 0.22,
    borderRadius: R,
    backgroundColor: 'rgba(255,255,250,0.22)',
    transform: [{ rotate: '-35deg' }],
  },
  rimShadow: {
    ...ring(R + RIM),
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 9,
    shadowOffset: { width: 4, height: 7 },
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.01)',
  },
  rim: { ...ring(R + RIM), borderWidth: RIM, borderColor: BRASS, alignItems: 'center', justifyContent: 'center' },
  rimBevel: {
    width: (R + 2) * 2,
    height: (R + 2) * 2,
    borderRadius: R + 2,
    borderWidth: 1.5,
    borderTopColor: BRASS_DARK,
    borderLeftColor: BRASS_DARK,
    borderBottomColor: BRASS_LIGHT,
    borderRightColor: BRASS_LIGHT,
  },
  rivet: {
    position: 'absolute',
    left: EDGE - 4,
    top: EDGE - 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: BRASS_LIGHT,
    borderWidth: 1,
    borderColor: BRASS_DARK,
  },
  // the handle hangs from the rim at 45°, down and to the right
  handle: {
    position: 'absolute',
    left: EDGE - 11,
    top: EDGE,
    width: 22,
    height: HANDLE,
    alignItems: 'center',
    transformOrigin: 'top center',
    transform: [{ rotate: '-45deg' }],
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 5,
    shadowOffset: { width: 3, height: 5 },
  },
  // knurled power knob on the rim, up and to the right
  knob: {
    position: 'absolute',
    left: KNOB_AT.x - 17,
    top: KNOB_AT.y - 17,
    width: 34,
    height: 34,
    borderRadius: 17,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: BRASS_DARK,
    borderStyle: 'dotted',
    alignItems: 'center',
    justifyContent: 'center',
  },
  knobText: { fontFamily: F.caps, fontSize: 11, color: '#2a1a08' },
  collar: { width: 16, height: 12, borderRadius: 3, overflow: 'hidden' },
  neck: { width: 9, height: 7, overflow: 'hidden' },
  grip: { width: 22, height: GRIP, borderRadius: 11, overflow: 'hidden' },
  groove: { position: 'absolute', left: 0, right: 0, height: 1.5, backgroundColor: 'rgba(15,6,2,0.55)' },
  cap: { width: 18, height: 7, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, overflow: 'hidden' },
});
