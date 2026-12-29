import { expect, it } from "vitest";
import { creditsText } from "@/capy/credits-text";

it("says how many credits are left", () => {
  expect(creditsText(42, "ios")).toBe("42 capy credits left");
  expect(creditsText(1, "android")).toBe("1 capy credit left");
});

it("says where to get more on Android only, as plain text", () => {
  for (const left of [0, -3]) {
    expect(creditsText(left, "android")).toContain("get more on heycapy.xyz");
    expect(creditsText(left, "ios")).toMatch(/out of capy credits/);
    expect(creditsText(left, "ios")).not.toMatch(/heycapy\.xyz|get more|buy|web/i);
  }
  expect(creditsText(0, "android")).not.toMatch(/https?:/);
});
