import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEVICE_NAME_MAX_LENGTH } from "@heycapy/core/auth/constants";
import { createSession, endSession, sendCode } from "@/auth/api";
import { UNNAMED_DEVICE } from "@/auth/constants";
import { REQUEST_TIMEOUT_MS, UNEXPECTED_ERROR, UNREACHABLE_ERROR } from "@/server/constants";

const SERVER = "https://capy.test";
const SESSION = { token: "heycapy_abc", user: { id: 7, email: "me@heycapy.test" } };

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const answers = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }));
const sentBody = () => JSON.parse(String(fetchMock.mock.lastCall?.[1]?.body)) as unknown;

describe("signing in", () => {
  it("asks for a code, then trades it for this phone's token", async () => {
    answers({});
    expect(await sendCode(SERVER, "me@heycapy.test")).toEqual({ ok: true, value: {} });
    expect(fetchMock.mock.lastCall?.[0]).toBe("https://capy.test/api/v1/auth/otp");

    answers(SESSION, 201);
    const result = await createSession(SERVER, "me@heycapy.test", "123456", "iPhone 17");
    expect(result).toEqual({ ok: true, value: SESSION });
    expect(sentBody()).toEqual({
      email: "me@heycapy.test",
      code: "123456",
      deviceName: "iPhone 17",
    });
  });

  it("always sends a device name the server takes", async () => {
    for (const [device, sent] of [
      [null, UNNAMED_DEVICE],
      ["  ", UNNAMED_DEVICE],
      ["x".repeat(200), "x".repeat(DEVICE_NAME_MAX_LENGTH)],
    ] as const) {
      answers(SESSION, 201);
      await createSession(SERVER, "me@heycapy.test", "123456", device);
      expect(sentBody()).toMatchObject({ deviceName: sent });
    }
  });

  it("shows the server's own words when it refuses", async () => {
    answers({ error: "Invalid or expired code. Try again." }, 401);
    expect(await createSession(SERVER, "me@heycapy.test", "000000", null)).toEqual({
      ok: false,
      error: "Invalid or expired code. Try again.",
    });
  });

  it("never takes an answer it doesn't understand for a session", async () => {
    answers({ token: "heycapy_abc" }, 201);
    const half = await createSession(SERVER, "me@heycapy.test", "123456", null);
    fetchMock.mockResolvedValueOnce(new Response("<html>login</html>"));
    const page = await createSession(SERVER, "me@heycapy.test", "123456", null);
    fetchMock.mockResolvedValueOnce(new Response("bad gateway", { status: 502 }));
    const down = await sendCode(SERVER, "me@heycapy.test");
    for (const result of [half, page, down]) {
      expect(result).toEqual({ ok: false, error: UNEXPECTED_ERROR });
    }
  });
});

describe("without a connection", () => {
  it("says the server can't be reached", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));
    expect(await sendCode(SERVER, "me@heycapy.test")).toEqual({
      ok: false,
      error: UNREACHABLE_ERROR,
    });
  });

  it("gives up on a server that never answers", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementationOnce(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        })
    );
    const result = sendCode(SERVER, "me@heycapy.test");
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    expect(await result).toEqual({ ok: false, error: UNREACHABLE_ERROR });
  });
});

describe("signing out", () => {
  it("ends this phone's token and nothing else identifies the caller", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect((await endSession(SERVER, "heycapy_abc")).ok).toBe(true);
    const init = fetchMock.mock.lastCall?.[1];
    expect(init).toMatchObject({
      method: "DELETE",
      credentials: "omit",
      headers: { authorization: "Bearer heycapy_abc" },
    });
  });
});
