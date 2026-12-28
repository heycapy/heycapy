import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PERSONALITY_TONES,
  type CapySettings,
  type CapySettingsPatch,
} from "@heycapy/core/capy/settings";
import type { Result } from "@/server/request";
import { capyApi, capyLine, createCapyChanges } from "@/settings/capy";

afterEach(() => vi.unstubAllGlobals());

const saved: CapySettings = { tone: "chill", customPrompt: "", emoji: true };

describe("the capy page's calls", () => {
  const api = capyApi("https://capy.test", "secret");

  it("loads and changes the settings with the phone's token", async () => {
    const fetched = vi.fn(async (_url: string, _init: RequestInit) => Response.json(saved));
    vi.stubGlobal("fetch", fetched);
    expect(await api.load()).toEqual({ ok: true, value: saved });
    expect(await api.change({ emoji: true })).toEqual({ ok: true, value: saved });
    const url = "https://capy.test/api/v1/settings/capy";
    const headers = { authorization: "Bearer secret" };
    expect(fetched.mock.calls).toMatchObject([
      [url, { method: "GET", headers }],
      [url, { method: "PATCH", headers, body: JSON.stringify({ emoji: true }) }],
    ]);
  });
});

describe("changing how capy talks", () => {
  function changes() {
    const answers: ((result: Result<CapySettings>) => void)[] = [];
    const send = vi.fn(
      (_patch: CapySettingsPatch) =>
        new Promise<Result<CapySettings>>((resolve) => void answers.push(resolve))
    );
    const onShow = vi.fn();
    return { change: createCapyChanges({ saved, send, onShow }), send, onShow, answers };
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  it("shows a change at once and sends the next one after the answer", async () => {
    const { change, send, onShow, answers } = changes();
    const first = change({ tone: "professional" });
    const second = change({ emoji: false });
    const both = { ...saved, tone: "professional", emoji: false } as const;
    expect(onShow).toHaveBeenLastCalledWith(both);
    await settle();
    expect(send.mock.calls).toEqual([[{ tone: "professional" }]]);

    answers[0]?.({ ok: true, value: { ...saved, tone: "professional" } });
    expect(await first).toBeUndefined();
    expect(onShow).toHaveBeenLastCalledWith(both);

    await settle();
    answers[1]?.({ ok: true, value: both });
    expect(await second).toBeUndefined();
    expect(onShow).toHaveBeenLastCalledWith(both);
  });

  it("goes back to what the server has when a change is refused", async () => {
    const { change, onShow, answers } = changes();
    const first = change({ emoji: false });
    const second = change({ tone: "custom", customPrompt: "be cruel" });
    await settle();
    answers[0]?.({ ok: true, value: { ...saved, emoji: false } });
    await first;
    await settle();
    answers[1]?.({ ok: false, error: "can't be used" });
    expect(await second).toBe("can't be used");
    expect(onShow).toHaveBeenLastCalledWith({ ...saved, emoji: false });
  });
});

describe("what capy says", () => {
  it("has its own line for every tone", () => {
    const lines = PERSONALITY_TONES.map((tone) => capyLine({ tone, emoji: false, written: false }));
    expect(new Set(lines).size).toBe(PERSONALITY_TONES.length);
  });

  it("only uses emoji when they are on", () => {
    const line = (emoji: boolean) => capyLine({ tone: "chill", emoji, written: false });
    expect(line(false)).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(line(true)).toMatch(/\p{Extended_Pictographic}/u);
  });

  it("asks for a custom style until there is one", () => {
    const line = (written: boolean) => capyLine({ tone: "custom", emoji: false, written });
    expect(line(false)).toBe("tell me how to sound");
    expect(line(true)).toBe("i'll talk the way you wrote");
  });
});
