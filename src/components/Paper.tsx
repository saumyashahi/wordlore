import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';

/** Deterministic pseudo-random generator so each page keeps its own stains. */
function seeded(seed: number) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

export function Paper({ seed, tone = C.paper }: { seed: number; tone?: string }) {
  const spots = useMemo(() => {
    const r = seeded(seed + 1);
    return Array.from({ length: 5 + Math.floor(r() * 5) }, () => ({
      left: `${r() * 100}%` as const,
      top: `${r() * 100}%` as const,
      size: 2 + r() * 9,
      opacity: 0.05 + r() * 0.12,
    }));
  }, [seed]);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: tone }]} pointerEvents="none">
      {/* age: yellowed edges, darker toward the corners */}
      <LinearGradient
        colors={['rgba(150,105,45,0.28)', 'rgba(150,105,45,0)', 'rgba(150,105,45,0)', 'rgba(150,105,45,0.32)']}
        locations={[0, 0.12, 0.85, 1]}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['rgba(120,80,30,0.35)', 'rgba(120,80,30,0)', 'rgba(120,80,30,0)', 'rgba(120,80,30,0.22)']}
        locations={[0, 0.08, 0.9, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      {/* gutter shadow where the page dives into the spine */}
      <LinearGradient
        colors={['rgba(40,20,5,0.35)', 'rgba(40,20,5,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.gutter}
      />
      {spots.map((s, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            borderRadius: s.size,
            backgroundColor: `rgba(120,70,20,${s.opacity})`,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  gutter: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 28 },
});
