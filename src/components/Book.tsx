import { useCallback, useImperativeHandle, useLayoutEffect, useMemo, useState, type ReactNode, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { play } from '../lib/sound';
import { C } from '../theme';
import { Paper } from './Paper';
import { BookPage } from './PageContent';

export type BookHandle = { goTo: (page: number) => void };

type Props = {
  ref?: Ref<BookHandle>;
  count: number;
  initialPage: number;
  width: number;
  height: number;
  highlight?: { word: string; page: number } | null;
  onSettle?: (page: number) => void;
};

const WINDOW = 2; // pages mounted on each side of the current one
const RIFFLE_LEAVES = 6; // blank leaves that fly past when jumping far
const TAP_TILT = -0.14; // how far up the bottom corner lifts on a tapped turn (fraction of height)

/**
 * A stack of leaves hinged at the spine. One shared value, `pos`, says how far
 * through the book we are: leaf k is flat while pos <= k, gone at pos >= k + 1,
 * and folding over in between. `lift` and `corner` shape the fold so it follows
 * the finger, the way a page corner does when you peel it back.
 */
export function Book({ ref, count, initialPage, width, height, highlight, onSettle }: Props) {
  const last = count - 1;
  const pos = useSharedValue(initialPage);
  const base = useSharedValue(initialPage);
  const lift = useSharedValue(height * TAP_TILT);
  const corner = useSharedValue(height);
  const [index, setIndex] = useState(initialPage);
  const [riffle, setRiffle] = useState<{ from: number; to: number; key: number } | null>(null);

  const settle = useCallback(
    (page: number) => {
      setIndex(page);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onSettle?.(page);
    },
    [onSettle],
  );

  const turnTo = useCallback(
    (target: number) => {
      corner.set(height);
      lift.set(height * TAP_TILT);
      play('flip');
      pos.set(
        withTiming(target, { duration: 560, easing: Easing.inOut(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(settle, target);
        }),
      );
    },
    [corner, height, lift, pos, settle],
  );

  const goTo = useCallback(
    (target: number) => {
      const to = Math.max(0, Math.min(last, target));
      const from = Math.round(pos.get());
      if (to === from) return settle(to);
      if (Math.abs(to - from) === 1) return turnTo(to);
      // far jump: the sound starts now; the book moves under a riffle of blank leaves
      play('riffle');
      setRiffle({ from, to, key: Date.now() });
      setIndex(to);
    },
    [last, pos, settle, turnTo],
  );

  useImperativeHandle(ref, () => ({ goTo }), [goTo]);

  // move the book under the riffle layer before the frame paints
  useLayoutEffect(() => {
    if (riffle) {
      cancelAnimation(pos);
      pos.set(riffle.to);
    }
  }, [riffle, pos]);

  const endRiffle = useCallback(() => {
    setRiffle(null);
    settle(Math.round(pos.get()));
  }, [pos, settle]);

  const flipSound = useCallback(() => play('flip'), []);
  const step = useCallback((dir: number) => goTo(Math.round(pos.get()) + dir), [goTo, pos]);

  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    onBegin: (e) => {
      'worklet';
      cancelAnimation(pos);
      base.set(pos.get());
      corner.set(e.y < height * 0.4 ? 0 : height);
    },
    onActivate: () => {
      'worklet';
      scheduleOnRN(flipSound);
    },
    onUpdate: (e) => {
      'worklet';
      const anchor = Math.round(base.get());
      const raw = base.get() - e.translationX / (width * 1.6);
      pos.set(Math.min(Math.min(last, anchor + 1), Math.max(Math.max(0, anchor - 1), raw)));
      const c = corner.get();
      const off = e.y - c;
      lift.set(c > 0 ? Math.min(height * 0.04, Math.max(-height * 0.7, off)) : Math.max(-height * 0.04, Math.min(height * 0.7, off)));
    },
    onDeactivate: (e) => {
      'worklet';
      const anchor = Math.round(base.get());
      const delta = pos.get() - anchor;
      let target = anchor;
      if (delta > 0.18 || (e.velocityX < -350 && delta > 0)) target = Math.min(last, anchor + 1);
      else if (delta < -0.18 || (e.velocityX > 350 && delta < 0)) target = Math.max(0, anchor - 1);
      const remaining = Math.abs(target - pos.get());
      pos.set(
        withTiming(target, { duration: 160 + 520 * remaining, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(settle, target);
        }),
      );
    },
  });

  // Kindle-style: tap the outer third to turn forward, the inner third to turn back
  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      if (e.x > width * 0.68) scheduleOnRN(step, 1);
      else if (e.x < width * 0.32) scheduleOnRN(step, -1);
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const lo = Math.max(0, index - WINDOW);
  const hi = Math.min(last, index + WINDOW);
  const rendered: number[] = [];
  for (let k = hi; k >= lo; k--) rendered.push(k); // later pages first, so earlier leaves sit on top

  const page = (k: number) => <BookPage k={k} highlight={highlight?.page === k ? highlight.word : undefined} />;

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height }}>
        {/* the thickness of the remaining pages, peeking out on the right */}
        <View style={[styles.stack, { height: height - 4, top: 4, right: -5, opacity: index < last - 2 ? 1 : 0.4 }]} />
        <View style={[styles.stack, { height: height - 2, top: 2, right: -2.5 }]} />
        <View style={[StyleSheet.absoluteFill, styles.clip]}>
          {rendered.map((k) => (
            <Leaf key={k} k={k} pos={pos} lift={lift} corner={corner} width={width} height={height}>
              {page(k)}
            </Leaf>
          ))}
          {riffle && (
            <RiffleLayer
              key={riffle.key}
              from={riffle.from}
              to={riffle.to}
              width={width}
              height={height}
              page={page}
              onDone={endRiffle}
            />
          )}
        </View>
      </View>
    </GestureDetector>
  );
}

