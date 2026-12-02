import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Line } from 'react-native-svg';
import { useDictionary } from '../lib/context';
import { FRONT_PAGES } from '../lib/layout';
import { feelTick } from '../lib/settings';
import { snapScrew, startScrew, turnScrew } from '../lib/screw';
import { C, F } from '../theme';
import { DictPage } from './DictPage';
import { BookPage } from './PageContent';
import { Paper } from './Paper';


const BRASS = '#b08a3e';
const BRASS_DARK = '#5a4318';
const BRASS_LIGHT = '#ecd28c';
const WOOD = ['#2a160b', '#6b3d1f', '#8a5430', '#5a3119', '#24130a'] as const;

/**
 * An antique reading glass. Only its wooden handle can be grabbed: drag the handle and
 * the lens slides over the page. Every other touch, including on the lens itself, passes
 * through to the book, so pages turn exactly as they do without the glass.
 *
 * The knurled brass knob on the rim is a screw: circle a finger around it, clockwise for more
 * power, anticlockwise for less. The power reads in tenths as it turns (2.0×, 2.1×…), on the
 * knob and large in the lens, with a felt click at each tenth. While it turns, the
 * lens scales what it already shows; on release it settles on the step and sets the type again.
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
  const geo = geometryFor(radiusFor(width));
  const { R, KNOB } = geo;
  const styles = stylesFor(geo);
  const x = useSharedValue(width * 0.45); // lens centre, in page coordinates
  const y = useSharedValue(height * 0.4);
  const start = useSharedValue({ x: 0, y: 0 });
  const shown = useSharedValue(0);
  // `zoom` is the power the page is set at (crisp); `live` follows the knob as it turns
  const live = useSharedValue(zoom);
  const turned = useSharedValue(0); // the knob's own rotation, radians
  const lastAngle = useSharedValue(0);
  // Phones set the page again at the glass's power, which keeps type sharp. Browsers round small type
  // to the pixel grid, so a re-set page wraps differently from the one beneath and drifts out of
  // line; they redraw scaled text sharply anyway, so there the glass scales the page as it is.
  const base = RESET_TYPE ? zoom : 1;
  const [turning, setTurning] = useState<number | null>(null); // the step shown while the screw turns

  useEffect(() => {
    shown.set(withTiming(1, { duration: 260, easing: Easing.out(Easing.back(1.5)) }));
  }, [shown]);

  useEffect(() => {
    live.set(zoom);
  }, [zoom, live]);

  const detent = (z: number) => {
    setTurning(z);
    feelTick();
  };
  const settle = (z: number) => {
    setTurning(null);
    onZoom(z);
  };

  const screw = usePanGesture({
    minDistance: 0,
    hitSlop: 18,
    onBegin: (e) => {
      'worklet';
      const st = startScrew(live.get(), e.x, e.y, KNOB / 2);
      lastAngle.set(st.angle);
    },
    onUpdate: (e) => {
      'worklet';
      const before = live.get();
      const st = turnScrew({ power: before, angle: lastAngle.get(), turned: turned.get() }, e.x, e.y, KNOB / 2);
      lastAngle.set(st.angle);
      if (st.power === before) return;
      turned.set(st.turned);
      live.set(st.power);
      if (snapScrew(st.power) !== snapScrew(before)) scheduleOnRN(detent, snapScrew(st.power));
    },
    onFinalize: () => {
      'worklet';
      const snapped = snapScrew(live.get());
      live.set(withTiming(snapped, { duration: 120 }));
      scheduleOnRN(settle, snapped);
    },
  });

  const knob = useAnimatedStyle(() => ({ transform: [{ rotate: `${turned.get()}rad` }] }));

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
  // (between steps, the page set at `base` is scaled by live/base until the new setting is drawn)
  const view = useAnimatedStyle(() => ({
    transform: [{ translateX: R - x.get() * live.get() }, { translateY: R - y.get() * live.get() }, { scale: live.get() / base }],
  }));

  const dict = layout.pages[k - FRONT_PAGES];

  return (
    <Animated.View style={[styles.glass, glass]} pointerEvents="box-none">
      {/* iOS hit-tests a child against its un-rotated frame, so the grabbable area is an upright
          square over the handle's diagonal; the rotated handle inside is only drawn */}
      <GestureDetector gesture={drag}>
        <View style={styles.grab} collapsable={false}>
        <View style={styles.handle} pointerEvents="none">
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
        </View>
      </GestureDetector>

      <View style={styles.lens} pointerEvents="none">
        <Animated.View style={[styles.view, { width: width * base, height: height * base }, view]}>
          <Paper seed={k} />
          {dict ? (
            <DictPage page={dict} folio={k + 1} highlight={highlight} zoom={layout.scale * base} />
          ) : (
            <View style={[styles.scaled, { width, height, transform: [{ scale: base }] }]}>
              <BookPage k={k} />
            </View>
          )}
        </Animated.View>
        {/* old glass: a warm tint, darker toward the edge, and a window's reflection */}
        <View style={[StyleSheet.absoluteFill, styles.tint]} />
        <View style={styles.edge} />
        <View style={styles.glint} />
        {/* the power, large in the lens while the screw turns */}
        {turning !== null && (
          <Text allowFontScaling={false} style={styles.power}>
            {turning.toFixed(1)}×
          </Text>
        )}
      </View>

      <View style={styles.rimShadow} pointerEvents="none" />
      <View style={styles.rim} pointerEvents="none">
        <View style={styles.rimBevel} />
      </View>
      <View style={styles.rivet} pointerEvents="none" />
      <GestureDetector gesture={screw}>
        <View style={styles.knob} collapsable={false}>
          <LinearGradient colors={[BRASS_LIGHT, BRASS, BRASS_DARK]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
          {/* knurling that turns with the finger */}
          <Animated.View style={[StyleSheet.absoluteFill, knob]} pointerEvents="none">
            <Svg width={KNOB} height={KNOB}>
              <Circle cx={KNOB / 2} cy={KNOB / 2} r={KNOB / 2 - 1.5} stroke={BRASS_DARK} strokeWidth={1.5} fill="none" />
              {RIDGES.map((t) => (
                <Line
                  key={t}
                  x1={KNOB / 2 + Math.cos(t) * (KNOB / 2 - 2)}
                  y1={KNOB / 2 + Math.sin(t) * (KNOB / 2 - 2)}
                  x2={KNOB / 2 + Math.cos(t) * (KNOB / 2 - 7)}
                  y2={KNOB / 2 + Math.sin(t) * (KNOB / 2 - 7)}
                  stroke={BRASS_DARK}
                  strokeWidth={1.4}
                />
              ))}
              <Line x1={KNOB / 2} y1={4} x2={KNOB / 2} y2={11} stroke="#2a1a08" strokeWidth={2.4} strokeLinecap="round" />
            </Svg>
          </Animated.View>
          <Text allowFontScaling={false} style={styles.knobText} pointerEvents="none">
            {(turning ?? zoom).toFixed(1)}×
          </Text>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const RESET_TYPE = Platform.OS !== 'web';
const X0 = { x: 0, y: 0 };
const X1 = { x: 1, y: 0 };
const RIDGES = Array.from({ length: 20 }, (_, i) => (i / 20) * 2 * Math.PI);

/** Lens radius for a page this wide: about a quarter of the page, within reason. */
const radiusFor = (pageWidth: number) => Math.round(Math.min(130, Math.max(66, pageWidth * 0.23)));

/** Every measurement of the glass, scaled from the 82pt lens it was drawn at. */
function geometryFor(R: number) {
  const g = R / 82;
  const RIM = 9 * g;
  const GRIP = 66 * g;
  const KNOB = Math.max(40, 46 * g); // never too small to turn
  const HANDLE = (12 + 7 + 7) * g + GRIP;
  const EDGE = R + (R + RIM) * Math.SQRT1_2; // where the rim meets a 45° line from the centre
  return {
    R,
    g,
    RIM,
    GRIP,
    KNOB,
    HANDLE,
    EDGE,
    KNOB_AT: { x: R + (R + RIM / 2) * Math.SQRT1_2, y: R - (R + RIM / 2) * Math.SQRT1_2 },
    // big enough to contain the hanging handle (iOS only delivers touches inside a parent's box);
    // the empty area is box-none, so it never blocks the page
    BOX: EDGE + HANDLE * Math.SQRT1_2 + 24 * g,
    GRAB_AT: EDGE - 16 * g, // the grab square starts just inside the rim...
    GRAB: HANDLE * Math.SQRT1_2 + 34 * g, // ...and reaches past the end cap
  };
}
type Geometry = ReturnType<typeof geometryFor>;

const styleCache = new Map<number, ReturnType<typeof makeStyles>>();
function stylesFor(geo: Geometry) {
  let st = styleCache.get(geo.R);
  if (!st) styleCache.set(geo.R, (st = makeStyles(geo)));
  return st;
}

function makeStyles({ R, g, RIM, GRIP, KNOB, HANDLE, EDGE, KNOB_AT, BOX, GRAB_AT, GRAB }: Geometry) {
  const ring = (r: number) => ({ position: 'absolute' as const, left: R - r, top: R - r, width: r * 2, height: r * 2, borderRadius: r });
  return StyleSheet.create({
    glass: { position: 'absolute', left: 0, top: 0, width: BOX, height: BOX },
    lens: { ...ring(R), overflow: 'hidden', backgroundColor: C.paper },
    view: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
    scaled: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
    tint: { backgroundColor: 'rgba(255,236,190,0.07)' },
    edge: { ...ring(R), left: 0, top: 0, borderWidth: 12 * g, borderColor: 'rgba(70,45,15,0.13)' },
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
      shadowRadius: 9 * g,
      shadowOffset: { width: 4 * g, height: 7 * g },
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
      left: EDGE - 4 * g,
      top: EDGE - 4 * g,
      width: 8 * g,
      height: 8 * g,
      borderRadius: 4 * g,
      backgroundColor: BRASS_LIGHT,
      borderWidth: 1,
      borderColor: BRASS_DARK,
    },
    // upright touch area covering the handle's whole diagonal
    grab: { position: 'absolute', left: GRAB_AT, top: GRAB_AT, width: GRAB, height: GRAB },
    // the handle hangs from the rim at 45°, down and to the right (positions are within `grab`)
    handle: {
      position: 'absolute',
      left: EDGE - 11 * g - GRAB_AT,
      top: EDGE - GRAB_AT,
      width: 22 * g,
      height: HANDLE,
      alignItems: 'center',
      transformOrigin: 'top center',
      transform: [{ rotate: '-45deg' }],
      shadowColor: '#000',
      shadowOpacity: 0.5,
      shadowRadius: 5 * g,
      shadowOffset: { width: 3 * g, height: 5 * g },
    },
    // knurled power knob on the rim, up and to the right
    knob: {
      position: 'absolute',
      left: KNOB_AT.x - KNOB / 2,
      top: Math.max(0, KNOB_AT.y - KNOB / 2), // inside the glass's box, or iOS won't deliver the touch
      width: KNOB,
      height: KNOB,
      borderRadius: KNOB / 2,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOpacity: 0.4,
      shadowRadius: 3,
      shadowOffset: { width: 1, height: 2 },
      alignItems: 'center',
      justifyContent: 'center',
    },
    power: {
      position: 'absolute',
      top: R * 0.18,
      alignSelf: 'center',
      fontFamily: F.caps,
      fontSize: 20 * Math.max(1, g),
      color: 'rgba(60,35,10,0.78)',
      textShadowColor: 'rgba(255,245,220,0.9)',
      textShadowRadius: 4,
    },
    knobText: { fontFamily: F.caps, fontSize: 11 * Math.max(1, g), color: '#2a1a08', marginTop: 6 * g },
    collar: { width: 16 * g, height: 12 * g, borderRadius: 3 * g, overflow: 'hidden' },
    neck: { width: 9 * g, height: 7 * g, overflow: 'hidden' },
    grip: { width: 22 * g, height: GRIP, borderRadius: 11 * g, overflow: 'hidden' },
    groove: { position: 'absolute', left: 0, right: 0, height: 1.5 * g, backgroundColor: 'rgba(15,6,2,0.55)' },
    cap: { width: 18 * g, height: 7 * g, borderBottomLeftRadius: 6 * g, borderBottomRightRadius: 6 * g, overflow: 'hidden' },
  });
}
