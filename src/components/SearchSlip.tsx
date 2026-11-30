import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, F } from '../theme';
import { Paper } from './Paper';

export type SearchOutcome = 'found' | 'nearby';

/** A torn slip of paper for seeking a word: the secondary way in. */
export function SearchSlip({
  visible,
  onClose,
  onSeek,
}: {
  visible: boolean;
  onClose: () => void;
  onSeek: (word: string) => Promise<SearchOutcome>;
}) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const submit = async () => {
    const word = text.trim().toLowerCase();
    if (!word || busy) return;
    setBusy(true);
    setNote(null);
    const outcome = await onSeek(word);
    if (outcome === 'nearby') {
      setNote('Not in this volume. Turning to where it would be…');
      await new Promise((r) => setTimeout(r, 1300));
    }
    setBusy(false);
    setNote(null);
    setText('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.dim} onPress={onClose}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.center}>
          <Pressable style={styles.slip} onPress={() => {}}>
            <Paper seed={99} />
            <Text style={styles.prompt}>Seek a word…</Text>
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={submit}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={styles.input}
              placeholder="serendipity"
              placeholderTextColor={C.inkFaint}
              selectionColor={C.rubric}
            />
            <View style={styles.row}>
              {note ? <Text style={styles.note}>{note}</Text> : busy ? <ActivityIndicator color={C.rubric} /> : null}
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(10,6,3,0.55)' },
  center: { flex: 1, justifyContent: 'center', padding: 28 },
  slip: { padding: 24, paddingTop: 18, overflow: 'hidden', transform: [{ rotate: '-1.5deg' }], borderRadius: 2 },
  prompt: { fontFamily: F.hand, fontSize: 26, color: C.inkSoft },
  input: {
    fontFamily: F.hand,
    fontSize: 32,
    color: C.ink,
    borderBottomWidth: 1,
    borderColor: C.inkFaint,
    paddingVertical: 4,
    marginTop: 4,
  },
  row: { minHeight: 34, justifyContent: 'center', marginTop: 8 },
  note: { fontFamily: F.italic, fontSize: 15, color: C.rubric },
});
