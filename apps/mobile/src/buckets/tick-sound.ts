import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import Storage from "expo-sqlite/kv-store";
import chime from "../../assets/sounds/chime.wav";
import harp from "../../assets/sounds/harp.wav";
import sparkle from "../../assets/sounds/sparkle.wav";
import success from "../../assets/sounds/success.wav";
import { tapFeedback } from "@/components/haptics";
import {
  DEFAULT_TICK_SOUND,
  TICK_SOUND_KEY,
  TICK_SOUND_OFF,
  TICK_SOUNDS,
  type TickSound,
} from "./constants";

// The web's own sounds, recorded from src/lib/sounds
const FILES = { chime, sparkle, success, harp };

export function savedTickSound(): TickSound {
  const saved = Storage.getItemSync(TICK_SOUND_KEY);
  return TICK_SOUNDS.find((sound) => sound === saved) ?? DEFAULT_TICK_SOUND;
}

export function saveTickSound(sound: TickSound): void {
  Storage.setItemSync(TICK_SOUND_KEY, sound);
}

let quiet: Promise<void> | undefined;
let loaded: { file: number; player: AudioPlayer } | undefined;

async function load(sound: Exclude<TickSound, "off">): Promise<AudioPlayer> {
  // Without it, playing would stop the person's music and ignore the silent switch
  quiet ??= setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers" });
  await quiet;
  const file = FILES[sound];
  if (loaded?.file !== file) {
    loaded?.player.remove();
    loaded = { file, player: createAudioPlayer(file) };
  }
  return loaded.player;
}

// So the first tick sounds right away
export function prepareTickSound(): void {
  const sound = savedTickSound();
  if (sound !== TICK_SOUND_OFF) load(sound).catch(() => undefined);
}

export function playTickSound(): void {
  const sound = savedTickSound();
  if (sound === TICK_SOUND_OFF) return;
  tapFeedback();
  // A tick works without its sound too
  load(sound)
    .then(async (player) => {
      await player.seekTo(0);
      player.play();
    })
    .catch(() => undefined);
}
