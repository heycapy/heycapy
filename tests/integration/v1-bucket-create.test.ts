import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { BUCKET_KINDS } from "@heycapy/core/buckets/new";
import { parseFields } from "@heycapy/core/rules/parse";
import { POST } from "@/app/api/v1/buckets/route";
import { BUCKET_NAME_MAX_LENGTH, DUPLICATE_BUCKET_NAME_ERROR } from "@/constants";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { KIND_TEMPLATES } from "@/lib/buckets/constants";
import { db } from "@/lib/db";
import { buckets, templates } from "@/lib/db/schema";
import { seed } from "@/lib/db/seed";
import { resetSchedulerEnvironment, seedUser, useSchedulerEnvironment } from "./helpers";
import { fetchPage } from "./sync-device";

beforeEach(() => useSchedulerEnvironment(new Date("2026-03-10T12:00:00Z")));
afterEach(() => resetSchedulerEnvironment());

async function person() {
  const userId = await seedUser();
  await seed(userId);
  return userId;
}

const make = (userId: number, body: unknown, token = issueApiToken(db, userId, "iPhone")) =>
  POST(
    new Request("http://localhost/x", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
  );

const mine = (userId: number) => db.query.buckets.findMany({ where: eq(buckets.userId, userId) });

describe("making a bucket from the app", () => {
  it.each(BUCKET_KINDS)(
    "makes a %s one like the web does, and the next sync brings it",
    async (kind) => {
      const me = await person();
      const made = await make(me, { name: "  garden ", kind });
      expect(made.status).toBe(201);
      const { bucketId } = (await made.json()) as { bucketId: number };

      const template = await db.query.templates.findFirst({
        where: and(eq(templates.name, KIND_TEMPLATES[kind]), eq(templates.isBuiltin, true)),
      });
      const [bucket] = await mine(me);
      expect(bucket).toMatchObject({ id: bucketId, name: "garden" });
      const rules = JSON.parse(template?.rulesJson ?? "") as { items: unknown };
      expect(JSON.parse(bucket.itemsRules)).toEqual(rules.items);

      const ids = fetchPage(me, 0).records.map(({ entity, id }) => `${entity} ${id}`);
      expect(ids).toContain(`bucket ${bucketId}`);
    }
  );

  it.each([
    ["reminders", []],
    ["subscriptions", ["Amount", "Plan", "Website", "Auto-renew"]],
    ["work", ["Priority", "Project", "Notes"]],
    ["birthdays", ["Date of birth"]],
  ] as const)("gives a %s one the fields it is for", async (kind, labels) => {
    const me = await person();
    await make(me, { name: "garden", kind });
    const [bucket] = await mine(me);
    expect(parseFields(bucket.fieldSchema).map(({ label }) => label)).toEqual(labels);
  });

  it("refuses a name that is empty, too long or already used", async () => {
    const me = await person();
    await make(me, { name: "Home", kind: "work" });
    const refusals = [
      ["  ", /required/],
      ["a".repeat(BUCKET_NAME_MAX_LENGTH + 1), /too long/],
      ["home", DUPLICATE_BUCKET_NAME_ERROR],
    ] as const;
    for (const [name, reason] of refusals) {
      const refused = await make(me, { name, kind: "work" });
      expect(refused.status).toBe(400);
      expect(((await refused.json()) as { error: string }).error).toMatch(reason);
    }
    expect(await mine(me)).toHaveLength(1);
  });

  it("needs a sign-in, a name and a kind the app offers", async () => {
    const me = await person();
    expect((await make(me, { name: "garden", kind: "work" }, "nope")).status).toBe(401);
    for (const body of [
      {},
      { name: "garden" },
      { name: 5, kind: "work" },
      { name: "garden", kind: "CI/CD Monitor" },
      { name: "garden", kind: "work", userId: 1 },
    ]) {
      expect((await make(me, body)).status).toBe(400);
    }
    expect(await mine(me)).toHaveLength(0);
  });
});
