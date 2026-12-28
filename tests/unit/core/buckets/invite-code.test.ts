import { expect, it } from "vitest";
import {
  formatInviteCode,
  isInviteCode,
  normalizeInviteCode,
} from "@heycapy/core/buckets/invite-code";

it.each([
  "ABCD2345",
  "abcd-2345",
  " abcd 2345 ",
  "https://heycapy.xyz/join/ABCD2345",
  "http://192.168.1.17:3000/join/abcd-2345?from=chat",
  "Join “home” on heycapy: https://heycapy.xyz/join/ABCD2345",
])("finds the code in %s", (input) => {
  expect(normalizeInviteCode(input)).toBe("ABCD2345");
  expect(formatInviteCode(input)).toBe("ABCD-2345");
  expect(isInviteCode(input)).toBe(true);
});

it("is not ready before the code is whole", () => {
  expect(formatInviteCode("abcd")).toBe("ABCD");
  expect(formatInviteCode("abcd2")).toBe("ABCD-2");
  expect(isInviteCode("abcd-234")).toBe(false);
});
