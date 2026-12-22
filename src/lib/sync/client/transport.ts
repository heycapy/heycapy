import { SYNC_PROTOCOL_HEADER, SYNC_PROTOCOL_VERSION } from "@heycapy/core/sync/constants";
import type { Transport } from "@heycapy/core/sync/ports";
import { SYNC_CALL_TIMEOUT_MS } from "./constants";

// A call that never answers would hold the lock for ever, so every call has a time limit
export const browserTransport: Transport = async (path, init) => {
  const response = await fetch(path, {
    ...init,
    signal: AbortSignal.timeout(SYNC_CALL_TIMEOUT_MS),
    // The proxy answers a call with no session by redirecting to /login: that is "signed out"
    redirect: "manual",
    headers: { ...init?.headers, [SYNC_PROTOCOL_HEADER]: String(SYNC_PROTOCOL_VERSION) },
  });
  if (response.type === "opaqueredirect") return { status: 401, json: () => response.json() };
  return response;
};
