import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDictionary } from '../lib/context';
import { loadPreviews, suggest } from '../lib/dictionary';
import { C, F } from '../theme';
import { Paper } from './Paper';

export type SearchOutcome = 'found' | 'nearby';

/** A slip of paper for seeking a word, offering likely words after every letter. */
export function SearchSlip({
  visible,
  onClose,
  onSeek,
}: {
  visible: boolean;
  onClose: () => void;
  onSeek: (word: string) => Promise<SearchOutcome>;
}) {
  const { db, index } = useDictionary();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [previews, setPreviews] = useState<Map<number, string>>(new Map());

  const suggestions = useMemo(() => suggest(index, text), [index, text]);

  useEffect(() => {
    let live = true;
    loadPreviews(db, suggestions.map((s) => s.id)).then((p) => live && setPreviews(p));
    return () => {
      live = false;
    };
  }, [db, suggestions]);

  const submit = async (choice?: string) => {
    const word = (choice ?? text).trim().toLowerCase();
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

  const near = suggestions[0]?.near;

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
              onSubmitEditing={() => submit()}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={styles.input}
              placeholder="serendipity"
              placeholderTextColor={C.inkFaint}
              selectionColor={C.rubric}
            />
            {note ? (
              <Text style={styles.note}>{note}</Text>
            ) : (
              suggestions.length > 0 && (
                <View style={styles.list}>
                  {near && <Text style={styles.near}>Nothing begins so. Perhaps you mean…</Text>}
                  {suggestions.map((s) => (
                    <Pressable
                      key={s.id}
                      onPress={() => submit(s.word)}
                      style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                    >
                      <Text style={styles.word}>{s.word}</Text>
                      <Text style={styles.preview} numberOfLines={1}>
                        {previews.get(s.id) ?? ' '}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(10,6,3,0.55)' },
  center: { flex: 1, justifyContent: 'center', padding: 24 },
  slip: { padding: 22, paddingTop: 16, overflow: 'hidden', transform: [{ rotate: '-1deg' }], borderRadius: 2 },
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
  note: { fontFamily: F.italic, fontSize: 15, color: C.rubric, marginTop: 12 },
  list: { marginTop: 10 },
  near: { fontFamily: F.italic, fontSize: 14, color: C.rubric, marginBottom: 4 },
  item: { paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(90,70,50,0.35)' },
  itemPressed: { backgroundColor: 'rgba(142,35,24,0.08)' },
  word: { fontFamily: F.textBold, fontSize: 18, color: C.ink },
  preview: { fontFamily: F.textItalic, fontSize: 14, color: C.inkSoft, marginTop: 1 },
});
