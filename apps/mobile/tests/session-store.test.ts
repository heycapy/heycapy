import { beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_KEY } from "@/auth/constants";
import { clearSession, readSession, saveSession } from "@/auth/session-store";

const keychain = vi.hoisted(() => ({ items: new Map<string, string>(), locked: false }));
vi.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
  getItemAsync: async (key: string) => {
    if (keychain.locked) throw new Error("keychain is locked");
    return keychain.items.get(key) ?? null;
  },
  setItemAsync: async (key: string, value: string) => void keychain.items.set(key, value),
  deleteItemAsync: async (key: string) => void keychain.items.delete(key),
}));

const SESSION = { token: "heycapy_abc", user: { id: 7, email: "me@heycapy.test" } };
beforeEach(() => {
  keychain.items.clear();
  keychain.locked = false;
});

describe("the saved session", () => {
  it("comes back as it was saved until it is cleared", async () => {
    expect(await readSession()).toBeNull();
    await saveSession(SESSION);
    expect(await readSession()).toEqual(SESSION);
    await clearSession();
    expect(await readSession()).toBeNull();
  });

  it("counts as signed out when it can't be read", async () => {
    for (const broken of ["not json", '{"token":""}', '{"token":"heycapy_abc"}']) {
      keychain.items.set(SESSION_KEY, broken);
      expect(await readSession()).toBeNull();
    }
    keychain.locked = true;
    expect(await readSession()).toBeNull();
  });
});
