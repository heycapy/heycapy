import { SYNC_PROTOCOL_HEADER, SYNC_PROTOCOL_VERSION } from "@heycapy/core/sync/constants";
import type { Transport } from "@heycapy/core/sync/ports";
import { SYNC_CALL_TIMEOUT_MS } from "./constants";

type TransportOptions = { server: string; token: string; stop: AbortSignal };

export function tokenTransport({ server, token, stop }: TransportOptions): Transport {
  return async (path, init) => {
    if (stop.aborted) throw new Error("sync has stopped");
    const call = new AbortController();
    const cancel = () => call.abort();
    const timer = setTimeout(cancel, SYNC_CALL_TIMEOUT_MS);
    stop.addEventListener("abort", cancel);
    try {
      const response = await fetch(`${server}${path}`, {
        ...init,
        signal: call.signal,
        // Only the token says who is calling, never a cookie the phone may have kept
        credentials: "omit",
        headers: {
          ...init?.headers,
          authorization: `Bearer ${token}`,
          [SYNC_PROTOCOL_HEADER]: String(SYNC_PROTOCOL_VERSION),
        },
      });
      // Read here, so the time limit covers a body that stops halfway too
      const text = await response.text();
      return { status: response.status, json: async () => JSON.parse(text) as unknown };
    } finally {
      clearTimeout(timer);
      stop.removeEventListener("abort", cancel);
    }
  };
}
