import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { POST as otpPOST } from "@/app/api/v1/auth/otp/route";
import { POST as tokenPOST } from "@/app/api/v1/auth/token/route";
import { deleteWithCode, sendDeletionCode } from "@/lib/account/deletion";
import { OTP_VERIFY_MAX } from "@/lib/auth/constants";
import { sendLoginCode, verifyLoginCode } from "@/lib/auth/login";
import { reviewLoginProblem } from "@/lib/auth/review-login";
import { db } from "@/lib/db";
import { otps, users } from "@/lib/db/schema";
import type * as EmailModule from "@/lib/notifications/email";

const sendEmail = vi.hoisted(() => vi.fn(async (_email: { to: string }) => {}));
vi.mock("@/lib/notifications/email", async (importOriginal) => ({
  ...(await importOriginal<typeof EmailModule>()),
  sendEmail,
}));

const CODE = "482913";
let email = "";
let count = 0;

beforeEach(() => {
  email = `review-${++count}@heycapy.test`;
  vi.stubEnv("E2E_TEST_MODE", "");
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("ADMIN_EMAILS", "boss@heycapy.test");
  vi.stubEnv("REVIEW_LOGIN_EMAIL", email);
  vi.stubEnv("REVIEW_LOGIN_CODE", CODE);
  sendEmail.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

const accounts = (address: string) => db.query.users.findMany({ where: eq(users.email, address) });
const post = (body: unknown) =>
  new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) });

it("signs the reviewer in from the app with the fixed code, again and again, without an email", async () => {
  for (let i = 0; i < 5; i++) {
    const asked = await otpPOST(post({ email }));
    expect([asked.status, await asked.json()]).toEqual([200, {}]);
    const signedIn = await tokenPOST(post({ email, code: CODE, deviceName: "iPhone" }));
    expect(signedIn.status).toBe(201);
  }
  expect(sendEmail).not.toHaveBeenCalled();
  expect(await accounts(email)).toHaveLength(1);
});

it("is one account and one count of wrong codes, however the email is typed", async () => {
  expect((await verifyLoginCode(email.toUpperCase(), CODE)).ok).toBe(true);
  expect(await accounts(email)).toHaveLength(1);
  expect(await accounts(email.toUpperCase())).toHaveLength(0);

  for (let i = 0; i < OTP_VERIFY_MAX; i++) {
    const typed = email.slice(0, i).toUpperCase() + email.slice(i);
    expect(await verifyLoginCode(typed, "000000")).toMatchObject({ reason: "wrongCode" });
  }
  expect(await verifyLoginCode(email, CODE)).toMatchObject({ reason: "limited" });
  expect(await verifyLoginCode(email.toUpperCase(), CODE)).toMatchObject({ reason: "limited" });
});

it("opens no other account, which still needs its emailed code", async () => {
  const other = `someone-${count}@heycapy.test`;
  expect((await sendLoginCode(other)).ok).toBe(true);
  expect(sendEmail).toHaveBeenCalledTimes(1);
  expect(await verifyLoginCode(other, CODE)).toMatchObject({ reason: "wrongCode" });
  const sent = await db.query.otps.findFirst({ where: eq(otps.email, other) });
  expect((await verifyLoginCode(other, sent?.code ?? "")).ok).toBe(true);
});

it("lets the reviewer delete the account and sign in to a new one", async () => {
  const first = await verifyLoginCode(email, CODE);
  if (!first.ok) throw new Error(first.error);
  const person = { userId: first.user.id, email };
  expect(await sendDeletionCode(person)).toEqual({ ok: true });
  expect((await deleteWithCode(person, "000000")).ok).toBe(false);
  expect(await deleteWithCode(person, CODE)).toEqual({ ok: true });
  expect(await accounts(email)).toHaveLength(0);
  expect(sendEmail).not.toHaveBeenCalled();
  expect((await verifyLoginCode(email, CODE)).ok).toBe(true);
});

it.each([
  ["nothing is set", { email: "", code: "" }, null],
  ["only the email is set", { code: "" }, /both/],
  ["only the code is set", { email: "" }, /both/],
  ["the code is too short", { code: "4829" }, /6 digits/],
  ["the code isn't digits", { code: "48291a" }, /6 digits/],
  ["it is an admin", { email: "Boss@heycapy.test" }, /ADMIN_EMAILS/],
])("is off when %s", async (_, changed: { email?: string; code?: string }, problem) => {
  const login = { email, code: CODE, ...changed };
  vi.stubEnv("REVIEW_LOGIN_EMAIL", login.email);
  vi.stubEnv("REVIEW_LOGIN_CODE", login.code);
  if (problem) expect(reviewLoginProblem()).toMatch(problem);
  else expect(reviewLoginProblem()).toBeNull();

  const address = (login.email || email).toLowerCase();
  expect(await verifyLoginCode(address, login.code || CODE)).toMatchObject({ ok: false });
  await sendLoginCode(address);
  expect(sendEmail).toHaveBeenCalledTimes(1);
});
