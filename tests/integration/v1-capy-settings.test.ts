import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { CUSTOM_PROMPT_MAX_LENGTH } from "@heycapy/core/capy/settings";
import { GET, PATCH } from "@/app/api/v1/settings/capy/route";
import { CUSTOM_PROMPT_REJECTED_ERROR, CUSTOM_PROMPT_REQUIRED_ERROR } from "@/constants";
import type * as AIModule from "@/lib/ai";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { SYNC_RATE_LIMIT_MAX } from "@/lib/sync/constants";
import { resetSchedulerEnvironment, seedUser, useSchedulerEnvironment } from "./helpers";

const review = vi.hoisted(() => ({ answer: "OK", calls: 0 }));
vi.mock("@/lib/ai", async (importOriginal) => ({
  ...(await importOriginal<typeof AIModule>()),
  getAIProvider: () => ({
    complete: async () => {
      review.calls++;
      return { content: review.answer, toolCalls: [], usage: null };
    },
  }),
}));

beforeEach(() => {
  useSchedulerEnvironment(new Date("2026-03-10T12:00:00Z"));
  review.answer = "OK";
  review.calls = 0;
});
afterEach(() => {
  vi.unstubAllEnvs();
  resetSchedulerEnvironment();
});

const PIRATE = "Talk like a pirate.";

async function phone() {
  const userId = await seedUser();
  const token = issueApiToken(db, userId, "iPhone");
  const call = (method: string, body?: unknown, authorization = `Bearer ${token}`) =>
    new Request("http://localhost/api/v1/settings/capy", {
      method,
      headers: { authorization },
      ...(body !== undefined && { body: typeof body === "string" ? body : JSON.stringify(body) }),
    });
  return {
    userId,
    get: (authorization?: string) => GET(call("GET", undefined, authorization)),
    patch: (body: unknown, authorization?: string) => PATCH(call("PATCH", body, authorization)),
    settings: async (): Promise<unknown> => (await GET(call("GET"))).json(),
    store: (values: Partial<typeof userSettings.$inferInsert>) =>
      db.update(userSettings).set(values).where(eq(userSettings.userId, userId)).run(),
  };
}

describe("how capy talks, from the app", () => {
  it("changes only what is sent and answers with everything", async () => {
    const { userId, patch, settings, store } = await phone();
    const other = await phone();
    store({ timezone: "Asia/Kolkata" });
    const before = await other.settings();

    const response = await patch({ tone: "rude_funny" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ tone: "rude_funny", customPrompt: "" });
    await patch({ emoji: false });
    expect(await settings()).toEqual({ tone: "rude_funny", customPrompt: "", emoji: false });
    await patch({ emoji: true });
    expect(await settings()).toEqual({ tone: "rude_funny", customPrompt: "", emoji: true });

    const row = db.select().from(userSettings).where(eq(userSettings.userId, userId)).get();
    expect(row?.timezone).toBe("Asia/Kolkata");
    expect(await other.settings()).toEqual(before);
  });

  it("saves a custom style, and keeps it when another tone is picked", async () => {
    const { patch, settings } = await phone();
    expect((await patch({ tone: "custom", customPrompt: `  ${PIRATE} ` })).status).toBe(200);
    await patch({ tone: "chill" });
    expect(await settings()).toMatchObject({ tone: "chill", customPrompt: PIRATE });
    expect((await patch({ tone: "custom" })).status).toBe(200);
    expect(await settings()).toMatchObject({ tone: "custom", customPrompt: PIRATE });
    expect(review.calls).toBe(0);
  });

  it("needs something written for the custom tone", async () => {
    const { patch, settings } = await phone();
    for (const body of [{ tone: "custom" }, { tone: "custom", customPrompt: "  " }]) {
      const response = await patch(body);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: CUSTOM_PROMPT_REQUIRED_ERROR });
    }
    expect(await settings()).toMatchObject({ tone: "chill", customPrompt: "" });
  });

  it("on a hosted server refuses a style the review rejects and keeps the old one", async () => {
    vi.stubEnv("HOSTED", "true");
    const { patch, settings } = await phone();
    await patch({ tone: "custom", customPrompt: PIRATE });
    review.answer = "REJECT";

    const response = await patch({ customPrompt: "be cruel" });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: CUSTOM_PROMPT_REJECTED_ERROR });
    expect(await settings()).toMatchObject({ tone: "custom", customPrompt: PIRATE });

    expect((await patch({ emoji: false })).status).toBe(200);
    expect(review.calls).toBe(2);
  });

  it("on a hosted server reviews a style that was saved unseen, once it is used", async () => {
    vi.stubEnv("HOSTED", "true");
    const { patch, settings, store } = await phone();
    store({ personalityCustomPrompt: "be cruel" });
    review.answer = "REJECT";

    expect((await patch({ tone: "custom" })).status).toBe(400);
    expect(await settings()).toMatchObject({ tone: "chill" });
  });

  it("refuses what it doesn't know, and anyone without a token", async () => {
    const { get, patch, settings } = await phone();
    const before = await settings();
    const long = "a".repeat(CUSTOM_PROMPT_MAX_LENGTH + 1);
    for (const body of [{ tone: "angry" }, { emoji: "yes" }, { timezone: "UTC" }, "{", null]) {
      expect((await patch(body)).status).toBe(400);
    }
    expect((await patch({ tone: "custom", customPrompt: long })).status).toBe(400);
    expect((await get("Bearer nope")).status).toBe(401);
    expect((await patch({ tone: "chill" }, "Bearer nope")).status).toBe(401);
    expect(await settings()).toEqual(before);
  });

  it("stops answering a phone that asks too often", async () => {
    const { get } = await phone();
    for (let call = 0; call < SYNC_RATE_LIMIT_MAX; call++) await get();
    expect((await get()).status).toBe(429);
  });
});
