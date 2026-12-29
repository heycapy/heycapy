import { expect, it } from "vitest";
import { creditsLeftText } from "@/capy/credits-left";

it("says how many credits are left", () => {
  expect(creditsLeftText(42)).toBe("42 capy credits left");
  expect(creditsLeftText(1)).toBe("1 capy credit left");
});
