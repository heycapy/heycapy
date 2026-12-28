import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatEvent, ChatMessage } from "@heycapy/core/capy/chat";
import { agree, hasAgreed } from "@/capy/agreed";
import { capyButtonShown, showCapyButton } from "@/capy/capy-button";
import { chatDay } from "@/capy/chat-day";
import { createChatStore } from "@/capy/chat-store";
import { streamChat, type StreamFetch } from "@/capy/chat-stream";
import { CHAT_SILENCE_MS, CONNECTION_LOST } from "@/capy/constants";
import { UNREACHABLE_ERROR } from "@/server/constants";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());
afterEach(() => void vi.useRealTimers());

const line = (event: ChatEvent) => `${JSON.stringify(event)}\n`;
const REPLY: ChatEvent = { type: "reply", text: "café ☕ done", replies: ["undo that"] };

function bodyOf(parts: Uint8Array[], end: "close" | "break" | "hang" = "close") {
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const part = parts.shift();
      if (part) controller.enqueue(part);
      else if (end === "close") controller.close();
      else if (end === "break") controller.error(new Error("gone"));
      else return new Promise(() => {});
    },
  });
}

function ask(fetch: StreamFetch, signal = new AbortController().signal) {
  const events: ChatEvent[] = [];
  const problem = streamChat({
    fetch,
    server: "http://server",
    token: "secret",
    message: { text: "hi", chatId: null },
    signal,
    onEvent: (event) => events.push(event),
  });
  return { events, problem };
}
const answering =
  (body: ReadableStream<Uint8Array>): StreamFetch =>
  async () => ({ ok: true, body, json: async () => null });

describe("reading an answer as it comes", () => {
  it("hands over every event, however the parts are cut", async () => {
    const bytes = new TextEncoder().encode(
      `   \n\n${line({ type: "status", text: "thinking" })}\n${line(REPLY)}${line({ type: "done", sessionId: 4 })}`
    );
    for (const size of [1, 7, bytes.length]) {
      const parts = Array.from({ length: Math.ceil(bytes.length / size) }, (_, i) =>
        bytes.slice(i * size, (i + 1) * size)
      );
      const { events, problem } = ask(answering(bodyOf(parts)));
      expect(await problem).toBeUndefined();
      expect(events).toEqual([
        { type: "status", text: "thinking" },
        REPLY,
        { type: "done", sessionId: 4 },
      ]);
    }
  });

  it("says who asks, with a token and no cookie", async () => {
    const fetch = vi.fn<StreamFetch>(answering(bodyOf([])));
    await ask(fetch).problem;
    expect(fetch).toHaveBeenCalledWith(
      "http://server/api/v1/chat",
      expect.objectContaining({
        method: "POST",
        credentials: "omit",
        body: '{"text":"hi","chatId":null}',
        headers: { "content-type": "application/json", authorization: "Bearer secret" },
      })
    );
  });

  it("tells a lost connection from one that was never made", async () => {
    expect(await ask(async () => Promise.reject(new Error("offline"))).problem).toBe(
      UNREACHABLE_ERROR
    );
    expect(await ask(answering(bodyOf([]))).problem).toBe(CONNECTION_LOST);
    expect(await ask(answering(bodyOf([], "break"))).problem).toBe(CONNECTION_LOST);
  });

  it("doesn't mind losing it after the answer", async () => {
    const parts = [new TextEncoder().encode(line(REPLY))];
    expect(await ask(answering(bodyOf(parts, "break"))).problem).toBeUndefined();
  });

  it("passes on why the server refused", async () => {
    const refuse: StreamFetch = async () => ({
      ok: false,
      body: null,
      json: async () => ({ error: "Too many requests" }),
    });
    expect(await ask(refuse).problem).toBe("Too many requests");
  });

  it("gives up when the server goes silent", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    const silent: StreamFetch = (_, init) => {
      signal = init.signal;
      return new Promise((_, reject) =>
        init.signal.addEventListener("abort", () => reject(new Error("aborted")))
      );
    };
    const { problem } = ask(silent);
    await vi.advanceTimersByTimeAsync(CHAT_SILENCE_MS - 1);
    expect(signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await problem).toBe(UNREACHABLE_ERROR);
  });
});

