import { memo, useCallback, useImperativeHandle, useLayoutEffect, useMemo, useState, type Ref } from 'react';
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
import { feel } from '../lib/settings';
import { play } from '../lib/sound';
import { C } from '../theme';
import { Paper } from './Paper';
import { BookPage } from './PageContent';

export type BookHandle = { goTo: (page: number) => void; page: () => number };

type Props = {
  ref?: Ref<BookHandle>;
  count: number;
  initialPage: number;
  width: number;
  height: number;
  highlight?: { word: string; page: number } | null;
  onSettle?: (page: number) => void;
  /** turning back past the first page: close the book */
  onPastStart?: () => void;
  /** false while a card, slip or tour is over the book, so touches meant for it never turn pages */
  interactive?: boolean;
};

const RIFFLE_LEAVES = 6; // blank leaves that fly past when jumping far
const TAP_TILT = -0.14; // how far up the bottom corner lifts on a tapped turn (fraction of height)

/**
 * A stack of leaves hinged at the spine. One shared value, `pos`, says how far
 * through the book we are: leaf k is flat while pos <= k, gone at pos >= k + 1,
 * and folding over in between. `lift` and `corner` shape the fold so it follows
 * the finger, the way a page corner does when you peel it back.
 *
 * Only the leaves that can turn next (the current one and the one before it) carry
 * the fold machinery; the pages beneath are plain views. Leaves are memoized, so a
 * settled turn mounts one new page and leaves the rest untouched.
 */
export const Book = memo(function Book({
  ref,
  count,
  initialPage,
  width,
  height,
  highlight,
  onSettle,
  onPastStart,
  interactive = true,
}: Props) {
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
      feel();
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
        withTiming(target, { duration: 520, easing: Easing.inOut(Easing.cubic) }, (finished) => {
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

  useImperativeHandle(ref, () => ({ goTo, page: () => Math.round(pos.get()) }), [goTo, pos]);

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
  const step = useCallback(
    (dir: number) => {
      const target = Math.round(pos.get()) + dir;
      if (target < 0) onPastStart?.();
      else goTo(target);
    },
    [goTo, pos, onPastStart],
  );
  const pastStart = useCallback(() => onPastStart?.(), [onPastStart]);

  const pan = usePanGesture({
    enabled: interactive,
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
      // a firm pull to the right on the title page closes the book
      if (anchor === 0 && target === 0 && e.translationX > width * 0.3) scheduleOnRN(pastStart);
      const remaining = Math.abs(target - pos.get());
      pos.set(
        withTiming(target, { duration: 160 + 480 * remaining, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(settle, target);
        }),
      );
    },
  });

  // Kindle-style: tap the outer third to turn forward, the inner third to turn back
  const tap = useTapGesture({
    enabled: interactive,
    onActivate: (e) => {
      'worklet';
      if (e.x > width * 0.68) scheduleOnRN(step, 1);
      else if (e.x < width * 0.32) scheduleOnRN(step, -1);
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const leaves = [];
  for (let k = Math.min(last, index + 2); k >= Math.max(0, index - 1); k--) {
    // later pages first, so earlier leaves sit on top
    leaves.push(
      <Leaf
        key={k}
        k={k}
        pos={pos}
        lift={lift}
        corner={corner}
        width={width}
        height={height}
        foldable={k <= index}
        highlight={highlight?.page === k ? highlight.word : undefined}
      />,
    );
  }

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height }}>
        {/* the thickness of the remaining pages, peeking out on the right */}
        <View style={[styles.stack, { height: height - 4, top: 4, right: -5, opacity: index < last - 2 ? 1 : 0.4 }]} />
        <View style={[styles.stack, { height: height - 2, top: 2, right: -2.5 }]} />
        <View style={[StyleSheet.absoluteFill, styles.clip]}>
          {leaves}
          {riffle && (
            <RiffleLayer key={riffle.key} from={riffle.from} to={riffle.to} width={width} height={height} onDone={endRiffle} />
          )}
        </View>
      </View>
    </GestureDetector>
  );
});

/**
 * Leaves flying past on a long jump. Forward: the page you were on swings away first,
 * then blank leaves, revealing the target already waiting underneath. Backward: blank
 * leaves fall back over the old page and the target arrives last, on top. These are
 * simple hinged leaves (no fold), so a riffle costs almost nothing to draw.
 */
function RiffleLayer({ from, to, width, height, onDone }: { from: number; to: number; width: number; height: number; onDone: () => void }) {
  const forward = to > from;
  const n = Math.min(RIFFLE_LEAVES, Math.abs(to - from));
  const rpos = useSharedValue(forward ? 0 : n);

  useLayoutEffect(() => {
    rpos.set(
      withTiming(forward ? n : 0, { duration: 80 * n + 280, easing: Easing.inOut(Easing.quad) }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      }),
    );
  }, [forward, n, rpos, onDone]);

  const leaves = [];
  for (let v = n - 1; v >= 0; v--) {
    const real = v === 0 ? (forward ? from : to) : null;
    leaves.push(
      <RiffleLeaf key={v} v={v} rpos={rpos} width={width} height={height} seed={real ?? from + v}>
        {real !== null ? <BookPage k={real} /> : <LitePage seed={from + v} />}
      </RiffleLeaf>,
    );
  }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {!forward && (
        <View style={StyleSheet.absoluteFill}>
          <Paper seed={from} />
          <BookPage k={from} />
        </View>
      )}
      {leaves}
    </View>
  );
}

