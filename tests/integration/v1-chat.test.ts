import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { ChatEvent } from "@heycapy/core/capy/chat";
import { GET as creditsGET } from "@/app/api/v1/chat/credits/route";
import { DELETE, GET as chatGET } from "@/app/api/v1/chat/[id]/route";
import { GET, POST } from "@/app/api/v1/chat/route";
import { CREDITS_FREE_GRANT, NO_AI_APP_ERROR, OUT_OF_CREDITS_APP_ERROR } from "@/constants";
import type * as AIModule from "@/lib/ai";
import type { AgentMessage, ToolCall } from "@/lib/ai/types";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { creditBalance, creditsLeft, grantPurchasedCredits } from "@/lib/credits";
import { db } from "@/lib/db";
import { chatMessages, chatSessions, creditLedger, items } from "@/lib/db/schema";
import { dataEvents } from "@/lib/events";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

const ranOut = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@/lib/credits/ran-out", () => ({ emailIfCreditsRanOut: ranOut }));

type Reply = { content: string; toolCalls?: ToolCall[] } | Error;
const ai = vi.hoisted(() => ({
  replies: [] as unknown[],
  asked: [] as unknown[],
}));
vi.mock("@/lib/ai", async (importOriginal) => {
  const real = await importOriginal<typeof AIModule>();
  return {
    ...real,
    getAIProvider: (...args: Parameters<typeof real.getAIProvider>) => {
      if (ai.replies.length === 0) return real.getAIProvider(...args);
      return {
        meta: { provider: "gemini", model: "test", key: "server", price: null },
        complete: async (messages: AgentMessage[]) => {
          ai.asked.push(messages.map((m) => ({ ...m })));
          const reply = ai.replies.shift() as Reply;
          if (reply instanceof Error) throw reply;
          return { content: reply.content, toolCalls: reply.toolCalls ?? [], usage: null };
        },
      };
    },
  };
});

beforeEach(() => {
  useSchedulerEnvironment(new Date("2026-03-10T12:00:00Z"));
  vi.stubEnv("HOSTED", "true");
  vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  ai.replies = [];
  ai.asked = [];
  ranOut.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetSchedulerEnvironment();
});

const answers = (...replies: Reply[]) => void (ai.replies = replies);

async function phone() {
  const userId = await seedUser();
  const token = issueApiToken(db, userId, "iPhone");
  const call = (method: string, body?: unknown, bearer = token) =>
    new Request("http://localhost/x", {
      method,
      headers: { authorization: `Bearer ${bearer}` },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  const at = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });
  return {
    userId,
    post: (body: unknown, bearer?: string) => POST(call("POST", body, bearer)),
    say: async (text: string, chatId?: number | null): Promise<ChatEvent[]> => {
      const response = await POST(call("POST", { text, chatId }));
      expect(response.status).toBe(200);
      const lines = (await response.text()).split("\n").filter((line) => line.trim());
      return lines.map((line) => JSON.parse(line) as ChatEvent);
    },
    chats: async () => {
      const { chats } = (await (await GET(call("GET"))).json()) as {
        chats: { id: number; title: string }[];
      };
      return chats;
    },
    chat: (id: number | string) => chatGET(call("GET"), at(id)),
    remove: (id: number | string) => DELETE(call("DELETE"), at(id)),
    credits: async () =>
      ((await (await creditsGET(call("GET"))).json()) as { credits: unknown }).credits,
  };
}

const chatIdOf = (events: ChatEvent[]) =>
  events.flatMap((event) => (event.type === "done" ? [event.sessionId] : []))[0] ?? 0;

