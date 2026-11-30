import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';

export type Volume = 'off' | 'soft' | 'medium' | 'loud';
export type Settings = {
  volume: Volume;
  playInSilentMode: boolean;
  haptics: boolean;
  glassZoom: number;
  toured: boolean; // has seen the guided tour
};

export const GLASS_POWERS = [1.5, 2, 2.5, 3]; // presets offered in Settings
export const GLASS_RANGE = { min: 1.25, max: 3.5, step: 0.25 }; // what the knob can be turned to

export const VOLUME_LEVELS: Record<Volume, number> = { off: 0, soft: 0.35, medium: 0.7, loud: 1 };
export const DEFAULT_SETTINGS: Settings = { volume: 'loud', playInSilentMode: false, haptics: true, glassZoom: 2, toured: false };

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

/** The click of a detent as the glass's knob is turned. */
export function feelTick() {
  if (current.haptics) Haptics.selectionAsync();
}

export function feelSuccess() {
  if (current.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}