function RiffleLeaf({
  v,
  rpos,
  width,
  height,
  seed,
  children,
}: {
  v: number;
  rpos: SharedValue<number>;
  width: number;
  height: number;
  seed: number;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, rpos.get() - v));
    return { opacity: p >= 0.5 ? 0 : 1, transform: [{ perspective: 1400 }, { rotateY: `${-180 * p}deg` }] };
  });
  return (
    <Animated.View style={[styles.leaf, styles.hinge, { width, height }, style]}>
      <Paper seed={seed} />
      {children}
    </Animated.View>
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

/** A strip of width |w| along the crease: on the far side (w > 0) or the near side (w < 0). */
function shade(g: Fold, d: number, w: number) {
  'worklet';
  return {
    opacity: g.p > 0 ? Math.min(1, Math.sin(g.p * Math.PI) * 3) : 0,
    transform: [{ translateX: g.mx }, { translateY: g.my }, { rotate: `${g.a}rad` }, { translateX: Math.min(0, w) }, { translateY: -d }],
  };
}

/**
 * One leaf. The kept part of the page sits in a window whose right edge lies on the
 * crease (the page counter-rotated inside so it stays put); the folded flap is the
 * far side mirrored across the crease, showing the back of the sheet. The window only
 * needs to reach one page-diagonal from the crease, so it is kept that small.
 */
const Leaf = memo(function Leaf({
  k,
  pos,
  lift,
  corner,
  width,
  height,
  foldable,
  highlight,
}: {
  k: number;
  pos: SharedValue<number>;
  lift: SharedValue<number>;
  corner: SharedValue<number>;
  width: number;
  height: number;
  foldable: boolean;
  highlight?: string;
}) {
  const D = Math.ceil(Math.hypot(width, height)) + 24;
  const geo = useDerivedValue(() => fold(Math.min(1, Math.max(0, pos.get() - k)), lift.get(), corner.get(), width));

  const root = useAnimatedStyle(() => ({ opacity: geo.get().p >= 1 ? 0 : 1 }));
  const keepSide = useAnimatedStyle(() => {
    const g = geo.get();
    return { transform: [{ translateX: g.mx }, { translateY: g.my }, { rotate: `${g.a}rad` }, { translateX: -D }, { translateY: -D }] };
  });
  const front = useAnimatedStyle(() => {
    const g = geo.get();
    return { transform: [{ translateX: D }, { translateY: D }, { rotate: `${-g.a}rad` }, { translateX: -g.mx }, { translateY: -g.my }] };
  });
  const back = useAnimatedStyle(() => {
    const g = geo.get();
    return {
      transform: [{ translateX: D }, { translateY: D }, { scaleX: -1 }, { rotate: `${-g.a}rad` }, { translateX: -g.mx }, { translateY: -g.my }],
    };
  });
  const flap = useAnimatedStyle(() => ({ opacity: geo.get().p > 0 ? 1 : 0 }));
  const flapShade = useAnimatedStyle(() => shade(geo.get(), D, 70));
  const bendShade = useAnimatedStyle(() => shade(geo.get(), D, -36));
  const castShadow = useAnimatedStyle(() => shade(geo.get(), D, 46));

  const win = { width: D, height: 2 * D };
  const band = (w: number) => ({ width: w, height: 2 * D });

  return (
    <Animated.View style={[styles.leaf, { width, height }, root]}>
      <Animated.View style={[styles.window, win, keepSide]}>
        <Animated.View style={[styles.sheet, { width, height }, front]}>
          <Paper seed={k} />
          <BookPage k={k} highlight={highlight} />
          {foldable && (
            <Animated.View style={[styles.band, band(36), bendShade]}>
              <LinearGradient colors={['rgba(60,35,10,0)', 'rgba(60,35,10,0.22)']} start={X0} end={X1} style={StyleSheet.absoluteFill} />
            </Animated.View>
          )}
        </Animated.View>
      </Animated.View>

      {foldable && (
        <>
          <Animated.View style={[styles.band, band(46), castShadow]}>
            <LinearGradient colors={['rgba(25,12,4,0.42)', 'rgba(25,12,4,0)']} start={X0} end={X1} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <Animated.View style={[styles.window, win, keepSide, flap]}>
            <Animated.View style={[styles.sheet, { width, height }, back]}>
              <Paper seed={k + 1} back />
              <Animated.View style={[styles.band, band(70), flapShade]}>
                <LinearGradient
                  colors={['rgba(50,28,8,0.32)', 'rgba(255,245,220,0.10)', 'rgba(50,28,8,0)']}
                  locations={[0, 0.45, 1]}
                  start={X0}
                  end={X1}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
            </Animated.View>
          </Animated.View>
        </>
      )}
    </Animated.View>
  );
});

const X0 = { x: 0, y: 0 };
const X1 = { x: 1, y: 0 };

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  leaf: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  hinge: { transformOrigin: 'left center' },
  window: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', transformOrigin: 'left top' },
  sheet: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', transformOrigin: 'left top' },
  band: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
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
