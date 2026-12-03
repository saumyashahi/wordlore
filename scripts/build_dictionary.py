"""Builds the app's offline dictionary (assets/dictionary.db) from Wiktionary.

Data: English Wiktionary, extracted by kaikki.org (wiktextract), CC BY-SA 4.0 / GFDL.
      https://kaikki.org/dictionary/English/kaikki.org-dictionary-English.jsonl.gz
Word list: FrequencyWords en_full (hermitdave, CC BY-SA 4.0), used to rank words by how often people meet them.
Definitions for nouns, verbs, adjectives and adverbs: Open English WordNet 2025 (CC BY 4.0),
      https://github.com/globalwordnet/english-wordnet, whose senses come most-common first.

Usage:
  python3 -I scripts/build_dictionary.py <kaikki-en.jsonl.gz> <en_full.txt> <featured.json> <modern.json> <english-wordnet-2025.xml.gz> <out.db>

modern.json holds words of our own times (AI terms, current slang) with definitions written for
this book: new words get their own entries; a new sense of an old word is added beside its
traditional ones, labelled '(AI)' or '(slang)'.
"""
import gzip
import xml.etree.ElementTree as ET
import json
import random
import os
import re
import sqlite3
import sys

POS = {
    'noun': 'n.', 'verb': 'v.', 'adj': 'adj.', 'adv': 'adv.', 'prep': 'prep.', 'conj': 'conj.',
    'pron': 'pron.', 'intj': 'interj.', 'det': 'det.', 'num': 'num.', 'article': 'art.', 'particle': 'part.',
}
MAX_POS = 4
MAX_SENSES = 2
MAX_GLOSS = 100
MAX_ETY = 120
SKIP_TAGS = {'form-of', 'alt-of', 'misspelling', 'abbreviation', 'initialism', 'acronym', 'vulgar', 'offensive', 'slur', 'derogatory'}
WORD_RE = re.compile(r'^[a-z]{1,24}$')
DATED_TAGS = {'archaic', 'obsolete', 'dated', 'rare', 'historical', 'nonstandard', 'dialectal', 'poetic'}


def clip(text, limit):
    text = re.sub(r'\s+', ' ', text).strip()
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(' ', 1)[0].rstrip(',;:(')
    return cut + '…'


STORY_START = ('From ', 'Borrowed', 'Inherited', 'Learned', 'Coined', 'Named', 'Probably', 'Perhaps', 'Possibly',
               'Ultimately', 'Derived', 'Back-formation', 'Blend', 'Clipping', 'Calque', 'Onomatopoeic', 'Imitative')


def etymology(text, word):
    """First sentence or two of the origin story, kept short."""
    if not text:
        return None
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    if lines and lines[0] == 'Etymology tree':
        # a diagram of ancestor forms comes first, ending with "English <word>"
        end = next((i for i, l in enumerate(lines) if l == f'English {word}'), None)
        lines = lines[end + 1:] if end is not None else [l for l in lines[1:] if len(l) > 40]
    if not lines:
        return None
    first = lines[0]
    if len(first) < 12 or first.lower().startswith(('see ', 'unknown', 'uncertain')) and len(first) < 30:
        return None
    sentences = re.split(r'(?<=[.;])\s+', first)
    start = next((i for i, s in enumerate(sentences) if s.startswith(STORY_START)), 0)
    sentences = sentences[start:]
    out = sentences[0]
    for s in sentences[1:]:
        if len(out) + len(s) + 1 > MAX_ETY:
            break
        out += ' ' + s
    return clip(out, MAX_ETY)


def ipa(sounds):
    best = None
    for s in sounds or []:
        if 'ipa' not in s:
            continue
        tags = set(s.get('tags') or [])
        if tags & {'Received-Pronunciation', 'General-American', 'UK', 'US'}:
            return s['ipa']
        best = best or s['ipa']
    return best


def good_sense(s):
    tags = set(s.get('tags') or [])
    return s.get('glosses') and not s.get('form_of') and not s.get('alt_of') and not (tags & SKIP_TAGS)


CIRCULAR = re.compile(
    r"^(something|someone|one|a person|that|anything) (that|which|who) (is|are|has been) \w+ed\b"
    r"|^(the )?(act|process|action|state|condition|quality|result|fact) of (being )?\w+(ing|ed|ness)?\b"
    r"|^(of|in|with|from),? (or|and) relating to\b"
    r"|^of,? relating to,? or\b|^relating to\b|^pertaining to\b"
    r"|^in an? \w+ (manner|way)\b|^the quality of being\b|^characterized by\b",
    re.I,
)