function chat() {
  const sent: ChatMessage[] = [];
  const turns: {
    event: (event: ChatEvent) => void;
    end: (problem?: string) => void;
    signal: AbortSignal;
  }[] = [];
  const answered = vi.fn();
  const store = createChatStore((message, signal, event) => {
    sent.push(message);
    return new Promise((end) => turns.push({ event, end, signal }));
  }, answered);
  return {
    store,
    sent,
    turns,
    answered,
    texts: () => store.getState().messages.map((m) => m.text),
  };
}

describe("the open chat", () => {
  it("shows what capy is doing, then the answer, and goes on in the same chat", async () => {
    const { store, sent, turns, answered, texts } = chat();
    const first = store.send(" hi ");
    expect(store.getState()).toMatchObject({ doing: "thinking" });
    turns[0].event({ type: "status", text: "looking at your buckets" });
    expect(store.getState().doing).toBe("looking at your buckets");
    turns[0].event({ type: "reply", text: "hello", replies: ["bye"] });
    turns[0].event({ type: "done", sessionId: 7 });
    turns[0].end();
    await first;
    expect(store.getState()).toMatchObject({ doing: null, chatId: 7, error: null });
    expect(store.getState().messages.at(-1)?.replies).toEqual(["bye"]);
    expect(texts()).toEqual(["hi", "hello"]);
    expect(answered).toHaveBeenCalledOnce();

    void store.send("bye");
    expect(sent).toEqual([
      { text: "hi", chatId: null },
      { text: "bye", chatId: 7 },
    ]);
  });

  it("sends one message at a time and nothing empty", () => {
    const { store, sent } = chat();
    void store.send("  ");
    void store.send("one");
    void store.send("two");
    expect(sent.map((m) => m.text)).toEqual(["one"]);
  });

  it("keeps an error until the next message", async () => {
    const { store, turns } = chat();
    const first = store.send("hi");
    turns[0].event({ type: "error", error: "model is down" });
    turns[0].end();
    await first;
    expect(store.getState()).toMatchObject({ doing: null, error: "model is down" });
    const second = store.send("again");
    expect(store.getState().error).toBeNull();
    turns[1].end(CONNECTION_LOST);
    await second;
    expect(store.getState().error).toBe(CONNECTION_LOST);
  });

  it("ignores an answer that comes after stop, or after another chat was opened", async () => {
    const { store, turns, texts } = chat();
    const first = store.send("hi");
    store.stop();
    expect(turns[0].signal.aborted).toBe(true);
    turns[0].event({ type: "reply", text: "too late" });
    turns[0].end(CONNECTION_LOST);
    await first;
    expect(store.getState()).toMatchObject({ doing: null, stopped: true, error: null });
    expect(texts()).toEqual(["hi"]);

    const second = store.send("more");
    store.open(3, [{ role: "user", content: "old" }]);
    turns[1].event({ type: "done", sessionId: 9 });
    turns[1].end();
    await second;
    expect(store.getState()).toMatchObject({ chatId: 3, doing: null, stopped: false });
    expect(texts()).toEqual(["old"]);
    store.startNew();
    expect(store.getState()).toMatchObject({ chatId: null, messages: [] });
  });
});

describe("what is kept on the phone", () => {
  it("shows capy's button until it is hidden", () => {
    expect(capyButtonShown()).toBe(true);
    showCapyButton(false);
    expect(capyButtonShown()).toBe(false);
    showCapyButton(true);
    expect(capyButtonShown()).toBe(true);
  });

  it("asks each person once", () => {
    agree(1);
    expect([hasAgreed(1), hasAgreed(2)]).toEqual([true, false]);
  });
});

it("names the day of a past chat", () => {
  const now = new Date(2026, 11, 28, 0, 30);
  expect(chatDay(new Date(2026, 11, 28, 0, 5), now)).toBe("today");
  expect(chatDay(new Date(2026, 11, 27, 23, 50), now)).toBe("yesterday");
  expect(chatDay(new Date(2026, 11, 21, 9), now)).toBe("Dec 21");
  expect(chatDay(new Date(2025, 11, 21, 9), now)).toBe("Dec 21, 2025");
});
