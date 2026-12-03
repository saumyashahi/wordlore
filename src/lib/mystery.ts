import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Entry, Index } from './dictionary';

/**
 * The Mystery Word: one sealed word a day, the same for everyone on the same date. Clues come
 * one at a time; a guess breaks the seal. The streak counts days solved in a row, and simply
 * starts again after a missed day.
 */

const KEY = 'wordlore.mystery.v1';
const DAY_MS = 86_400_000;

export type MysteryState = {
  day: number; // days since 1 Jan 1970, local time
  clues: number; // clues shown so far today (1 to 4)
  solved: boolean; // guessed today
  revealed: boolean; // seal broken today, by a guess or by giving up
  streak: number; // days solved in a row
  lastSolved: number; // day of the last solve
};

/** Today's date as a day number in the reader's own time zone. */
export function today(now = new Date()): number {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY_MS);
}

export function mysteryId(index: Index, day: number): number | null {
  return index.mystery.length ? index.mystery[day % index.mystery.length] : null;
}

export async function loadMystery(day: number): Promise<MysteryState> {
  const raw = await AsyncStorage.getItem(KEY);
  const saved = raw ? (JSON.parse(raw) as MysteryState) : null;
  if (saved && saved.day === day) return saved;
  // a new day: fresh seal; keep the streak only if yesterday was solved
  const streak = saved && saved.lastSolved === day - 1 ? saved.streak : 0;
  return { day, clues: 1, solved: false, revealed: false, streak, lastSolved: saved?.lastSolved ?? -1 };
}

export const saveMystery = (s: MysteryState) => AsyncStorage.setItem(KEY, JSON.stringify(s));

export function solve(s: MysteryState): MysteryState {
  if (s.solved) return s;
  return { ...s, solved: true, revealed: true, streak: s.lastSolved === s.day - 1 ? s.streak + 1 : 1, lastSolved: s.day };
}

// accented Latin letters, so "particulātus" is recognised as kin to "particulate"
const PLAIN: Record<string, string> = {};
'āáàäâãåą|a ēéèëêę|e īíìïî|i ōóòöôõø|o ūúùüû|u ȳýÿ|y çć|c ñń|n'.split(' ').forEach((group) => {
  const [accented, plain] = group.split('|');
  accented.split('').forEach((ch) => (PLAIN[ch] = plain));
});
const plain = (s: string) => s.toLowerCase().replace(/[^\x00-\x7f]/g, (ch) => PLAIN[ch] ?? ch);

/** Hide the word, and any word that shares its stem, inside a clue: "rūmor" and "rumour" both go. */
export function mask(text: string, word: string): string {
  const stem = word.length >= 5 ? word.slice(0, Math.max(4, word.length - 3)) : word;
  return text.replace(/[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]+/g, (tok) =>
    plain(tok).startsWith(stem) ? '_'.repeat(Math.min(tok.length, 8)) : tok,
  );
}

export type Clue = { label: string; text: string };

/** The clues, from vague to telling: shape, origin, meaning, first letter. */
export function cluesFor(entry: Entry): Clue[] {
  const word = entry.word;
  const [pos, senses] = entry.body[0];
  const clues: Clue[] = [{ label: 'Its shape', text: `${pos} · ${word.length} letters  ${'_ '.repeat(word.length).trim()}` }];
  if (entry.ety) clues.push({ label: 'Its origin', text: mask(entry.ety, word) });
  clues.push({ label: 'Its meaning', text: mask(senses[0], word) });
  clues.push({ label: 'Its first letter', text: `${word[0].toUpperCase()} ${'_ '.repeat(word.length - 1).trim()}` });
  return clues;
}
