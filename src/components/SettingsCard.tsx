import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GLASS_POWERS, type Settings, type Volume } from '../lib/settings';
import { play } from '../lib/sound';
import { C, F } from '../theme';
import { Paper } from './Paper';

const VOLUMES: { value: Volume; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'soft', label: 'Soft' },
  { value: 'medium', label: 'Medium' },
  { value: 'loud', label: 'Loud' },
];

/** The reader's preferences, on a card tucked inside the back cover. */
export function SettingsCard({
  visible,
  settings,
  onChange,
  onClose,
  onTour,
  onCloseBook,
}: {
  visible: boolean;
  settings: Settings;
  onChange: (s: Settings) => void;
  onClose: () => void;
  onTour: () => void;
  onCloseBook: () => void;
}) {
  const { height } = useWindowDimensions();
  const update = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.dim} onPress={onClose}>
        <Pressable style={[styles.card, { maxHeight: height * 0.86 }]} onPress={() => {}}>
          <Paper seed={42} />
          {/* scrolls when a short screen or large iOS text makes it taller than the screen */}
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} bounces={false}>
          <Text style={styles.title}>Preferences</Text>
          <View style={styles.rule} />

          <Text style={styles.label}>Sound of the pages</Text>
          <View style={styles.choices}>
            {VOLUMES.map((v) => (
              <Choice
                key={v.value}
                label={v.label}
                selected={settings.volume === v.value}
                onPress={() => {
                  update({ volume: v.value });
                  play('flip'); // let them hear the new level
                }}
              />
            ))}
          </View>

          <Text style={styles.label}>Play sounds when the phone is on silent</Text>
          <View style={styles.choices}>
            <Choice label="No" selected={!settings.playInSilentMode} onPress={() => update({ playInSilentMode: false })} />
            <Choice label="Yes" selected={settings.playInSilentMode} onPress={() => update({ playInSilentMode: true })} />
          </View>

          <Text style={styles.label}>A gentle tap as each page lands</Text>
          <View style={styles.choices}>
            <Choice label="Off" selected={!settings.haptics} onPress={() => update({ haptics: false })} />
            <Choice label="On" selected={settings.haptics} onPress={() => update({ haptics: true })} />
          </View>

          <Text style={styles.label}>Power of the reading glass</Text>
          <View style={styles.choices}>
            {GLASS_POWERS.map((z) => (
              <Choice key={z} label={`${z.toFixed(1)}×`} selected={Math.abs(settings.glassZoom - z) < 0.01} onPress={() => update({ glassZoom: z })} />
            ))}
          </View>

          <Pressable onPress={onTour} style={styles.tour} hitSlop={8}>
            <Text style={styles.tourText}>❦ Show me around the book</Text>
          </Pressable>
          <Pressable onPress={onCloseBook} style={styles.tour} hitSlop={8}>
            <Text style={styles.tourText}>❦ Close the book</Text>
          </Pressable>

          <Pressable onPress={onClose} style={styles.done} hitSlop={10}>
            <Text style={styles.doneText}>close</Text>
          </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.choice, selected && styles.choiceOn]} hitSlop={4}>
      <Text style={[styles.choiceText, selected && styles.choiceTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(10,6,3,0.55)', justifyContent: 'center', padding: 24 },
  card: { overflow: 'hidden', borderRadius: 3, transform: [{ rotate: '0.8deg' }] },
  content: { padding: 24, paddingTop: 20 },
  title: { fontFamily: F.caps, fontSize: 26, color: C.ink, textAlign: 'center' },
  rule: { height: 1, backgroundColor: C.inkSoft, opacity: 0.45, marginTop: 6, marginBottom: 14 },
  label: { fontFamily: F.italic, fontSize: 16, color: C.inkSoft, marginTop: 10, marginBottom: 8 },
  choices: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  choice: { paddingVertical: 6, paddingHorizontal: 14, borderWidth: 1, borderColor: C.inkFaint, borderRadius: 3 },
  choiceOn: { backgroundColor: C.rubric, borderColor: C.rubric },
  choiceText: { fontFamily: F.body, fontSize: 16, color: C.ink },
  choiceTextOn: { color: C.paper },
  tour: { marginTop: 14, alignSelf: 'flex-start' },
  tourText: { fontFamily: F.italic, fontSize: 17, color: C.rubric, textDecorationLine: 'underline' },
  done: { alignSelf: 'center', marginTop: 18 },
  doneText: { fontFamily: F.hand, fontSize: 24, color: C.rubric },
});
