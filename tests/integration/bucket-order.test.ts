import { describe, expect, it, vi } from "vitest";
import type * as SessionModule from "@/lib/auth/session";
import { reorderBucketsAction, setBucketSortAction } from "@/app/(app)/bucket-actions";
import { listLiveBuckets } from "@/lib/buckets/access";
import { BUCKET_ORDER_MAX, BUCKET_SORT } from "@/constants";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { bucketMembers, buckets, userSettings } from "@/lib/db/schema";
import { seedBucket, seedMember, seedUser } from "./helpers";

const session = vi.hoisted(() => ({ userId: 0, email: "" }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof SessionModule>()),
  getSession: async () => session,
}));

const order = async (userId: number) => (await listLiveBuckets(userId)).map((b) => b.id);

describe("each person's own tab order", () => {
  it("keeps the order a person drags their tabs into", async () => {
    const me = await seedUser();
    const [a, b, c] = [await seedBucket(me), await seedBucket(me), await seedBucket(me)];
    session.userId = me;

    const colors = async () =>
      Object.fromEntries((await listLiveBuckets(me)).map((x) => [x.id, x.colorIndex]));
    expect(await colors()).toEqual({ [a]: 0, [b]: 1, [c]: 2 });

    expect(await reorderBucketsAction([c, a, b])).toEqual({ ok: true });
    expect(await order(me)).toEqual([c, a, b]);
    expect(await colors()).toEqual({ [a]: 0, [b]: 1, [c]: 2 });
  });

  it("puts a bucket made or joined later after the ones already placed", async () => {
    const me = await seedUser();
    const friend = await seedUser();
    const [a, b] = [await seedBucket(me), await seedBucket(me)];
    session.userId = me;
    await reorderBucketsAction([b, a]);

    const made = await seedBucket(me);
    const joined = await seedBucket(friend);
    await seedMember(joined, me);
    expect(await order(me)).toEqual([b, a, made, joined]);
  });

  it("moves a shared bucket only for the person who moved it", async () => {
    const owner = await seedUser();
    const member = await seedUser();
    const [mine, shared] = [await seedBucket(owner), await seedBucket(owner)];
    const membersOwn = await seedBucket(member);
    await seedMember(shared, member);

    session.userId = member;
    await reorderBucketsAction([shared, membersOwn]);

    expect(await order(member)).toEqual([shared, membersOwn]);
    expect(await order(owner)).toEqual([mine, shared]);
  });

  it("leaves out a bucket the person isn't in", async () => {
    const me = await seedUser();
    const stranger = await seedUser();
    const [a, b] = [await seedBucket(me), await seedBucket(me)];
    const theirs = await seedBucket(stranger);
    const theirsToo = await seedBucket(stranger);
    session.userId = me;

    expect(await reorderBucketsAction([theirs, b, a])).toEqual({ ok: true });
    expect(await order(me)).toEqual([b, a]);
    session.userId = stranger;
    expect(await order(stranger)).toEqual([theirs, theirsToo]);
  });

  it("refuses a list that isn't bucket ids, or longer than anyone keeps", async () => {
    const me = await seedUser();
    const a = await seedBucket(me);
    session.userId = me;

    for (const bad of [[a, -1], [a, 1.5], ["1"], Array(BUCKET_ORDER_MAX + 1).fill(a)]) {
      expect(await reorderBucketsAction(bad as number[])).toMatchObject({ ok: false });
    }
  });
});

describe("the order mode of a person's tabs", () => {
  async function named(userId: number, name: string, joinedAt: number) {
    const id = await seedBucket(userId);
    await db.update(buckets).set({ name }).where(eq(buckets.id, id));
    await db
      .update(bucketMembers)
      .set({ createdAt: new Date(joinedAt * 1000) })
      .where(eq(bucketMembers.bucketId, id));
    return id;
  }

  const mode = async (userId: number) =>
    (await db.query.userSettings.findFirst({ where: eq(userSettings.userId, userId) }))?.bucketSort;

  it("sorts by name or by when each bucket joined the list, and custom brings the dragged order back", async () => {
    const me = await seedUser();
    const [pear, apple, mango] = [
      await named(me, "pear", 1000),
      await named(me, "Apple", 2000),
      await named(me, "mango", 3000),
    ];
    session.userId = me;
    await reorderBucketsAction([mango, pear, apple]);

    expect(await setBucketSortAction(BUCKET_SORT.alpha)).toEqual({ ok: true });
    expect(await order(me)).toEqual([apple, mango, pear]);
    await setBucketSortAction(BUCKET_SORT.oldest);
    expect(await order(me)).toEqual([pear, apple, mango]);
    await setBucketSortAction(BUCKET_SORT.custom);
    expect(await order(me)).toEqual([mango, pear, apple]);
  });

  it("puts a new bucket in its place by itself when sorted", async () => {
    const me = await seedUser();
    const [b, d] = [await named(me, "b", 1000), await named(me, "d", 2000)];
    session.userId = me;
    await setBucketSortAction(BUCKET_SORT.alpha);

    const c = await named(me, "c", 3000);
    expect(await order(me)).toEqual([b, c, d]);
  });

  it("switches to custom, from the order seen, when a tab is dragged", async () => {
    const me = await seedUser();
    const [a, b, c] = [
      await named(me, "a", 1000),
      await named(me, "b", 2000),
      await named(me, "c", 3000),
    ];
    session.userId = me;
    await setBucketSortAction(BUCKET_SORT.alpha);

    await reorderBucketsAction([c, a, b]);
    expect(await mode(me)).toBe(BUCKET_SORT.custom);
    expect(await order(me)).toEqual([c, a, b]);
  });

  it("is each person's own and refuses an unknown mode", async () => {
    const owner = await seedUser();
    const member = await seedUser();
    const [b, a] = [await named(owner, "b", 1000), await named(owner, "a", 2000)];
    await seedMember(a, member);
    await seedMember(b, member);
    session.userId = owner;
    await setBucketSortAction(BUCKET_SORT.alpha);

    expect(await order(owner)).toEqual([a, b]);
    session.userId = member;
    await reorderBucketsAction([b, a]);
    expect(await order(member)).toEqual([b, a]);
    expect(await order(owner)).toEqual([a, b]);
    expect(await mode(owner)).toBe(BUCKET_SORT.alpha);
    expect(await mode(member)).toBe(BUCKET_SORT.custom);
    expect(await setBucketSortAction("newest")).toMatchObject({ ok: false });
    expect(await mode(member)).toBe(BUCKET_SORT.custom);
  });
});
