import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withItemLinks } from "@/lib/ai/item-links";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

const T0 = new Date("2026-03-10T12:00:00Z");
const APP = "https://app.heycapy.test";
const UNKNOWN = "0193f5a0-0000-7000-8000-000000000007";

beforeEach(() => {
  useSchedulerEnvironment(T0);
  vi.stubEnv("APP_URL", APP);
});
afterEach(() => {
  vi.unstubAllEnvs();
  resetSchedulerEnvironment();
});

async function seeded() {
  const userId = await seedUser();
  const bucketId = await seedBucket(userId);
  const id = await seedItem(userId, bucketId, { deadline: T0 });
  return { userId, id, path: `/?bucket=${bucketId}#item-${id}` };
}

describe("the links to items in an answer", () => {
  it("fills in the address, and replaces one that was made up", async () => {
    const { userId, id, path } = await seeded();
    for (const address of [
      `#item-${id}`,
      `<#item-${id}>`,
      id,
      `https://app.bucket.com/item/${id}`,
      `<https://old.test/?bucket=99#item-${id}>`,
      `${APP}${path}`,
    ]) {
      expect(withItemLinks(userId, `- [read 10 pages](${address}) — today`, "app")).toBe(
        `- [read 10 pages](${APP}${path}) — today`
      );
    }
  });

  it("names an address that was written without one", async () => {
    const { userId, id, path } = await seeded();
    const answer = `Here: https://app.bucket.com/item/${id}. Done`;
    expect(withItemLinks(userId, answer, "web")).toBe(`Here: [open it](${APP}${path}). Done`);
  });

  it("links within the app when it has no address yet", async () => {
    vi.stubEnv("APP_URL", "");
    const { userId, id, path } = await seeded();
    expect(withItemLinks(userId, `[a](#item-${id})`, "app")).toBe(`[a](${path})`);
  });

  it("leaves only the name of an item that isn't there or is someone else's", async () => {
    const { id } = await seeded();
    const stranger = await seedUser();
    for (const itemId of [id, UNKNOWN]) {
      const answer = `[a](https://app.bucket.com/item/${itemId}) and [b](#item-${itemId})`;
      expect(withItemLinks(stranger, answer, "app")).toBe("a and b");
    }
  });

  it("leaves other links alone, also with an id in them", async () => {
    const { userId } = await seeded();
    const answer = `[docs](https://docs.test/a_(b)) https://files.test/${UNKNOWN} [x] (y)`;
    expect(withItemLinks(userId, answer, "web")).toBe(answer);
  });

  it("writes plain text for telegram", async () => {
    const { userId, id, path } = await seeded();
    const made = `https://app.bucket.com/item/${id}`;
    expect(withItemLinks(userId, made, "telegram")).toBe(`${APP}${path}`);
    expect(withItemLinks(userId, `[a](${made})`, "telegram")).toBe(`a: ${APP}${path}`);
    vi.stubEnv("APP_URL", "");
    expect(withItemLinks(userId, `[a](${made})`, "telegram")).toBe("a");
  });
});
