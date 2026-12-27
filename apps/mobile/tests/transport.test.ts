import { afterEach, describe, expect, it, vi } from "vitest";
import { SYNC_CALL_TIMEOUT_MS } from "@/sync/constants";
import { tokenTransport } from "@/sync/transport";

const setup = () => {
  const stop = new AbortController();
  return {
    stop,
    send: tokenTransport({ server: "https://capy.test", token: "secret", stop: stop.signal }),
  };
};
const hanging = (_url: unknown, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) =>
    init?.signal?.addEventListener("abort", () => reject(new Error("aborted")))
  );

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("the phone's calls to the sync server", () => {
  it("carry the token and the protocol, and never a cookie", async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ cursor: 3 }));
    vi.stubGlobal("fetch", fetch);
    const response = await setup().send("/api/v1/sync/pull?cursor=0", {
      headers: { "content-type": "application/json" },
    });
    expect(await response.json()).toEqual({ cursor: 3 });
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(url).toBe("https://capy.test/api/v1/sync/pull?cursor=0");
    expect(init).toMatchObject({
      credentials: "omit",
      headers: {
        authorization: "Bearer secret",
        "content-type": "application/json",
        "x-sync-protocol": "1",
      },
    });
  });

  it("hand back a refusal's status", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 401 }));
    expect((await setup().send("/x")).status).toBe(401);
  });

  it("give up on a server that never answers", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", hanging);
    const call = expect(setup().send("/x")).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(SYNC_CALL_TIMEOUT_MS);
    await call;
  });

  it("end at once when sync stops, and none start after", async () => {
    const fetch = vi.fn(hanging);
    vi.stubGlobal("fetch", fetch);
    const { stop, send } = setup();
    const call = expect(send("/x")).rejects.toThrow();
    stop.abort();
    await call;
    await expect(send("/x")).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
