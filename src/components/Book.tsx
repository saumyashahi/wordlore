import { useCallback, useEffect, useImperativeHandle, useState, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import type { PageModel } from '../lib/pages';
import { play } from '../lib/sound';
import { C } from '../theme';
import { Paper } from './Paper';
import { PageContent } from './PageContent';

export type BookHandle = { goTo: (page: number) => void };

type Props = {
  ref?: Ref<BookHandle>;
  pages: PageModel[];
  initialPage: number;
  width: number;
  height: number;
  highlight?: { word: string; page: number } | null;
  onSettle?: (page: number) => void;
};

const WINDOW = 2; // pages mounted on each side of the current one
const MAX_RIFFLE = 7; // longest visible riffle; farther jumps skip ahead first

/**
 * The book is a stack of leaves hinged at the spine (left edge). A single shared
 * value `pos` says how far through the book we are: leaf k is flat while pos <= k,
 * fully turned at pos >= k + 1, and mid-turn in between.
 */
export function Book({ ref, pages, initialPage, width, height, highlight, onSettle }: Props) {
  const last = pages.length - 1;
  const pos = useSharedValue(initialPage);
  const base = useSharedValue(initialPage);
  const [index, setIndex] = useState(initialPage);
  const [riffle, setRiffle] = useState<{ from: number; to: number } | null>(null);

  const settle = useCallback(
    (page: number) => {
      setIndex(page);
      setRiffle(null);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onSettle?.(page);
    },
    [onSettle],
  );

  const goTo = useCallback(
    (target: number) => {
      const to = Math.max(0, Math.min(last, target));
      const from = Math.round(pos.get());
      if (to === from) return settle(to);
      const start = Math.abs(to - from) > MAX_RIFFLE ? to - Math.sign(to - from) * MAX_RIFFLE : from;
      setRiffle({ from: start, to }); // mount the leaves in between, then animate (effect below)
    },
    [last, pos, settle],
  );

  useImperativeHandle(ref, () => ({ goTo }), [goTo]);

  useEffect(() => {
    if (!riffle) return;
    const dist = Math.abs(riffle.to - riffle.from);
    pos.set(riffle.from);
    play(dist > 1 ? 'riffle' : 'flip');
    pos.set(withTiming(
      riffle.to,
      { duration: dist > 1 ? 130 * dist + 250 : 480, easing: Easing.inOut(Easing.quad) },
      (finished) => {
        if (finished) scheduleOnRN(settle, riffle.to);
      },
    ));
  }, [riffle, pos, settle]);

  const flipSound = useCallback(() => play('flip'), []);

  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    onBegin: () => {
      'worklet';
      cancelAnimation(pos);
      base.set(pos.get());
    },
    onActivate: () => {
      'worklet';
      scheduleOnRN(flipSound);
    },
    onUpdate: (e) => {
      'worklet';
      const anchor = Math.round(base.get());
      const raw = base.get() - e.translationX / (width * 0.85);
      pos.set(Math.min(Math.min(last, anchor + 1), Math.max(Math.max(0, anchor - 1), raw)));
    },
    onDeactivate: (e) => {
      'worklet';
      const anchor = Math.round(base.get());
      const delta = pos.get() - anchor;
      let target = anchor;
      if (delta > 0.25 || (e.velocityX < -400 && delta > 0)) target = Math.min(last, anchor + 1);
      else if (delta < -0.25 || (e.velocityX > 400 && delta < 0)) target = Math.max(0, anchor - 1);
      const remaining = Math.abs(target - pos.get());
      pos.set(withTiming(target, { duration: 120 + 420 * remaining, easing: Easing.out(Easing.cubic) }, (finished) => {
        if (finished) scheduleOnRN(settle, target);
      }));
    },
  });

  const lo = Math.max(0, Math.min(index - WINDOW, riffle ? Math.min(riffle.from, riffle.to) - 1 : Infinity));
  const hi = Math.min(last, Math.max(index + WINDOW, riffle ? Math.max(riffle.from, riffle.to) + 1 : -Infinity));
  const rendered: number[] = [];
  for (let k = hi; k >= lo; k--) rendered.push(k); // later pages first, so earlier leaves sit on top

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width, height }}>
        {/* the thickness of the remaining pages, peeking out on the right */}
        <View style={[styles.stack, { height: height - 4, top: 4, right: -5, opacity: index < last - 2 ? 1 : 0.4 }]} />
        <View style={[styles.stack, { height: height - 2, top: 2, right: -2.5 }]} />
        {rendered.map((k) => (
          <Leaf key={k} k={k} pos={pos} width={width} height={height}>
            <PageContent page={pages[k]} number={k + 1} highlight={highlight?.page === k ? highlight.word : undefined} />
          </Leaf>
        ))}
      </View>
    </GestureDetector>
  );
}

function Leaf({
  k,
  pos,
  width,
  height,
  children,
}: {
  k: number;
  pos: SharedValue<number>;
  width: number;
  height: number;
  children: React.ReactNode;
}) {
  const leaf = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, pos.get() - k));
    return {
      opacity: p >= 1 ? 0 : 1,
      transform: [{ perspective: 1600 }, { rotateY: `${-180 * p}deg` }],
    };
  });
  const front = useAnimatedStyle(() => ({ opacity: pos.get() - k < 0.5 ? 1 : 0 }));
  const back = useAnimatedStyle(() => ({ opacity: pos.get() - k < 0.5 ? 0 : 1 }));
  // the leaf darkens as it lifts off the page and curls toward the light
  const lift = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, pos.get() - k));
    return { opacity: Math.sin(p * Math.PI) * 0.45 };
  });
  // shadow cast onto this leaf by the one turning above it
  const cast = useAnimatedStyle(() => {
    const q = pos.get() - (k - 1);
    return { opacity: q > 0 && q < 1 ? (1 - q) * 0.7 : 0 };
  });

  return (
    <Animated.View style={[styles.leaf, { width, height, transformOrigin: 'left center' }, leaf]}>
      <Animated.View style={[StyleSheet.absoluteFill, front]}>
        <Paper seed={k} />
        {children}
        <Animated.View style={[StyleSheet.absoluteFill, cast]} pointerEvents="none">
          <LinearGradient
            colors={['rgba(30,15,5,0.55)', 'rgba(30,15,5,0.15)', 'rgba(30,15,5,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, back, { transform: [{ scaleX: -1 }] }]}>
        <Paper seed={k + 500} tone={C.paperBack} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, lift]} pointerEvents="none">
        <LinearGradient
          colors={['rgba(60,35,10,0)', 'rgba(60,35,10,0.25)', 'rgba(60,35,10,0.6)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  leaf: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', borderTopRightRadius: 4, borderBottomRightRadius: 4 },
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
