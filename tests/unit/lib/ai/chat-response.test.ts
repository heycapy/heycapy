import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ChatEvent } from "@heycapy/core/capy/chat";
import { CHAT_BEAT_MS } from "@/constants";
import { chatResponse } from "@/lib/ai/chat-response";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(process.stderr, "write").mockImplementation(() => true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const REPLY: ChatEvent = { type: "reply", text: "hi" };

it("sends empty lines while capy thinks, and none after the answer", async () => {
  let finish = () => {};
  const response = chatResponse(async (send) => {
    await new Promise<void>((resolve) => (finish = resolve));
    send(REPLY);
  }, String);
  const text = response.text();
  await vi.advanceTimersByTimeAsync(CHAT_BEAT_MS * 3);
  finish();
  expect((await text).trimStart()).toBe(`${JSON.stringify(REPLY)}\n`);
  expect(await text).toMatch(/^ +\n\n\n\n\{/);
  expect(vi.getTimerCount()).toBe(0);
});

it("ends with what went wrong", async () => {
  const response = chatResponse(
    async () => {
      throw new Error("down");
    },
    () => "capy is down"
  );
  expect((await response.text()).trim()).toBe('{"type":"error","error":"capy is down"}');
  expect(vi.getTimerCount()).toBe(0);
});

it("lets capy finish when nobody listens any more", async () => {
  let done = false;
  const response = chatResponse(async (send) => {
    await vi.advanceTimersByTimeAsync(CHAT_BEAT_MS);
    send(REPLY);
    done = true;
  }, String);
  await response.body?.cancel();
  await vi.advanceTimersByTimeAsync(CHAT_BEAT_MS);
  expect(done).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});
