import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { feel } from '../lib/settings';
import { play } from '../lib/sound';
import { C, F } from '../theme';

/**
 * Leather front board. Tap to swing it open on its hinge. Mounted with `closing`, it
 * starts open and swings shut over the book (turning back past the title page).
 */
export function Cover({
  width,
  height,
  closing = false,
  onOpened,
  onClosed,
}: {
  width: number;
  height: number;
  closing?: boolean;
  onOpened: () => void;
  onClosed?: () => void;
}) {
  const turn = useSharedValue(closing ? 1 : 0);
  // WORDLORE is 8 capitals: fit them inside the gilt frame (about 100pt of margin and frame)
  const titleSize = Math.min(44, (width - 100) / 7.4);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (!closing) return;
    play('cover');
    feel(Haptics.ImpactFeedbackStyle.Medium);
    turn.set(
      withTiming(0, { duration: 850, easing: Easing.inOut(Easing.cubic) }, (done) => {
        if (done && onClosed) scheduleOnRN(onClosed);
      }),
    );
  }, [closing, onClosed, turn]);

  const open = () => {
    if (opening) return;
    setOpening(true);
    play('cover');
    feel(Haptics.ImpactFeedbackStyle.Medium);
    turn.set(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }, (done) => {
      if (done) scheduleOnRN(onOpened);
    }));
  };

  const board = useAnimatedStyle(() => ({
    transform: [{ perspective: 1400 }, { rotateY: `${-180 * turn.get()}deg` }],
    opacity: turn.get() > 0.98 ? 0 : 1,
  }));
  const outside = useAnimatedStyle(() => ({ opacity: turn.get() < 0.5 ? 1 : 0 }));

  return (
    <Animated.View style={[styles.board, { width, height, transformOrigin: 'left center' }, board]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={open}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#5a3a24' }]} />
        <Animated.View style={[StyleSheet.absoluteFill, outside]}>
          <Image source={require('../../assets/textures/leather.jpg')} style={[StyleSheet.absoluteFill, styles.fill]} resizeMode="stretch" />
          <LinearGradient
            colors={['rgba(255,220,170,0.10)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.35)']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.12, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.frame}>
            <View style={styles.innerFrame}>
              <Text style={styles.ornament}>❦</Text>
              {/* sized from the cover's width: browsers ignore adjustsFontSizeToFit */}
              <Text style={[styles.title, { fontSize: titleSize, letterSpacing: titleSize * 0.13 }]} numberOfLines={1}>
                WORDLORE
              </Text>
              <View style={styles.bar} />
              <Text style={styles.sub} numberOfLines={1} adjustsFontSizeToFit>
                An Old School Dictionary
              </Text>
              <Text style={[styles.ornament, { marginTop: 24 }]}>✦ ✦ ✦</Text>
            </View>
          </View>
          <Text style={styles.hint}>touch to open</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  board: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 10,
    shadowOffset: { width: 4, height: 6 },
  },
  fill: { width: '100%', height: '100%' },
  frame: { flex: 1, margin: 22, borderWidth: 2, borderColor: C.gold, padding: 6, borderRadius: 3 },
  innerFrame: { flex: 1, borderWidth: 1, borderColor: C.goldDim, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  ornament: { fontFamily: F.body, color: C.gold, fontSize: 26 },
  title: { fontFamily: F.caps, color: C.gold, fontSize: 44, letterSpacing: 6, marginTop: 12, opacity: 0.9, textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  bar: { width: 120, height: 1, backgroundColor: C.gold, marginVertical: 14 },
  sub: { fontFamily: F.italic, color: C.gold, fontSize: 18 },
  hint: { position: 'absolute', bottom: 46, alignSelf: 'center', fontFamily: F.italic, color: C.goldDim, fontSize: 15 },
});