def circular(gloss, word):
    """Definitions that only point back at the word ("Something that is exported.")."""
    stem = word[: max(4, len(word) - 3)].lower()
    return bool(CIRCULAR.match(gloss)) and (stem in gloss.lower() or len(gloss) < 45)


def near_duplicate(gloss, chosen):
    """Wiktionary often splits one sense into near-identical variants; keep only the first."""
    def head(g):
        words = g.lower().rstrip('.').split()
        two = ' '.join(words[:2])
        return two if len(two) >= 14 else ' '.join(words[:3])  # "electromagnetic radiation…" vs "to make…"
    return any(head(c) == head(gloss) for c in chosen)


# reading order on the page: noun, verb, adjective, adverb, then everything else as Wiktionary lists it
POS_ORDER = ['n.', 'v.', 'adj.', 'adv.']


def choose_senses(word, by_pos):
    """
    Walk the parts of speech in POS_ORDER, keep the clearest two senses of each (one for a third
    part of speech), and skip a part of speech whose senses only restate the word when the word
    has a real definition elsewhere.
    """
    ordered = sorted(by_pos.items(), key=lambda kv: POS_ORDER.index(kv[0]) if kv[0] in POS_ORDER else len(POS_ORDER))
    has_real = any(not circular(g, word) for _, gs in ordered for g in gs)
    out = []
    for abbr, glosses in ordered:
        if len(out) == MAX_POS:
            break
        good = [g for g in glosses if not circular(g, word)]
        if has_real and not good:
            continue
        chosen = []
        for g in good + [g for g in glosses if circular(g, word)]:
            if len(chosen) == (MAX_SENSES if len(out) < 2 else 1):
                break
            if not near_duplicate(g, chosen):
                chosen.append(g)
        out.append([abbr, chosen])
    return out


TARGET_WORDS = 100_000
LITERARY_WORDS = 12_000  # of the target: rare but well-documented words, beyond the frequency list
LITERARY_RANK = 2_000_000


def select_words(dump, rank):
    """
    First pass over the dump: every English lemma with at least one real, non-obsolete sense.
    Keep the most frequent ones, plus a share of rarer words that Wiktionary documents well
    (an origin and a pronunciation), preferring those with more senses.
    """
    meta = {}  # word -> [has_origin, has_ipa, senses, obsolete_only]
    with gzip.open(dump, 'rt', encoding='utf-8') as f:
        for line in f:
            d = json.loads(line)
            w = d.get('word')
            if d.get('lang_code') != 'en' or d.get('pos') not in POS or not WORD_RE.match(w or ''):
                continue
            good = [s for s in d.get('senses', []) if good_sense(s)]
            if not good:
                continue
            m = meta.setdefault(w, [False, False, 0, True])
            m[0] |= bool(d.get('etymology_text'))
            m[1] |= any('ipa' in x for x in d.get('sounds') or [])
            m[2] += len(good)
            m[3] &= all('obsolete' in (s.get('tags') or []) for s in good)
    live = {w: m for w, m in meta.items() if not m[3]}
    common = sorted((w for w in live if w in rank), key=rank.get)[: TARGET_WORDS - LITERARY_WORDS]
    literary = sorted((w for w, m in live.items() if w not in rank and m[0] and m[1]), key=lambda w: -live[w][2])
    print(f'{len(meta)} lemmas; {len(common)} common + {min(LITERARY_WORDS, len(literary))} literary')
    return set(common) | set(literary[:LITERARY_WORDS])


WN_POS = {'n': 'n.', 'v': 'v.', 'a': 'adj.', 's': 'adj.', 'r': 'adv.'}
MAX_EXAMPLE = 60  # a WordNet example is added only when the entry has none and it is this short


def load_wordnet(path):
    """word -> {pos abbreviation: [(definition, example)]}, senses in WordNet's order (most common first)."""
    synsets, entries = {}, []
    with gzip.open(path, 'rb') as f:
        for _, el in ET.iterparse(f, events=('end',)):
            if el.tag == 'Synset':
                d = el.find('Definition')
                ex = el.find('Example')
                synsets[el.get('id')] = (d.text if d is not None else None, ex.text if ex is not None else None)
                el.clear()
            elif el.tag == 'LexicalEntry':
                lemma = el.find('Lemma')
                entries.append((lemma.get('writtenForm'), lemma.get('partOfSpeech'), [s.get('synset') for s in el.findall('Sense')]))
                el.clear()
    out = {}
    for form, pos, senses in entries:
        if pos not in WN_POS:
            continue
        group = out.setdefault(form.lower(), {}).setdefault(WN_POS[pos], [])
        group.extend(synsets[s] for s in senses if s in synsets and synsets[s][0])
    return out


