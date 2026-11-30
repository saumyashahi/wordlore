"""Builds the app's offline dictionary (assets/dictionary.db) from Wiktionary.

Data: English Wiktionary, extracted by kaikki.org (wiktextract), CC BY-SA 4.0 / GFDL.
      https://kaikki.org/dictionary/English/kaikki.org-dictionary-English.jsonl.gz
Word list: FrequencyWords en_50k (hermitdave, CC BY-SA 4.0), used to keep the book to words people meet.

Usage:
  python3 -I scripts/build_dictionary.py <kaikki-en.jsonl.gz> <en_50k.txt> <featured.json> <out.db>
"""
import gzip
import json
import os
import re
import sqlite3
import sys

POS = {
    'noun': 'n.', 'verb': 'v.', 'adj': 'adj.', 'adv': 'adv.', 'prep': 'prep.', 'conj': 'conj.',
    'pron': 'pron.', 'intj': 'interj.', 'det': 'det.', 'num': 'num.', 'article': 'art.', 'particle': 'part.',
}
MAX_POS = 2
MAX_SENSES = 2
MAX_GLOSS = 100
MAX_ETY = 120
SKIP_TAGS = {'form-of', 'alt-of', 'misspelling', 'abbreviation', 'initialism', 'acronym', 'vulgar', 'offensive', 'slur', 'derogatory'}
WORD_RE = re.compile(r'^[a-z]{1,24}$')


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


def main(dump, freq_path, featured_path, out_path):
    wanted = set()
    with open(freq_path, encoding='utf-8') as f:
        for line in f:
            w = line.split(' ', 1)[0]
            if WORD_RE.match(w):
                wanted.add(w)
    featured = {e['word']: e for e in json.load(open(featured_path, encoding='utf-8'))}
    wanted |= set(featured)

    words = {}  # word -> {ipa, ety, pos: [(abbr, [senses])]}
    with gzip.open(dump, 'rt', encoding='utf-8') as f:
        for line in f:
            d = json.loads(line)
            w = d.get('word')
            if w not in wanted or d.get('lang_code') != 'en' or d.get('pos') not in POS:
                continue
            senses = []
            for s in d.get('senses', []):
                if not good_sense(s):
                    continue
                g = clip(s['glosses'][-1], MAX_GLOSS)
                if g not in senses:
                    senses.append(g)
                if len(senses) == MAX_SENSES:
                    break
            if not senses:
                continue
            e = words.setdefault(w, {'ipa': None, 'ety': None, 'pos': []})
            e['ipa'] = e['ipa'] or ipa(d.get('sounds'))
            e['ety'] = e['ety'] or etymology(d.get('etymology_text'), w)
            abbr = POS[d['pos']]
            existing = next((p for p in e['pos'] if p[0] == abbr), None)
            if existing:
                existing[1].extend(x for x in senses if x not in existing[1])
                del existing[1][MAX_SENSES:]
            elif len(e['pos']) < MAX_POS:
                e['pos'].append([abbr, senses])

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
        ' ety TEXT, example TEXT, featured INTEGER NOT NULL DEFAULT 0, len INTEGER NOT NULL)'
    )
    rows = []
    for i, w in enumerate(sorted(words)):
        e = words[w]
        body = json.dumps(e['pos'], ensure_ascii=False, separators=(',', ':'))
        # characters as rendered on the page; the app uses this to paginate without measuring
        text_len = len(w) + len(e['ipa'] or '') + sum(len(p) + sum(len(s) + 4 for s in ss) for p, ss in e['pos'])
        text_len += len(e['ety'] or '') + len(e.get('example') or '')
        rows.append((i, w, e['ipa'], body, e['ety'], e.get('example'), e.get('featured', 0), text_len))
    db.executemany('INSERT INTO entries VALUES (?,?,?,?,?,?,?,?)', rows)
    db.execute('CREATE UNIQUE INDEX entries_word ON entries(word)')
    db.commit()
    db.execute('VACUUM')
    db.close()
    print(f'{len(rows)} entries, {sum(1 for r in rows if r[4])} with origins, {os.path.getsize(out_path) / 1e6:.1f} MB -> {out_path}')


if __name__ == '__main__':
    main(*sys.argv[1:5])
