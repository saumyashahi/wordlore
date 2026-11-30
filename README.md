# Wordlore

A dictionary you read like an old book: 100,000 words, fully offline, laid out in two columns on aged paper. Drag a page to turn it, tap the thumb-index tabs to riffle to a letter, and use the crimson ribbon to keep your place. Search is there too, tucked behind a magnifying glass.

Built with Expo (SDK 58), React Native Reanimated, Gesture Handler, and expo-sqlite.

## Run

```sh
npm install
npx expo start
```

Then scan the QR code with Expo Go on your phone.

## How the book works

- `assets/dictionary.db` is a bundled SQLite file. The app keeps only the headword list in memory and reads full entries a page at a time.
- Pagination happens up front without rendering: the app measures how many characters fit on a line at this screen size, then packs entries into two columns using each entry's stored character count (`src/lib/layout.ts`).
- Only the pages near the one you're reading are mounted.

## Rebuilding the dictionary

```sh
curl -LO https://kaikki.org/dictionary/English/kaikki.org-dictionary-English.jsonl.gz   # ~530 MB
curl -LO https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_full.txt
python3 -I scripts/build_dictionary.py kaikki.org-dictionary-English.jsonl.gz en_full.txt data/featured.json assets/dictionary.db
```

Bump `DB_NAME` in `App.tsx` after rebuilding so installed apps pick up the new file.

## Credits and licences

- **Definitions and etymologies:** [Wiktionary](https://en.wiktionary.org/), extracted by [kaikki.org](https://kaikki.org/) (wiktextract). CC BY-SA 4.0. `assets/dictionary.db` is shared under the same licence.
- **Word list:** [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave. CC BY-SA 4.0.
- **Sounds:** recorded book foley from Kenney's [RPG Audio](https://opengameart.org/content/50-rpg-sound-effects), CC0 (`assets/sounds/LICENSE-kenney.txt`). Built by `scripts/build_sounds.py`.
- **Fonts:** IM Fell English and Caveat via Google Fonts, SIL Open Font License.
