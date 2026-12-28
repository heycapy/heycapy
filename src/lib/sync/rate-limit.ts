import { SYNC_RATE_LIMIT_MAX, SYNC_RATE_LIMIT_WINDOW_MS } from "./constants";

type Window = { startedAt: number; calls: number };

// Counted apart, so a pull stuck in a loop can't keep that person's changes from being saved
const windows = {
  pull: new Map<number, Window>(),
  push: new Map<number, Window>(),
  settings: new Map<number, Window>(),
};

export function checkSyncRate(call: keyof typeof windows, userId: number): Response | null {
  const now = Date.now();
  const current = windows[call].get(userId);
  if (!current || now - current.startedAt >= SYNC_RATE_LIMIT_WINDOW_MS) {
    windows[call].set(userId, { startedAt: now, calls: 1 });
    return null;
  }
  if (current.calls < SYNC_RATE_LIMIT_MAX) {
    current.calls += 1;
    return null;
  }
  const waitMs = current.startedAt + SYNC_RATE_LIMIT_WINDOW_MS - now;
  return Response.json(
    { error: "Too many requests" },
    { status: 429, headers: { "retry-after": String(Math.ceil(waitMs / 1000)) } }
  );
}
