"""Exports assets/dictionary.db as small files for the web build (see src/lib/source.web.tsx).

  python3 -I scripts/export_web_data.py assets/dictionary.db <web-build-dir>/data

data/meta.json holds the headword index; data/e/<n>.json holds entries n*500 .. n*500+499.
"""
import json
import os
import sqlite3
import sys

CHUNK = 500  # must match source.web.tsx

db, out = sys.argv[1], sys.argv[2]
con = sqlite3.connect(db)
os.makedirs(os.path.join(out, 'e'), exist_ok=True)
meta = dict(con.execute('SELECT key, value FROM meta'))
with open(os.path.join(out, 'meta.json'), 'w', encoding='utf-8') as f:
    json.dump({k: meta[k] for k in ('words', 'lens', 'ranks', 'mystery') if k in meta}, f, ensure_ascii=False, separators=(',', ':'))
rows = con.execute('SELECT id, word, ipa, body, ety, example, featured, display FROM entries ORDER BY id').fetchall()
for n in range(0, len(rows), CHUNK):
    with open(os.path.join(out, 'e', f'{n // CHUNK}.json'), 'w', encoding='utf-8') as f:
        json.dump(rows[n:n + CHUNK], f, ensure_ascii=False, separators=(',', ':'))
total = sum(os.path.getsize(os.path.join(dp, fn)) for dp, _, fns in os.walk(out) for fn in fns)
print(f'{len(rows)} entries in {(len(rows) + CHUNK - 1) // CHUNK} chunks, {total / 1e6:.1f} MB -> {out}')
