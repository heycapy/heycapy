import { beforeEach, expect, it, vi } from "vitest";

const { saved, calls } = vi.hoisted(() => ({
  saved: new Map<string, string>(),
  calls: [] as string[],
}));
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
vi.mock("@/components/haptics", () => ({ tapFeedback: () => calls.push("tap") }));
vi.mock("expo-audio", () => ({
  setAudioModeAsync: async (mode: object) => void calls.push(JSON.stringify(mode)),
  createAudioPlayer: () => {
    calls.push("load");
    return {
      seekTo: async () => void calls.push("rewind"),
      play: () => calls.push("play"),
      remove: () => calls.push("remove"),
    };
  },
}));
for (const name of ["chime", "sparkle", "success", "harp"]) {
  vi.doMock(`../assets/sounds/${name}.wav`, () => ({ default: name }));
}

const settled = () => new Promise((done) => setTimeout(done));
const MIXES = '{"playsInSilentMode":false,"interruptionMode":"mixWithOthers"}';

async function fresh() {
  vi.resetModules();
  return import("@/buckets/tick-sound");
}

beforeEach(() => {
  saved.clear();
  calls.length = 0;
});

it("plays over music and stays silent with the phone, from the very first sound", async () => {
  const { playTickSound } = await fresh();
  playTickSound();
  await settled();
  expect(calls).toEqual(["tap", MIXES, "load", "rewind", "play"]);
  calls.length = 0;
  playTickSound();
  await settled();
  expect(calls).toEqual(["tap", "rewind", "play"]);
});

it("loads another sound once it is picked", async () => {
  const { playTickSound, prepareTickSound, saveTickSound } = await fresh();
  prepareTickSound();
  await settled();
  expect(calls).toEqual([MIXES, "load"]);
  saveTickSound("harp");
  playTickSound();
  await settled();
  expect(calls.slice(2)).toEqual(["tap", "remove", "load", "rewind", "play"]);
});

it("does nothing when it is off", async () => {
  const { playTickSound, prepareTickSound, saveTickSound } = await fresh();
  saveTickSound("off");
  prepareTickSound();
  playTickSound();
  await settled();
  expect(calls).toEqual([]);
});

it("starts on the chime, also when what was saved is unknown", async () => {
  const { savedTickSound } = await fresh();
  expect(savedTickSound()).toBe("chime");
  saved.set("tickSound", "gong");
  expect(savedTickSound()).toBe("chime");
});
