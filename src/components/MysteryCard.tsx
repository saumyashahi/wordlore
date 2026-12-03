import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import type { Entry } from '../lib/dictionary';
import { cluesFor, solve, type MysteryState } from '../lib/mystery';
import { feelSuccess, feelTick } from '../lib/settings';
import { play } from '../lib/sound';
import { C, F } from '../theme';
import { Paper } from './Paper';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Today's sealed word: clues one at a time, a guess, and the seal broken to reveal it. */
export function MysteryCard({
  visible,
  entry,
  state,
  onChange,
  onClose,
  onTurnTo,
}: {
  visible: boolean;
  entry: Entry | null;
  state: MysteryState;
  onChange: (s: MysteryState) => void;
  onClose: () => void;
  onTurnTo: (entry: Entry) => void;
}) {
  const { height } = useWindowDimensions();
  const [guess, setGuess] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const shake = useSharedValue(0);
  const seal = useSharedValue(state.revealed ? 1 : 0);

  useEffect(() => {
    seal.set(withTiming(state.revealed ? 1 : 0, { duration: 600, easing: Easing.out(Easing.back(1.4)) }));
  }, [state.revealed, seal]);

  const card = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }, { rotate: '-0.6deg' }] }));
  // the seal cracks and lifts away once the word is revealed
  const left = useAnimatedStyle(() => ({ transform: [{ translateX: -14 * seal.get() }, { rotate: `${-28 * seal.get()}deg` }], opacity: 1 - seal.get() * 0.85 }));
  const right = useAnimatedStyle(() => ({ transform: [{ translateX: 14 * seal.get() }, { rotate: `${28 * seal.get()}deg` }], opacity: 1 - seal.get() * 0.85 }));

  if (!entry) return null;
  const clues = cluesFor(entry);
  const shown = clues.slice(0, Math.min(state.clues, clues.length));
  const date = new Date(state.day * 86_400_000);

  const tryGuess = () => {
    const g = guess.trim().toLowerCase();
    if (!g) return;
    if (g === entry.word) {
      setNote(null);
      feelSuccess();
      play('cover');
      onChange(solve(state));
    } else {
      feelTick();
      shake.set(withSequence(withTiming(-8, { duration: 50 }), withTiming(8, { duration: 70 }), withTiming(-5, { duration: 60 }), withSpring(0)));
      setNote(state.clues < clues.length ? 'Not quite. Take another clue?' : 'Not quite. Break the seal to see it.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.dim} onPress={onClose}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.center}>
          <Animated.View style={[styles.card, { maxHeight: height * 0.86 }, card]}>
            <Pressable onPress={() => {}}>
              <Paper seed={64} />
              <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bounces={false}>
                <View style={styles.sealRow}>
                  <Animated.View style={left}>
                    <WaxHalf side="left" />
                  </Animated.View>
                  <Animated.View style={right}>
                    <WaxHalf side="right" />
                  </Animated.View>
                </View>
                <Text style={styles.title}>The Mystery Word</Text>
                <Text style={styles.date}>
                  {date.getUTCDate()} {MONTHS[date.getUTCMonth()]}
                  {state.streak > 1 ? `  ·  ${state.streak} days running` : ''}
                </Text>
                <View style={styles.rule} />

                {state.revealed ? (
                  <View style={styles.reveal}>
                    <Text style={styles.word}>{entry.display ?? entry.word}</Text>
                    <Text style={styles.verdict}>
                      {state.solved ? `Solved with ${state.clues} ${state.clues === 1 ? 'clue' : 'clues'}.` : 'The seal is broken. Tomorrow brings another.'}
                    </Text>
                    <Pressable onPress={() => onTurnTo(entry)} style={styles.primary} hitSlop={8}>
                      <Text style={styles.primaryText}>turn to its page ›</Text>
                    </Pressable>
                  </View>
                ) : (
                  <>
                    {shown.map((c) => (
                      <View key={c.label} style={styles.clue}>
                        <Text style={styles.clueLabel}>{c.label}</Text>
                        <Text style={styles.clueText}>{c.text}</Text>
                      </View>
                    ))}
                    <TextInput
                      value={guess}
                      onChangeText={(t) => {
                        setGuess(t);
                        setNote(null);
                      }}
                      onSubmitEditing={tryGuess}
                      placeholder="your guess"
                      placeholderTextColor={C.inkFaint}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      style={styles.input}
                      selectionColor={C.rubric}
                    />
                    {note && <Text style={styles.note}>{note}</Text>}
                    <View style={styles.row}>
                      {state.clues < clues.length ? (
                        <Pressable onPress={() => onChange({ ...state, clues: state.clues + 1 })} hitSlop={8}>
                          <Text style={styles.link}>another clue</Text>
                        </Pressable>
                      ) : (
                        <Pressable onPress={() => onChange({ ...state, revealed: true })} hitSlop={8}>
                          <Text style={styles.link}>break the seal</Text>
                        </Pressable>
                      )}
                      <Pressable onPress={tryGuess} style={styles.primary} hitSlop={8}>
                        <Text style={styles.primaryText}>guess</Text>
                      </Pressable>
                    </View>
                  </>
                )}
              </ScrollView>
            </Pressable>
          </Animated.View>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

/** One half of a red wax seal stamped with a W; the two halves part when the seal breaks. */
function WaxHalf({ side }: { side: 'left' | 'right' }) {
  return (
    <View style={[styles.half, side === 'left' ? styles.halfLeft : styles.halfRight]}>
      <Svg width={56} height={56} style={side === 'right' ? { marginLeft: -28 } : undefined}>
        <Circle cx={28} cy={28} r={26} fill="#8f1d1d" />
        <Circle cx={28} cy={28} r={26} fill="none" stroke="#5e0e13" strokeWidth={3} strokeDasharray="3 3" />
        <Circle cx={28} cy={28} r={18} fill="none" stroke="#c2444a" strokeWidth={1.2} />
        <SvgText x={28} y={36} fontSize={22} fontFamily={F.caps} fill="#e8b4a0" textAnchor="middle">
          W
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(10,6,3,0.6)' },
  center: { flex: 1, justifyContent: 'center', padding: 22 },
  card: { overflow: 'hidden', borderRadius: 3 },
  content: { padding: 22, paddingTop: 16 },
  sealRow: { flexDirection: 'row', justifyContent: 'center', height: 56, marginBottom: 6 },
  half: { width: 28, height: 56, overflow: 'hidden' },
  halfLeft: {},
  halfRight: {},
  title: { fontFamily: F.caps, fontSize: 25, color: C.ink, textAlign: 'center' },
  date: { fontFamily: F.italic, fontSize: 15, color: C.inkSoft, textAlign: 'center', marginTop: 2 },
  rule: { height: 1, backgroundColor: C.inkSoft, opacity: 0.4, marginVertical: 12 },
  clue: { marginBottom: 10 },
  clueLabel: { fontFamily: F.caps, fontSize: 13, color: C.rubric, letterSpacing: 0.6 },
  clueText: { fontFamily: F.text, fontSize: 16.5, lineHeight: 22, color: C.ink, marginTop: 1 },
  input: { fontFamily: F.hand, fontSize: 30, color: C.ink, borderBottomWidth: 1, borderColor: C.inkFaint, paddingVertical: 2, marginTop: 4 },
  note: { fontFamily: F.italic, fontSize: 15, color: C.rubric, marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  link: { fontFamily: F.italic, fontSize: 17, color: C.inkSoft, textDecorationLine: 'underline' },
  primary: { paddingHorizontal: 16, paddingVertical: 7, backgroundColor: C.rubric, borderRadius: 3 },
  primaryText: { fontFamily: F.italic, fontSize: 17, color: C.paper },
  reveal: { alignItems: 'center' },
  word: { fontFamily: F.textBold, fontSize: 38, color: C.ink, marginTop: 4 },
  verdict: { fontFamily: F.italic, fontSize: 16, color: C.inkSoft, marginTop: 6, marginBottom: 16, textAlign: 'center' },
});