def wn_gloss(text):
    """WordNet writes 'having the skill to do something'; print it as a dictionary sentence."""
    text = clip(text.strip().rstrip(';'), MAX_GLOSS)
    m = re.match(r'^(\([^)]*\)\s*)?(.)', text)
    if m:
        i = m.start(2)
        text = text[:i] + text[i].upper() + text[i + 1:]
    return text if text.endswith(('.', '…', '?', '!')) else text + '.'


def weak(gloss, word):
    """A definition a reader would stumble on: cut off, circular, or a wall of text."""
    return gloss.endswith('…') or circular(gloss, word) or len(gloss) > 95


STOP = set('a an the of or and to in on by for with as at from that which who is are be being its it this any one can about into such used usually especially other some more has have having'.split())


def keywords(text):
    """Content words, roughly stemmed, for judging whether two definitions mean the same thing."""
    return {w[:5] for w in re.findall(r"[a-z]+", text.lower()) if w not in STOP and len(w) > 2}


def best_match(gloss, options, taken):
    """The WordNet definition that shares the most meaning with a Wiktionary one, if any shares enough."""
    want = keywords(gloss)
    scored = []
    for i, (d, _) in enumerate(options):
        if i in taken:
            continue
        have = keywords(d)
        overlap = len(want & have) / max(1, min(len(want), len(have)))
        scored.append((overlap, i))
    best = max(scored, default=(0, None))
    return best[1] if best[0] >= 0.3 else None


def apply_wordnet(words, wordnet):
    """
    WordNet's sense order isn't by frequency (this edition has no usage counts), so Wiktionary keeps
    its order: each Wiktionary sense is swapped for the WordNet definition that means the same thing,
    when one does and Wiktionary's is weak. A part of speech with a single WordNet meaning takes it.
    """
    replaced = 0
    for w, e in words.items():
        wn = wordnet.get(w)
        if not wn:
            continue
        changed = False
        for group in e['pos']:
            abbr, senses = group
            options = wn.get(abbr)
            if not options:
                continue
            # one WordNet meaning can't be the wrong one: take it if it matches, or if Wiktionary's is cut off
            if len(options) == 1 and senses and (senses[0].endswith('…') or best_match(senses[0], options, set()) is not None):
                group[1] = [wn_gloss(options[0][0])]
                changed = True
                continue
            taken, out = set(), []
            for g in senses:
                i = best_match(g, options, taken) if weak(g, w) else None
                if i is not None:
                    taken.add(i)
                    out.append(wn_gloss(options[i][0]))
                    changed = True
                elif not weak(g, w) or not out:
                    out.append(g)  # keep Wiktionary's when it reads well, or when it's all we have
            group[1] = out
        if changed:
            replaced += 1
    return replaced


MODERN_RANK = 9000  # modern words surface in suggestions like fairly common ones


def add_modern(words, rank, modern):
    for m in modern:
        w = m['word']
        if m.get('add_sense') and w in words:
            # keep the traditional first meaning first; the modern sense comes second
            sense = [f"({m['label']}) {x}" for x in m['senses']]
            group = next((g for g in words[w]['pos'] if g[0] == m['pos']), None)
            if group:
                group[1] = group[1][:1] + sense + group[1][1:2]
            else:
                words[w]['pos'].insert(1, [m['pos'], sense])
            words[w]['modern'] = True
            continue
        base = words.get(w, {})
        words[w] = {
            'ipa': base.get('ipa') or m.get('say'),
            'ety': m.get('origin') or base.get('ety'),
            'pos': [[m['pos'], m['senses']]],
            'example': m.get('example'),
            'modern': True,
            'display': m.get('display'),
        }
        rank[w] = min(rank.get(w, MODERN_RANK), MODERN_RANK)


