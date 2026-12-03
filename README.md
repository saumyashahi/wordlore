# Wordlore

**An old-school dictionary you read like a real book.** Pages fold under your finger, a ribbon keeps your
place, a brass reading glass magnifies the small print, and a new Mystery Word is sealed in wax each day.
100,000 words with their origins, fully offline. No ads, no tracking.

## Try it

**Android:** on your phone, tap [**Download Wordlore.apk**](https://github.com/saumyashahi/wordlore/releases/latest/download/Wordlore.apk),
open the file, and allow "install unknown apps" when asked.

**iPhone (or Android) using a computer:**

1. Install [Node.js 22](https://nodejs.org) on your computer, and the free **Expo Go** app on your phone.
2. Run:
   ```sh
   git clone https://github.com/saumyashahi/wordlore.git
   cd wordlore
   npm install
   npx expo start
   ```
3. Scan the QR code with your phone's camera (iPhone) or with Expo Go (Android).
   Your phone and computer must be on the same Wi-Fi.

The first load takes about a minute.

## How to use it

| | |
|---|---|
| Turn a page | Drag from the right edge, or tap the right / left edge |
| Find a word | Tap a letter tab, then the next letters (m → a → n), or tap **seek** and type |
| Bookmark | Long-press the red ribbon's tail to mark a page; tap it to return |
| Zoom | Tap the glass with a **+**, drag it by its handle, turn its brass screw |
| Mystery Word | Tap the wax seal, take clues, guess the word |
| Close the book | Turn back past the title page |

## Credits

Definitions and origins: [Wiktionary](https://en.wiktionary.org) via [kaikki.org](https://kaikki.org) (CC BY-SA 4.0)
and [Open English WordNet](https://github.com/globalwordnet/english-wordnet) (CC BY 4.0). Word frequencies:
[FrequencyWords](https://github.com/hermitdave/FrequencyWords) (CC BY-SA 4.0). Page sounds: Kenney (CC0).
Fonts: IM Fell English, EB Garamond, Caveat (SIL OFL). [Privacy policy](https://saumyashahi.github.io/wordlore/privacy.html):
it collects nothing.

Developers: the scripts that build the dictionary, sounds, textures and icon are in [`scripts/`](scripts).
