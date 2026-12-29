import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { CREDITS_FREE_GRANT, PRICING_URL } from "@/constants";
import {
  creditBalance,
  grantPurchasedCredits,
  holdMessageCredit,
  refundMessageCredit,
} from "@/lib/credits";
import { emailIfCreditsRanOut } from "@/lib/credits/ran-out";
import { db } from "@/lib/db";
import { creditLedger, systemErrors, users } from "@/lib/db/schema";
import type * as EmailModule from "@/lib/notifications/email";
import { seedUser } from "./helpers";

const sendEmail = vi.hoisted(() =>
  vi.fn(async (_email: { to: string; subject: string; text: string; html?: string }) => {})
);
vi.mock("@/lib/notifications/email", async (importOriginal) => ({
  ...(await importOriginal<typeof EmailModule>()),
  sendEmail,
}));

beforeEach(() => {
  vi.stubEnv("HOSTED", "true");
  vi.stubEnv("DODO_PAYMENTS_ENVIRONMENT", "live_mode");
  vi.stubEnv("DODO_PAYMENTS_API_KEY", "dodo_test_key");
  vi.stubEnv("DODO_PRODUCT_ID_PACK_5", "pdt_five");
  vi.stubEnv("APP_URL", "https://app.heycapy.test");
  sendEmail.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

async function userWith(credits: number): Promise<number> {
  const userId = await seedUser();
  creditBalance(userId);
  await db
    .insert(creditLedger)
    .values({ userId, amount: credits - CREDITS_FREE_GRANT, kind: "admin" });
  return userId;
}

function hold(userId: number): number {
  const id = holdMessageCredit(userId);
  if (id === null) throw new Error("no credit left to hold");
  return id;
}

it("emails once when the last credit is used, with where to get more", async () => {
  const userId = await userWith(2);
  await emailIfCreditsRanOut(userId, hold(userId));
  expect(sendEmail).not.toHaveBeenCalled();

  await emailIfCreditsRanOut(userId, hold(userId));
  expect(sendEmail).toHaveBeenCalledTimes(1);
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  const email = sendEmail.mock.calls[0][0];
  expect(email.to).toBe(user?.email);
  expect(email.subject).toContain("you're out of capy credits");
  for (const body of [email.text, email.html]) {
    expect(body).toContain("https://app.heycapy.test");
    expect(body).toContain(PRICING_URL);
  }
});

it("emails again once new credits are used up too", async () => {
  const userId = await userWith(1);
  await emailIfCreditsRanOut(userId, hold(userId));
  grantPurchasedCredits(userId, 1, "dodo", `pay-again-${userId}`, "1 credit");
  await emailIfCreditsRanOut(userId, hold(userId));
  expect(sendEmail).toHaveBeenCalledTimes(2);
});

it("emails once for messages answered at the same time", async () => {
  const userId = await userWith(2);
  const [first, second] = [hold(userId), hold(userId)];
  await Promise.all([emailIfCreditsRanOut(userId, second), emailIfCreditsRanOut(userId, first)]);
  expect(sendEmail).toHaveBeenCalledTimes(1);
});

it("stays quiet when a failed message gave its credit back", async () => {
  const userId = await userWith(2);
  const [first, second] = [hold(userId), hold(userId)];
  refundMessageCredit(second);
  await emailIfCreditsRanOut(userId, first);
  expect(sendEmail).not.toHaveBeenCalled();
});

it("stays quiet where nothing can be bought", async () => {
  vi.stubEnv("DODO_PAYMENTS_ENVIRONMENT", "test_mode");
  const userId = await userWith(1);
  await emailIfCreditsRanOut(userId, hold(userId));
  expect(sendEmail).not.toHaveBeenCalled();
});

it("records a failed email and never throws", async () => {
  sendEmail.mockRejectedValueOnce(new Error("bounced"));
  const userId = await userWith(1);
  await expect(emailIfCreditsRanOut(userId, hold(userId))).resolves.toBeUndefined();
  const recorded = await db.query.systemErrors.findFirst({
    where: eq(systemErrors.userId, userId),
  });
  expect(recorded).toMatchObject({ level: "warning", message: "out of credits email failed" });
});
