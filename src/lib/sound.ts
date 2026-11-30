import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

// Real paper foley (CC0, Kenney Vleugels); see assets/sounds/LICENSE-kenney.txt
const SOURCES = {
  flip1: require('../../assets/sounds/flip1.m4a'),
  flip2: require('../../assets/sounds/flip2.m4a'),
  flip3: require('../../assets/sounds/flip3.m4a'),
  riffle: require('../../assets/sounds/riffle.m4a'),
  cover: require('../../assets/sounds/cover.m4a'),
};

type Source = keyof typeof SOURCES;
export type SoundName = 'flip' | 'riffle' | 'cover';

const players: Partial<Record<Source, AudioPlayer>> = {};
const FLIPS: Source[] = ['flip1', 'flip2', 'flip3'];
let lastFlip = -1;

export function preloadSounds() {
  (Object.keys(SOURCES) as Source[]).forEach((name) => {
    players[name] ??= createAudioPlayer(SOURCES[name]);
  });
}

/** Each page turn uses one of three recorded flips, never the same one twice in a row. */
function pick(name: SoundName): Source {
  if (name !== 'flip') return name;
  let i = Math.floor(Math.random() * FLIPS.length);
  if (i === lastFlip) i = (i + 1) % FLIPS.length;
  lastFlip = i;
  return FLIPS[i];
}

export function play(name: SoundName) {
  const source = pick(name);
  const player = (players[source] ??= createAudioPlayer(SOURCES[source]));
  player.seekTo(0);
  player.play();
}
