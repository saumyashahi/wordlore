import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { getSettings, VOLUME_LEVELS } from './settings';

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

const VOICES = 2; // players per sound, so quick turns can overlap
const FLIPS: Source[] = ['flip1', 'flip2', 'flip3'];

type Voice = { player: AudioPlayer; busy: boolean };
const voices: Partial<Record<Source, Voice[]>> = {};
let lastFlip = -1;

/**
 * Each voice is rewound as soon as it finishes, so the next play() starts
 * immediately instead of waiting on a seek.
 */
function voicesFor(source: Source): Voice[] {
  return (voices[source] ??= Array.from({ length: VOICES }, () => {
    const voice: Voice = { player: createAudioPlayer(SOURCES[source]), busy: false };
    voice.player.addListener('playbackStatusUpdate', (s) => {
      if (s.didJustFinish) {
        voice.player.pause();
        voice.player.seekTo(0);
        voice.busy = false;
      }
    });
    return voice;
  }));
}

export function preloadSounds() {
  (Object.keys(SOURCES) as Source[]).forEach(voicesFor);
}

function pick(name: SoundName): Source {
  if (name !== 'flip') return name;
  let i = Math.floor(Math.random() * FLIPS.length);
  if (i === lastFlip) i = (i + 1) % FLIPS.length;
  lastFlip = i;
  return FLIPS[i];
}

export function play(name: SoundName) {
  const volume = VOLUME_LEVELS[getSettings().volume];
  if (volume === 0) return;
  const pool = voicesFor(pick(name));
  const voice = pool.find((v) => !v.busy) ?? pool[0];
  if (voice.busy) voice.player.seekTo(0); // every voice is mid-sound: restart the oldest
  voice.busy = true;
  voice.player.volume = volume;
  voice.player.play();
}