def main(dump, freq_path, featured_path, modern_path, wordnet_path, out_path):
    rank = {}  # word -> position in the frequency list (0 = most common)
    with open(freq_path, encoding='utf-8') as f:
        for line in f:
            w = line.split(' ', 1)[0]
            if WORD_RE.match(w):
                rank.setdefault(w, len(rank))
    featured = {e['word']: e for e in json.load(open(featured_path, encoding='utf-8'))}
    modern = json.load(open(modern_path, encoding='utf-8'))
    wanted = select_words(dump, rank) | set(featured) | {m['word'] for m in modern}
    for i, w in enumerate(sorted((w for w in wanted if w not in rank), key=lambda w: w)):
        rank[w] = LITERARY_RANK + i  # rare words sort after every common one in suggestions

    # word -> {ipa, ety, pos: {abbr: [all candidate glosses, in Wiktionary order]}}
    words = {}
    with gzip.open(dump, 'rt', encoding='utf-8') as f:
        for line in f:
            d = json.loads(line)
            w = d.get('word')
            if w not in wanted or d.get('lang_code') != 'en' or d.get('pos') not in POS:
                continue
            good = [x for x in d.get('senses', []) if good_sense(x)]
            # current senses first; archaic, dated, rare and the like after them
            good.sort(key=lambda x: bool(set(x.get('tags') or []) & DATED_TAGS))
            glosses = [clip(x['glosses'][-1], MAX_GLOSS) for x in good]
            if not glosses:
                continue
            e = words.setdefault(w, {'ipa': None, 'ety': None, 'pos': {}})
            e['ipa'] = e['ipa'] or ipa(d.get('sounds'))
            e['ety'] = e['ety'] or etymology(d.get('etymology_text'), w)
            e['pos'].setdefault(POS[d['pos']], []).extend(glosses)

    for w, e in words.items():
        e['pos'] = choose_senses(w, e['pos'])

    print(f'WordNet definitions for {apply_wordnet(words, load_wordnet(wordnet_path))} words')
    add_modern(words, rank, modern)

    for w, fe in featured.items():
        words[w] = {
            'ipa': words.get(w, {}).get('ipa'),
            'ety': fe.get('origin'),
            'pos': [[fe['pos'], fe['senses']]],
            'example': fe.get('example'),
            'featured': 1,
        }

    if os.path.exists(out_path):
        os.remove(out_path)
    db = sqlite3.connect(out_path)
    db.execute('PRAGMA page_size = 4096')
    db.execute(
        'CREATE TABLE entries (id INTEGER PRIMARY KEY, word TEXT NOT NULL, ipa TEXT, body TEXT NOT NULL,'
        ' ety TEXT, example TEXT, featured INTEGER NOT NULL DEFAULT 0, len INTEGER NOT NULL,'
        ' rank INTEGER NOT NULL, display TEXT)'  # featured: 1 = a word with a story, 2 = a word of our times
    )
    rows = []
    for i, w in enumerate(sorted(words)):
        e = words[w]
        body = json.dumps(e['pos'], ensure_ascii=False, separators=(',', ':'))
        # characters as rendered on the page; the app uses this to paginate without measuring
        text_len = len(w) + len(e['ipa'] or '') + sum(len(p) + sum(len(s) + 4 for s in ss) for p, ss in e['pos'])
        text_len += len(e['ety'] or '') + len(e.get('example') or '')
        # story words aren't common, but deserve to surface in suggestions
        r = rank[w] if not e.get('featured') else min(rank[w], 8000)
        mark = 1 if e.get('featured') else 2 if e.get('modern') else 0
        rows.append((i, w, e['ipa'], body, e['ety'], e.get('example'), mark, text_len, r, e.get('display')))
    db.executemany('INSERT INTO entries VALUES (?,?,?,?,?,?,?,?,?,?)', rows)
    db.execute('CREATE UNIQUE INDEX entries_word ON entries(word)')
    # the app needs every headword, length and rank at start-up: one row loads far faster than 100k
    db.execute('CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
    # the Mystery Word pool: familiar-but-interesting single words with an origin worth a clue,
    # shuffled once (fixed seed) so each day brings a different one
    journey = re.compile(r'\b(Latin|Greek|Old Norse|Old French|Arabic|Persian|Sanskrit|Hindi|Italian|Spanish|'
                         r'Portuguese|Dutch|Old English|Nahuatl|Malay|Turkish|Hebrew|Japanese|Chinese|Czech|Gaulish)\b')
    giveaway = re.compile(r'\+|equivalent to|surface analysis|Unknown|uncertain|named after|eponym', re.I)
    pool = [r[0] for r in rows
            if r[6] != 2 and re.fullmatch(r'[a-z]{5,12}', r[1]) and r[4] and len(r[4]) >= 60
            and (r[6] == 1 or (3000 <= r[8] <= 60000 and journey.search(r[4]) and not giveaway.search(r[4])))]
    random.Random(2026).shuffle(pool)
    print(f'{len(pool)} mystery words')
    db.executemany('INSERT INTO meta VALUES (?, ?)', [
        ('words', '\n'.join(r[1] for r in rows)),
        ('lens', ','.join(str(r[7]) for r in rows)),
        ('ranks', ','.join(str(r[8]) for r in rows)),
        ('mystery', ','.join(map(str, pool))),
    ])
    db.commit()
    db.execute('VACUUM')
    db.close()
    print(f'{len(rows)} entries, {sum(1 for r in rows if r[4])} with origins, {os.path.getsize(out_path) / 1e6:.1f} MB -> {out_path}')


if __name__ == '__main__':
    main(*sys.argv[1:7])