/**
 * Leaves flying past on a long jump. Forward: the page you were on folds away first,
 * then blank leaves, revealing the target already waiting underneath. Backward: blank
 * leaves fall back over the old page and the target arrives last, on top.
 */
function RiffleLayer({
  from,
  to,
  width,
  height,
  page,
  onDone,
}: {
  from: number;
  to: number;
  width: number;
  height: number;
  page: (k: number) => ReactNode;
  onDone: () => void;
}) {
  const forward = to > from;
  const n = Math.min(RIFFLE_LEAVES, Math.abs(to - from));
  const rpos = useSharedValue(forward ? 0 : n);
  const lift = useSharedValue(-height * 0.2);
  const corner = useSharedValue(height);

  useLayoutEffect(() => {
    rpos.set(
      withTiming(forward ? n : 0, { duration: 85 * n + 300, easing: Easing.inOut(Easing.quad) }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      }),
    );
  }, [forward, n, rpos, onDone]);

  const leaves = [];
  for (let v = n - 1; v >= 0; v--) {
    const real = v === 0 ? page(forward ? from : to) : null;
    leaves.push(
      <Leaf key={v} k={v} pos={rpos} lift={lift} corner={corner} width={width} height={height} seed={v === 0 ? (forward ? from : to) : from + v}>
        {real ?? <LitePage seed={from + v} />}
      </Leaf>,
    );
  }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {!forward && (
        <View style={StyleSheet.absoluteFill}>
          <Paper seed={from} />
          {page(from)}
        </View>
      )}
      {leaves}
    </View>
  );
}

