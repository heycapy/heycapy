export const SESSION_COOKIE_NAME = "heycapy_session";
export const SESSION_DURATION_DAYS = process.env.SESSION_DURATION_DAYS
  ? Math.max(1, parseInt(process.env.SESSION_DURATION_DAYS, 10))
  : 30;
export const OTP_TTL_MINUTES = 10;
export const OTP_LENGTH = 6;
export const OTP_SEND_MAX = 3;
export const OTP_SEND_WINDOW_MS = 5 * 60 * 1000;
export const OTP_VERIFY_MAX = 5;
export const OTP_VERIFY_LOCKOUT_MS = 15 * 60 * 1000;
// Tells a leaked token apart from any other secret, for a person and for secret scanners
export const API_TOKEN_PREFIX = "heycapy_";
export const API_TOKEN_BYTES = 32;
// "Last used" is only written this often, so a sync is not a write to this table every time
export const API_TOKEN_USED_EVERY_MS = 60 * 60 * 1000;
export const DEVICE_NAME_MAX_LENGTH = 60;
