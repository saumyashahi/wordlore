import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const TEXTURES = [
  require('../../assets/textures/paper1.jpg'),
  require('../../assets/textures/paper2.jpg'),
  require('../../assets/textures/paper3.jpg'),
];

/**
 * An aged sheet: one of three generated textures, flipped per page so that
 * neighbouring leaves never share the same stains.
 */
export function Paper({ seed, back = false }: { seed: number; back?: boolean }) {
  const texture = TEXTURES[seed % 3];
  const flip = [{ scaleX: seed % 2 ? -1 : 1 }, { scaleY: (seed >> 1) % 2 ? -1 : 1 }];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={texture} style={[StyleSheet.absoluteFill, styles.fill, { transform: flip }]} resizeMode="stretch" fadeDuration={0} />
      {back && <View style={[StyleSheet.absoluteFill, styles.backTint]} />}
      {/* where the page dives into the spine */}
      <LinearGradient
        colors={['rgba(40,20,5,0.42)', 'rgba(40,20,5,0.12)', 'rgba(40,20,5,0)']}
        locations={[0, 0.35, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.gutter}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  backTint: { backgroundColor: 'rgba(120,85,40,0.12)' },
  gutter: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 34 },
});
