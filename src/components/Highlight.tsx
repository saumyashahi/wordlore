import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withDelay, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { C } from '../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** A hand-drawn highlighter stroke that sweeps in behind a word. */
export function Highlight({ width, height }: { width: number; height: number }) {
  const length = width * 1.15;
  const drawn = useSharedValue(0);

  useEffect(() => {
    drawn.set(withDelay(450, withTiming(1, { duration: 650, easing: Easing.out(Easing.quad) })));
  }, [drawn]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - drawn.get()) }));

  const h = height;
  const d = `M -2 ${h * 0.64} Q ${width * 0.3} ${h * 0.5}, ${width * 0.55} ${h * 0.6} T ${width + 4} ${h * 0.54}`;
  return (
    <Svg width={width + 12} height={h} style={[StyleSheet.absoluteFill, { left: -6 }]} pointerEvents="none">
      <AnimatedPath
        d={d}
        stroke={C.highlight}
        strokeWidth={h * 0.62}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={length}
        animatedProps={props}
      />
    </Svg>
  );
}