/** A leaf glimpsed mid-riffle: paper and the grey suggestion of type. */
function LitePage({ seed }: { seed: number }) {
  const lines = useMemo(() => {
    const r = (i: number) => {
      const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return Array.from({ length: 34 }, (_, i) => [0.55 + r(2 * i) * 0.45, 0.55 + r(2 * i + 1) * 0.45]);
  }, [seed]);
  return (
    <View style={styles.lite}>
      {lines.map(([a, b], i) => (
        <View key={i} style={styles.liteRow}>
          <View style={[styles.liteLine, { width: `${a * 46}%` }]} />
          <View style={[styles.liteLine, { width: `${b * 46}%` }]} />
        </View>
      ))}
    </View>
  );
}

type Fold = { p: number; a: number; mx: number; my: number };

/**
 * Geometry of a page peeled back from its outer corner. The corner C is dragged
 * to P; the crease is the perpendicular bisector of CP. P is kept within one page
 * width of the spine-side hinge so the leaf never tears from the binding.
 */
function fold(p: number, lift: number, cy: number, w: number): Fold {
  'worklet';
  const bend = Math.min(1, 2.5 * Math.sin(p * Math.PI));
  let px = w - 2 * w * p;
  let py = cy + lift * bend;
  const r = Math.hypot(px, py - cy);
  if (r > w) {
    px = (px * w) / r;
    py = cy + ((py - cy) * w) / r;
  }
  return { p, a: Math.atan2(cy - py, w - px), mx: (px + w) / 2, my: (py + cy) / 2 };
}

/** Places a strip of width `w` along the crease: on the far side (w > 0) or the near side (w < 0). */
function creaseBand(g: Fold, s: number, w: number) {
  'worklet';
  return [
    { translateX: g.mx },
    { translateY: g.my },
    { rotate: `${g.a}rad` },
    { translateX: Math.min(0, w) },
    { translateY: -s / 2 },
  ];
}

function Leaf({
  k,
  pos,
  lift,
  corner,
  width,
  height,
  seed = k,
  children,
}: {
  k: number;
  pos: SharedValue<number>;
  lift: SharedValue<number>;
  corner: SharedValue<number>;
  width: number;
  height: number;
  seed?: number;
  children: ReactNode;
}) {
  const S = Math.ceil(Math.hypot(width, height) * 2.2);
  const geo = useDerivedValue(() => fold(Math.min(1, Math.max(0, pos.get() - k)), lift.get(), corner.get(), width));

  const root = useAnimatedStyle(() => ({ opacity: geo.get().p >= 1 ? 0 : 1 }));
  // a huge window whose right edge lies on the crease: everything left of it is kept
  const keepSide = useAnimatedStyle(() => {
    const g = geo.get();
    return { transform: [{ translateX: g.mx }, { translateY: g.my }, { rotate: `${g.a}rad` }, { translateX: -S }, { translateY: -S / 2 }] };
  });
  // ...with the page counter-rotated inside it so it stays put on screen
  const front = useAnimatedStyle(() => {
    const g = geo.get();
    return { transform: [{ translateX: S }, { translateY: S / 2 }, { rotate: `${-g.a}rad` }, { translateX: -g.mx }, { translateY: -g.my }] };
  });
  // the folded flap: the far side of the page mirrored across the crease
  const back = useAnimatedStyle(() => {
    const g = geo.get();
    return {
      opacity: g.p > 0 ? 1 : 0,
      transform: [
        { translateX: S },
        { translateY: S / 2 },
        { scaleX: -1 },
        { rotate: `${-g.a}rad` },
        { translateX: -g.mx },
        { translateY: -g.my },
      ],
    };
  });
  const flapShade = useAnimatedStyle(() => shade(geo.get(), S, 70));
  const bendShade = useAnimatedStyle(() => shade(geo.get(), S, -36));
  const castShadow = useAnimatedStyle(() => shade(geo.get(), S, 46));

  return (
    <Animated.View style={[styles.leaf, { width, height }, root]}>
      <Animated.View style={[styles.window, { width: S, height: S }, keepSide]}>
        <Animated.View style={[styles.sheet, { width, height }, front]}>
          <Paper seed={seed} />
          {children}
          <Animated.View style={[styles.band, { width: 36, height: S }, bendShade]}>
            <LinearGradient colors={['rgba(60,35,10,0)', 'rgba(60,35,10,0.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </Animated.View>
      </Animated.View>

      <Animated.View style={[styles.band, { width: 46, height: S }, castShadow]}>
        <LinearGradient colors={['rgba(25,12,4,0.42)', 'rgba(25,12,4,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>

      <Animated.View style={[styles.window, { width: S, height: S }, keepSide]}>
        <Animated.View style={[styles.sheet, { width, height }, back]}>
          <Paper seed={seed + 1} back />
          {/* ink showing through from the other side */}
          <View style={[StyleSheet.absoluteFill, styles.showThrough]}>{children}</View>
          <Animated.View style={[styles.band, { width: 70, height: S }, flapShade]}>
            <LinearGradient
              colors={['rgba(50,28,8,0.32)', 'rgba(255,245,220,0.10)', 'rgba(50,28,8,0)']}
              locations={[0, 0.45, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

function shade(g: Fold, s: number, w: number) {
  'worklet';
  return { opacity: g.p > 0 ? Math.min(1, Math.sin(g.p * Math.PI) * 3) : 0, transform: creaseBand(g, s, w) };
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  leaf: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  window: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', transformOrigin: 'left top' },
  sheet: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', transformOrigin: 'left top' },
  band: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
  showThrough: { opacity: 0.11 },
  lite: { flex: 1, paddingTop: 48, paddingHorizontal: 22, gap: 5 },
  liteRow: { flexDirection: 'row', justifyContent: 'space-between' },
  liteLine: { height: 4, borderRadius: 2, backgroundColor: 'rgba(42,28,17,0.28)' },
  stack: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: C.paperEdge,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderRightWidth: 1,
    borderColor: 'rgba(90,60,30,0.4)',
  },
});
