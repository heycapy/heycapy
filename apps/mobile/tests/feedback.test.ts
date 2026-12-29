import { expect, it, vi } from "vitest";
import { AppFeedback } from "@heycapy/core/feedback";
import { feedbackCall, phoneText } from "@/settings/feedback";

const device = vi.hoisted(() => ({
  modelName: "iPhone 15" as string | null,
  osName: "iOS" as string | null,
  osVersion: "26.2" as string | null,
}));
vi.mock("expo-device", () => device);
vi.mock("expo-constants", () => ({ default: { expoConfig: { version: "1.0.0" } } }));

it("sends the app's version and the phone along, in the shape the server takes", () => {
  const { body } = feedbackCall("no loader");
  expect(body).toEqual({ message: "no loader", app: "1.0.0", phone: "iPhone 15, iOS 26.2" });
  expect(AppFeedback.safeParse(body).success).toBe(true);
});

it("names what is known of a phone, never nothing", () => {
  expect(phoneText("Pixel 9", "Android", null)).toBe("Pixel 9, Android");
  expect(phoneText(null, "Android", "16")).toBe("Android 16");
  expect(phoneText(null, null, null)).toBe("unknown");
});
