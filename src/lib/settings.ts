import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';

export type Volume = 'off' | 'soft' | 'medium' | 'loud';
export type Settings = { volume: Volume; playInSilentMode: boolean; haptics: boolean };

export const VOLUME_LEVELS: Record<Volume, number> = { off: 0, soft: 0.35, medium: 0.7, loud: 1 };
export const DEFAULT_SETTINGS: Settings = { volume: 'loud', playInSilentMode: false, haptics: true };

const KEY = 'wordlore.settings.v1';
let current: Settings = DEFAULT_SETTINGS;

export const getSettings = () => current;

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(KEY);
  return applySettings(raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULT_SETTINGS, false);
}

export function applySettings(next: Settings, persist = true): Settings {
  if (next.playInSilentMode !== current.playInSilentMode || !persist) {
    setAudioModeAsync({ playsInSilentMode: next.playInSilentMode });
  }
  current = next;
  if (persist) AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

/** A light tap of feedback, if the reader wants it. */
export function feel(style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) {
  if (current.haptics) Haptics.impactAsync(style);
}

export function feelSuccess() {
  if (current.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}
