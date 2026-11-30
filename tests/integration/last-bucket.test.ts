import { describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type * as SessionModule from "@/lib/auth/session";
import { setLastBucketAction } from "@/app/(app)/user-settings-actions";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { seedBucket, seedUser } from "./helpers";

const session = vi.hoisted(() => ({ userId: 0, email: "" }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof SessionModule>()),
  getSession: async () => session,
}));

const lastBucket = async (userId: number) =>
  (await db.query.userSettings.findFirst({ where: eq(userSettings.userId, userId) }))
    ?.lastBucketId ?? null;

describe("the last bucket a person had open", () => {
  it("starts empty and keeps the latest one chosen", async () => {
    const me = await seedUser();
    const [a, b] = [await seedBucket(me), await seedBucket(me)];
    session.userId = me;
    expect(await lastBucket(me)).toBeNull();

    expect(await setLastBucketAction(a)).toEqual({ ok: true });
    expect(await lastBucket(me)).toBe(a);
    expect(await setLastBucketAction(b)).toEqual({ ok: true });
    expect(await lastBucket(me)).toBe(b);
  });

  it("is each person's own", async () => {
    const me = await seedUser();
    const friend = await seedUser();
    const [mine, theirs] = [await seedBucket(me), await seedBucket(friend)];
    session.userId = me;
    await setLastBucketAction(mine);

    session.userId = friend;
    await setLastBucketAction(theirs);
    expect(await lastBucket(me)).toBe(mine);
    expect(await lastBucket(friend)).toBe(theirs);
  });

  it("refuses something that is not a bucket id", async () => {
    const me = await seedUser();
    const bucket = await seedBucket(me);
    session.userId = me;
    await setLastBucketAction(bucket);

    for (const bad of [0, -1, 1.5, Number.NaN]) {
      expect(await setLastBucketAction(bad)).toEqual({ ok: false, error: "Invalid bucket" });
    }
    expect(await lastBucket(me)).toBe(bucket);
  });
});
