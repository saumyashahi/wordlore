import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { C, F } from '../theme';
import { Paper } from './Paper';

export type Point = { x: number; y: number };
export type TourTargets = {
  pageSwipe: [Point, Point];
  pageEdge: Point;
  tabs: Point;
  ribbon: Point;
  seek: Point;
  settings: Point;
  glass: Point;
  mystery: Point;
};

type Step = { title: string; text: string; at?: keyof Omit<TourTargets, 'pageSwipe'>; swipe?: boolean };

const STEPS: Step[] = [
  { title: 'Turn the page', text: 'Draw a page aside from its right edge, as you would a real one. Or tap near the right edge to go on, the left edge to go back.', swipe: true },
  { title: 'The thumb index', text: 'Tap a letter cut into the edge of the book. Then choose the next letters below (m, a, n…) to close in on a word.', at: 'tabs' },
  { title: 'The ribbon', text: 'Tap its tail to return to your place. Long-press it to mark the page you are reading.', at: 'ribbon' },
  { title: 'Seek a word', text: 'Type a word and suggestions appear after every letter. Small slips of spelling are forgiven.', at: 'seek' },
  { title: 'The reading glass', text: 'Bring out the glass, then drag it over the page by its wooden handle. Tap the brass knob on the rim to change its power.', at: 'glass' },
  { title: 'The Mystery Word', text: 'Each day a word is sealed in wax. Take clues one at a time (its shape, its origin, its meaning) and guess it to break the seal.', at: 'mystery' },
  { title: 'Settings', text: 'The sound of the pages, playing on silent, gentle taps, and the power of the glass.', at: 'settings' },
  { title: 'One more thing', text: 'Words marked ❦ carry a story worth stopping for; ✧ marks words of our own times, from AI to skibidi. Happy wandering.' },
];

/**
 * A short guided tour, shown once after the cover first opens (and again from
 * Settings). Each step points at the thing it describes; the first one turns a
 * real page forward and back while a ghost finger shows the stroke.
 */
export function GuideTour({
  targets,
  screenHeight,
  onDemoTurn,
  onDone,
}: {
  targets: TourTargets;
  screenHeight: number;
  onDemoTurn: (dir: 1 | -1) => void;
  onDone: () => void;
}) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  // the demo turn: forward, a pause, then back to where the reader was
  useEffect(() => {
    if (!step.swipe) return;
    const there = setTimeout(() => onDemoTurn(1), 700);
    const back = setTimeout(() => onDemoTurn(-1), 2600);
    return () => {
      clearTimeout(there);
      clearTimeout(back);
    };
  }, [step, onDemoTurn]);

  const point = step.at ? targets[step.at] : null;
  const cardAtTop = point ? point.y > screenHeight * 0.5 : false;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={[StyleSheet.absoluteFill, styles.dim]} pointerEvents="none" />
      {point && <Beacon key={i} at={point} />}
      {step.swipe && <GhostFinger key={i} from={targets.pageSwipe[0]} to={targets.pageSwipe[1]} />}

      <View style={[styles.cardWrap, cardAtTop ? styles.top : styles.bottom]}>
        <View style={styles.card}>
          <Paper seed={7} />
          <Text style={styles.count}>
            {i + 1} of {STEPS.length}
          </Text>
          <Text style={styles.title}>{step.title}</Text>
          <Text style={styles.text}>{step.text}</Text>
          <View style={styles.row}>
            {!last ? (
              <Pressable onPress={onDone} hitSlop={10}>
                <Text style={styles.skip}>skip</Text>
              </Pressable>
            ) : (
              <View />
            )}
            <Pressable onPress={() => (last ? onDone() : setI(i + 1))} hitSlop={10} style={styles.next}>
              <Text style={styles.nextText}>{last ? 'begin reading' : 'next ›'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

/** A soft, pulsing ring around the thing being described. */
function Beacon({ at }: { at: Point }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: 1300, easing: Easing.out(Easing.quad) }), -1));
    return () => cancelAnimation(t);
  }, [t]);
  const ring = useAnimatedStyle(() => ({ opacity: 1 - t.get(), transform: [{ scale: 0.6 + t.get() * 0.9 }] }));
  return (
    <View style={[styles.beacon, { left: at.x - 34, top: at.y - 34 }]} pointerEvents="none">
      <Animated.View style={[styles.ring, ring]} />
      <View style={styles.dot} />
    </View>
  );
}

/** A translucent fingertip drawing a page aside, in step with the demo turn. */
function GhostFinger({ from, to }: { from: Point; to: Point }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(
      withDelay(
        500,
        withRepeat(
          withSequence(
            withTiming(0, { duration: 0 }),
            withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }),
            withDelay(1700, withTiming(0, { duration: 0 })),
          ),
          -1,
        ),
      ),
    );
    return () => cancelAnimation(t);
  }, [t]);
  const finger = useAnimatedStyle(() => ({
    opacity: t.get() > 0 && t.get() < 1 ? 0.85 : 0.35,
    transform: [{ translateX: from.x + (to.x - from.x) * t.get() - 18 }, { translateY: from.y + (to.y - from.y) * t.get() - 18 }],
  }));
  return <Animated.View style={[styles.finger, finger]} pointerEvents="none" />;
}

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(10,6,3,0.35)' },
  cardWrap: { position: 'absolute', left: 18, right: 18 },
  top: { top: 70 },
  bottom: { bottom: 120 },
  card: { padding: 18, paddingTop: 12, overflow: 'hidden', borderRadius: 3, transform: [{ rotate: '-0.6deg' }] },
  count: { fontFamily: F.italic, fontSize: 13, color: C.inkFaint },
  title: { fontFamily: F.caps, fontSize: 22, color: C.ink, marginTop: 2 },
  text: { fontFamily: F.text, fontSize: 17, lineHeight: 23, color: C.ink, marginTop: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  skip: { fontFamily: F.italic, fontSize: 16, color: C.inkSoft },
  next: { paddingHorizontal: 14, paddingVertical: 6, backgroundColor: C.rubric, borderRadius: 3 },
  nextText: { fontFamily: F.italic, fontSize: 17, color: C.paper },
  beacon: { position: 'absolute', width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 68, height: 68, borderRadius: 34, borderWidth: 3, borderColor: C.gold },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: C.gold },
  finger: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,248,230,0.9)',
    borderWidth: 2,
    borderColor: 'rgba(120,90,50,0.6)',
  },
});
