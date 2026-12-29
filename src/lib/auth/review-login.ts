import { timingSafeEqual } from "node:crypto";
import { OTP_LENGTH } from "@heycapy/core/auth/constants";
import { isAdmin } from "./admin";

const CODE = new RegExp(`^\\d{${OTP_LENGTH}}$`);

type Setting = { email: string; code: string };

const setting = (): Setting => ({
  email: (process.env.REVIEW_LOGIN_EMAIL ?? "").trim().toLowerCase(),
  code: (process.env.REVIEW_LOGIN_CODE ?? "").trim(),
});

// Why the login stays off although something is set, null when it is on or not wanted
export function reviewLoginProblem({ email, code }: Setting = setting()): string | null {
  if (!email && !code) return null;
  if (!email || !code) return "set both REVIEW_LOGIN_EMAIL and REVIEW_LOGIN_CODE";
  if (!CODE.test(code)) return `REVIEW_LOGIN_CODE must be ${OTP_LENGTH} digits`;
  if (isAdmin(email)) return "REVIEW_LOGIN_EMAIL can't be one of ADMIN_EMAILS";
  return null;
}

// App store reviewers can't read our emails, so this one account has a code that stays the same
function reviewLogin(): Setting | null {
  const login = setting();
  return login.email && reviewLoginProblem(login) === null ? login : null;
}

export const isReviewEmail = (email: string): boolean =>
  reviewLogin()?.email === email.toLowerCase();

// However it is typed it is one account, and one count of wrong codes
export const signInEmail = (email: string): string =>
  isReviewEmail(email) ? email.toLowerCase() : email;

export function isReviewCode(code: string): boolean {
  const login = reviewLogin();
  if (!login || !CODE.test(code)) return false;
  return timingSafeEqual(Buffer.from(code), Buffer.from(login.code));
}
