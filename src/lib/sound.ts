import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

const SOURCES = {
  flip: require('../../assets/sounds/flip.wav'),
  riffle: require('../../assets/sounds/riffle.wav'),
  cover: require('../../assets/sounds/cover.wav'),
};

export type SoundName = keyof typeof SOURCES;

const players: Partial<Record<SoundName, AudioPlayer>> = {};

export function preloadSounds() {
  (Object.keys(SOURCES) as SoundName[]).forEach((name) => {
    players[name] ??= createAudioPlayer(SOURCES[name]);
  });
}

export function play(name: SoundName) {
  const player = (players[name] ??= createAudioPlayer(SOURCES[name]));
  player.seekTo(0);
  player.play();
}