describe("chatting from the app", () => {
  it("sends and keeps the real link of an item, not one capy made up", async () => {
    vi.stubEnv("APP_URL", "https://app.heycapy.test");
    const me = await phone();
    const bucketId = await seedBucket(me.userId);
    const itemId = await seedItem(me.userId, bucketId, { deadline: new Date() });
    answers({ content: `- [read](https://app.bucket.com/item/${itemId}) — today` });
    const events = await me.say("what's late?");
    const text = `- [read](https://app.heycapy.test/?bucket=${bucketId}#item-${itemId}) — today`;
    expect(events).toContainEqual({ type: "reply", text });
    const kept = (await (await me.chat(chatIdOf(events))).json()) as { messages: unknown[] };
    expect(kept.messages).toContainEqual({ role: "assistant", content: text });
  });

  it("answers with replies to tap, and keeps the answer without them", async () => {
    const me = await phone();
    answers({ content: "Which bucket?\n<replies>home | work</replies>" });
    const events = await me.say("  buy paint ");
    expect(events).toEqual([
      { type: "status", text: "thinking" },
      { type: "reply", text: "Which bucket?", replies: ["home", "work"] },
      { type: "done", sessionId: expect.any(Number) as number },
    ]);
    expect(await (await me.chat(chatIdOf(events))).json()).toEqual({
      messages: [
        { role: "user", content: "buy paint" },
        { role: "assistant", content: "Which bucket?" },
      ],
    });
  });

  it("goes on in the same chat, with what was said before", async () => {
    const me = await phone();
    answers({ content: "Which bucket?" }, { content: "Added." });
    const id = chatIdOf(await me.say("buy paint"));
    expect(chatIdOf(await me.say("home", id))).toBe(id);
    const asked = (ai.asked[1] as AgentMessage[]).filter((m) => m.role !== "system");
    expect(asked.map((m) => m.content)).toEqual(["buy paint", "Which bucket?", "home"]);
    expect(await me.chats()).toMatchObject([{ id, title: "buy paint" }]);
  });

  it("starts a new chat when the open one was deleted elsewhere", async () => {
    const me = await phone();
    answers({ content: "one" }, { content: "two" });
    const first = chatIdOf(await me.say("a"));
    await me.remove(first);
    const next = chatIdOf(await me.say("b", first));
    expect(await me.chats()).toMatchObject([{ id: next, title: "b" }]);
  });

  it("tells open web pages when something changed, also when the answer then failed", async () => {
    const me = await phone();
    const bucketId = await seedBucket(me.userId);
    const refreshed = vi.fn();
    dataEvents.on("refresh", refreshed);
    const add = {
      content: "",
      toolCalls: [
        { id: "1", name: "add_item", arguments: { bucket_id: bucketId, title: "buy paint" } },
      ],
    };
    answers({ content: "Hi!" });
    await me.say("hello");
    expect(refreshed).not.toHaveBeenCalled();

    answers(add, new Error("model is down"));
    expect((await me.say("buy paint")).at(-1)).toEqual({ type: "error", error: "model is down" });
    dataEvents.off("refresh", refreshed);
    expect(refreshed).toHaveBeenCalledWith(me.userId);
    expect(await db.query.items.findMany({ where: eq(items.bucketId, bucketId) })).toHaveLength(1);
  });

  it("needs a sign-in and a message", async () => {
    const me = await phone();
    expect((await me.post({ text: "hi" }, "nope")).status).toBe(401);
    for (const body of [
      {},
      { text: "  " },
      { text: 5 },
      { text: "hi", chatId: "1" },
      { text: "hi", x: 1 },
    ]) {
      expect((await me.post(body)).status).toBe(400);
    }
    expect(ai.asked).toHaveLength(0);
  });

  it("points to the web app when there is no AI at all", async () => {
    vi.stubEnv("HOSTED", "false");
    vi.stubEnv("AI_PROVIDER", "");
    vi.stubEnv("AI_API_KEY", "");
    const me = await phone();
    expect((await me.say("hi")).at(-1)).toEqual({ type: "error", error: NO_AI_APP_ERROR });
  });
});

describe("past chats", () => {
  it("are only a person's own, to read and to delete", async () => {
    const [me, other] = [await phone(), await phone()];
    answers({ content: "Hi!" });
    const id = chatIdOf(await me.say("hello"));
    expect(await other.chats()).toEqual([]);
    expect((await other.chat(id)).status).toBe(404);
    expect((await other.remove(id)).status).toBe(204);
    expect(await me.chats()).toHaveLength(1);

    answers({ content: "Hi you!" });
    expect(chatIdOf(await other.say("mine?", id))).not.toBe(id);
    const mine = await db.query.chatMessages.findMany({ where: eq(chatMessages.sessionId, id) });
    expect(mine).toHaveLength(2);

    expect((await me.remove(id)).status).toBe(204);
    expect(
      await db.query.chatSessions.findFirst({ where: eq(chatSessions.id, id) })
    ).toBeUndefined();
    expect((await me.chat("x")).status).toBe(400);
  });
});

describe("credits", () => {
  const spend = (userId: number, amount: number) =>
    db.insert(creditLedger).values({ userId, amount: -amount, kind: "message" });

  it("are low once 80% of the last top-up is used", async () => {
    const me = await phone();
    expect(await me.credits()).toEqual({ left: CREDITS_FREE_GRANT, low: false });
    await spend(me.userId, 11);
    expect(await me.credits()).toEqual({ left: 4, low: false });
    await spend(me.userId, 1);
    expect(await me.credits()).toEqual({ left: 3, low: true });

    grantPurchasedCredits(me.userId, 97, "dodo", `pay-${me.userId}`, "100 credits");
    expect(creditsLeft(me.userId)).toEqual({ left: 100, low: false });
    await spend(me.userId, 79);
    expect(creditsLeft(me.userId).low).toBe(false);
    await spend(me.userId, 1);
    expect(creditsLeft(me.userId)).toEqual({ left: 20, low: true });
  });

  it("run out without a word about buying, and a failed answer costs none", async () => {
    const me = await phone();
    answers(new Error("model is down"));
    await me.say("hi");
    expect(creditBalance(me.userId)).toBe(CREDITS_FREE_GRANT);

    await spend(me.userId, CREDITS_FREE_GRANT);
    expect(await me.credits()).toEqual({ left: 0, low: true });
    answers({ content: "never asked" });
    expect(await me.say("hi")).toEqual([{ type: "error", error: OUT_OF_CREDITS_APP_ERROR }]);
    expect(OUT_OF_CREDITS_APP_ERROR).not.toMatch(/buy|web|tweaks/i);
  });

  it("email the person after the answer that used the last one, not after a failed one", async () => {
    const me = await phone();
    creditBalance(me.userId);
    await spend(me.userId, CREDITS_FREE_GRANT - 1);
    answers(new Error("model is down"));
    await me.say("hi");
    expect(ranOut).not.toHaveBeenCalled();
    answers({ content: "Hi!" });
    await me.say("hi");
    expect(ranOut).toHaveBeenCalledExactlyOnceWith(me.userId, expect.any(Number));
  });

  it("aren't counted on a server of one's own", async () => {
    vi.stubEnv("HOSTED", "false");
    expect(await (await phone()).credits()).toBeNull();
  });
});
