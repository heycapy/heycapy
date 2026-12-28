import { afterEach, beforeEach, expect, it } from "vitest";
import { listBuckets } from "@heycapy/core/buckets/list";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { PUT } from "@/app/api/v1/buckets/order/route";
import { BUCKET_ORDER_MAX } from "@/constants";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { listLiveBuckets } from "@/lib/buckets/access";
import { db } from "@/lib/db";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedMember,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";
import { fetchPage } from "./sync-device";

beforeEach(() => useSchedulerEnvironment(new Date("2026-03-10T12:00:00Z")));
afterEach(() => resetSchedulerEnvironment());

const put = (userId: number, body: unknown, token = issueApiToken(db, userId, "iPhone")) =>
  PUT(
    new Request("http://localhost/x", {
      method: "PUT",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
  );
const onWeb = async (userId: number) => (await listLiveBuckets(userId)).map((b) => b.id);
const onPhone = (userId: number) =>
  listBuckets(fetchPage(userId, 0).records as StoredRecord[], userId).map((b) => b.id);

it("arranges a person's buckets for the web and for the next sync, and for nobody else", async () => {
  const [me, friend] = [await seedUser(), await seedUser()];
  const [a, b, c] = [await seedBucket(me), await seedBucket(me), await seedBucket(me)];
  for (const id of [a, b, c]) await seedMember(id, friend);

  expect((await put(me, { ids: [c, a, b] })).status).toBe(204);
  expect(await onWeb(me)).toEqual([c, a, b]);
  expect(onPhone(me)).toEqual([c, a, b]);
  expect(await onWeb(friend)).toEqual([a, b, c]);
  expect(onPhone(friend)).toEqual([a, b, c]);
});

it("needs a sign-in and a list of bucket ids", async () => {
  const me = await seedUser();
  const a = await seedBucket(me);
  expect((await put(me, { ids: [a] }, "nope")).status).toBe(401);
  for (const ids of [undefined, [a, -1], ["x"], Array(BUCKET_ORDER_MAX + 1).fill(a)]) {
    expect((await put(me, { ids })).status).toBe(400);
  }
});
