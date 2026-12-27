// A person ticking things off quickly with several devices open stays well under this, a client
// stuck in a loop does not
export const SYNC_RATE_LIMIT_MAX = 600;
export const SYNC_RATE_LIMIT_WINDOW_MS = 60_000;
