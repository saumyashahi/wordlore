# Wordlore

A dictionary you read like an old book. Drag a page to turn it, tap the thumb-index tabs to riffle to a letter, and use the crimson ribbon to keep your place. Search is there too, tucked behind a magnifying glass.

Built with Expo (SDK 58), React Native Reanimated, and Gesture Handler.

## Run

```sh
npm install
npx expo start
```

Then scan the QR code with Expo Go on your phone.

## Sounds

The page, riffle, and cover sounds are synthesized by `scripts/gen_sounds.py` (Python standard library only):

```sh
python3 scripts/gen_sounds.py
```
