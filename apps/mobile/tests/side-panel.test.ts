import { expect, it } from "vitest";
import { finishesPull } from "@/components/side-panel";

it("finishes after a short pull, however slow", () => {
  expect(finishesPull(32, 0)).toBe(true);
  expect(finishesPull(20, 40)).toBe(false);
});

it("finishes a light flick that hardly moved", () => {
  expect(finishesPull(12, 150)).toBe(true);
  expect(finishesPull(-5, 400)).toBe(false);
});

it("goes back when the finger turns around", () => {
  expect(finishesPull(200, -300)).toBe(false);
  expect(finishesPull(200, -20)).toBe(true);
});
