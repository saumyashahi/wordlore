import type { Entry } from '../data/words';

type ApiResult = {
  word: string;
  phonetic?: string;
  origin?: string;
  meanings: { partOfSpeech: string; definitions: { definition: string; example?: string }[] }[];
};

const POS: Record<string, string> = { noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.' };

/** Looks a word up in the free online dictionary; null when it isn't a known word. */
export async function lookupWord(word: string): Promise<Entry | null> {
  if (!/^[a-z][a-z' -]{0,40}$/i.test(word)) return null;
  const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`lookup failed: ${res.status}`);
  const [first] = (await res.json()) as ApiResult[];
  const meaning = first.meanings[0];
  const defs = meaning.definitions.slice(0, 2);
  return {
    word: first.word,
    say: first.phonetic ?? '',
    pos: POS[meaning.partOfSpeech] ?? meaning.partOfSpeech,
    senses: defs.map((d) => d.definition),
    example: defs.find((d) => d.example)?.example,
    origin: first.origin,
  };
}
