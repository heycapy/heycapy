import { z } from "zod";
import { ChatEvent, type ChatMessage } from "@heycapy/core/capy/chat";
import { UNEXPECTED_ERROR, UNREACHABLE_ERROR } from "@/server/constants";
import { CHAT_SILENCE_MS, CONNECTION_LOST } from "./constants";

type Body = { getReader: () => { read: () => Promise<{ done: boolean; value?: Uint8Array }> } };
type Answer = {
  ok: boolean;
  body: Body | null;
  json: () => Promise<unknown>;
};
export type StreamFetch = (
  url: string,
  init: {
    method: string;
    signal: AbortSignal;
    credentials: "omit";
    headers: Record<string, string>;
    body: string;
  }
) => Promise<Answer>;

const NEW_LINE = 10;
const Refusal = z.object({ error: z.string() });

type StreamOptions = {
  fetch: StreamFetch;
  server: string;
  token: string | undefined;
  message: ChatMessage;
  signal: AbortSignal;
  onEvent: (event: ChatEvent) => void;
};

// Hands over every event as it comes. Answers with what went wrong, if anything
export async function streamChat({
  fetch,
  server,
  token,
  message,
  signal,
  onEvent,
}: StreamOptions): Promise<string | undefined> {
  const abort = new AbortController();
  const stop = () => abort.abort();
  signal.addEventListener("abort", stop);
  let silence = setTimeout(stop, CHAT_SILENCE_MS);
  let sent = false;
  let finished = false;

  function take(line: string) {
    if (line.trim() === "") return;
    const event = ChatEvent.parse(JSON.parse(line));
    if (event.type === "reply" || event.type === "error") finished = true;
    onEvent(event);
  }

  try {
    const response = await fetch(`${server}/api/v1/chat`, {
      method: "POST",
      signal: abort.signal,
      credentials: "omit",
      headers: {
        "content-type": "application/json",
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(message),
    });
    sent = true;
    if (!response.ok || !response.body) {
      const refusal = Refusal.safeParse(await response.json().catch(() => null));
      return refusal.success ? refusal.data.error : UNEXPECTED_ERROR;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    // Whole lines are decoded at once: a letter can be split over two parts
    let rest: number[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      clearTimeout(silence);
      silence = setTimeout(stop, CHAT_SILENCE_MS);
      for (const byte of value ?? []) {
        if (byte !== NEW_LINE) {
          rest.push(byte);
          continue;
        }
        const line = decoder.decode(Uint8Array.from(rest));
        rest = [];
        take(line);
      }
    }
    return finished ? undefined : CONNECTION_LOST;
  } catch {
    if (finished) return undefined;
    return sent ? CONNECTION_LOST : UNREACHABLE_ERROR;
  } finally {
    clearTimeout(silence);
    signal.removeEventListener("abort", stop);
  }
}
