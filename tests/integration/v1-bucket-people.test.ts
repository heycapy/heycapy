import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { and, eq } from "drizzle-orm";
import { DELETE as cancelRoute } from "@/app/api/v1/buckets/[id]/invites/[inviteId]/route";
import { GET as listRoute, POST as inviteRoute } from "@/app/api/v1/buckets/[id]/invites/route";
import { DELETE as removeRoute } from "@/app/api/v1/buckets/[id]/members/[memberId]/route";
import { PUT as ownerRoute } from "@/app/api/v1/buckets/[id]/owner/route";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { redeemInvite } from "@/lib/buckets/invites";
import { db } from "@/lib/db";
import { bucketMembers, buckets } from "@/lib/db/schema";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedMember,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

beforeEach(() => useSchedulerEnvironment(new Date("2026-03-10T12:00:00Z")));
afterEach(() => {
  resetSchedulerEnvironment();
  vi.unstubAllEnvs();
});

const NO_CHANNELS = { medium: [], webhooks: [] };

function appOf(userId: number, bucketId: number, token = issueApiToken(db, userId, "iPhone")) {
  const id = String(bucketId);
  const ask = (method: string, body?: unknown) =>
    new Request("http://localhost/x", {
      method,
      headers: { authorization: `Bearer ${token}` },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  const params = Promise.resolve({ id });
  return {
    list: () => listRoute(ask("GET"), { params }),
    invite: () => inviteRoute(ask("POST"), { params }),
    cancel: (inviteId: number | string) =>
      cancelRoute(ask("DELETE"), {
        params: Promise.resolve({ id, inviteId: String(inviteId) }),
      }),
    remove: (memberId: number | string) =>
      removeRoute(ask("DELETE"), {
        params: Promise.resolve({ id, memberId: String(memberId) }),
      }),
    makeOwner: (body: unknown) => ownerRoute(ask("PUT", body), { params }),
  };
}

type Invites = { invites: { id: number; expiresAt: string }[]; membersMax: number };
const invitesOf = async (answer: Response) => (await answer.json()) as Invites;

const roleOf = (bucketId: number, userId: number) =>
  db
    .select({ role: bucketMembers.role })
    .from(bucketMembers)
    .where(and(eq(bucketMembers.bucketId, bucketId), eq(bucketMembers.userId, userId)))
    .get()?.role;

async function shared() {
  const owner = await seedUser();
  const member = await seedUser();
  const bucketId = await seedBucket(owner);
  await seedMember(bucketId, member);
  return { owner, member, bucketId };
}

describe("inviting from the app", () => {
  it("gives a code that lets one person in, and lists it until then", async () => {
    vi.stubEnv("APP_URL", "https://capy.test/");
    const { owner, bucketId } = await shared();
    const app = appOf(owner, bucketId);
    const answer = await app.invite();
    expect(answer.headers.get("cache-control")).toBe("no-store");
    const { code, appUrl } = (await answer.json()) as { code: string; appUrl: string };
    expect(appUrl).toBe("https://capy.test");
    expect(await invitesOf(await app.list())).toEqual({
      invites: [{ id: expect.any(Number) as number, expiresAt: "2026-03-12T12:00:00.000Z" }],
      membersMax: 5,
    });

    const guest = await seedUser();
    expect(redeemInvite(guest, code, NO_CHANNELS).ok).toBe(true);
    expect(roleOf(bucketId, guest)).toBe("member");
    expect((await invitesOf(await app.list())).invites).toEqual([]);
  });

  it("cancels an invite, which then lets nobody in", async () => {
    const { owner, bucketId } = await shared();
    const app = appOf(owner, bucketId);
    const { code } = (await (await app.invite()).json()) as { code: string };
    const id = (await invitesOf(await app.list())).invites[0]?.id ?? 0;
    expect((await app.cancel(id)).status).toBe(204);
    expect(redeemInvite(await seedUser(), code, NO_CHANNELS).ok).toBe(false);
    expect((await app.cancel(id)).status).toBe(400);
  });

  it("is only for the owner", async () => {
    const { owner, member, bucketId } = await shared();
    await appOf(owner, bucketId).invite();
    const id = (await invitesOf(await appOf(owner, bucketId).list())).invites[0]?.id ?? 0;
    const app = appOf(member, bucketId);
    expect((await app.invite()).status).toBe(400);
    expect((await invitesOf(await app.list())).invites).toEqual([]);
    expect((await app.cancel(id)).status).toBe(400);
    expect((await invitesOf(await appOf(owner, bucketId).list())).invites).toHaveLength(1);
  });
});

describe("changing who is in a bucket from the app", () => {
  it("removes someone", async () => {
    const { owner, member, bucketId } = await shared();
    expect((await appOf(owner, bucketId).remove(member)).status).toBe(204);
    expect(roleOf(bucketId, member)).toBeUndefined();
    expect((await appOf(owner, bucketId).remove(owner)).status).toBe(400);
    expect(roleOf(bucketId, owner)).toBe("owner");
  });

  it("makes someone else the owner, who stays the only one", async () => {
    const { owner, member, bucketId } = await shared();
    expect((await appOf(owner, bucketId).makeOwner({ userId: member })).status).toBe(204);
    expect([roleOf(bucketId, owner), roleOf(bucketId, member)]).toEqual(["member", "owner"]);
    expect(db.select().from(buckets).where(eq(buckets.id, bucketId)).get()?.userId).toBe(member);
    expect((await appOf(owner, bucketId).makeOwner({ userId: owner })).status).toBe(400);
  });

  it("is only for the owner, and only about people in the bucket", async () => {
    const { owner, member, bucketId } = await shared();
    const outsider = await seedUser();
    const other = await seedUser();
    await seedMember(bucketId, other);
    expect((await appOf(member, bucketId).remove(other)).status).toBe(400);
    expect((await appOf(member, bucketId).makeOwner({ userId: member })).status).toBe(400);
    expect((await appOf(owner, bucketId).remove(outsider)).status).toBe(400);
    expect((await appOf(owner, bucketId).makeOwner({ userId: outsider })).status).toBe(400);
    expect(roleOf(bucketId, other)).toBe("member");
    expect(roleOf(bucketId, owner)).toBe("owner");
  });

  it("refuses what makes no sense, and anyone who isn't signed in", async () => {
    const { owner, member, bucketId } = await shared();
    const app = appOf(owner, bucketId);
    expect((await app.remove("abc")).status).toBe(400);
    expect((await app.cancel("abc")).status).toBe(400);
    expect((await app.makeOwner({ userId: "x" })).status).toBe(400);
    const nobody = appOf(owner, bucketId, "nope");
    const answers = await Promise.all([
      nobody.list(),
      nobody.invite(),
      nobody.cancel(1),
      nobody.remove(member),
      nobody.makeOwner({ userId: member }),
    ]);
    expect(answers.map(({ status }) => status)).toEqual([401, 401, 401, 401, 401]);
    expect(roleOf(bucketId, member)).toBe("member");
  });
});
