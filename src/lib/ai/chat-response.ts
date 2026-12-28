import type { ChatEvent } from "@heycapy/core/capy/chat";
import { CHAT_BEAT_MS, CHAT_STREAM_PADDING } from "@/constants";
import { logAIError } from "@/lib/errors";

type Answer = (send: (event: ChatEvent) => void) => Promise<void>;

// One event per line. An empty line now and then keeps the connection open while capy thinks
export function chatResponse(answer: Answer, describe: (err: unknown) => string): Response {
  const encoder = new TextEncoder();
  let closed = false;
  let beat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const write = (text: string) => {
        if (!closed) controller.enqueue(encoder.encode(text));
      };
      const send = (event: ChatEvent) => write(`${JSON.stringify(event)}\n`);
      write(CHAT_STREAM_PADDING);
      beat = setInterval(() => write("\n"), CHAT_BEAT_MS);
      try {
        await answer(send);
      } catch (err) {
        logAIError(err, "chat");
        send({ type: "error", error: describe(err) });
      } finally {
        clearInterval(beat);
      }
      if (!closed) controller.close();
    },
    cancel() {
      closed = true;
      clearInterval(beat);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
