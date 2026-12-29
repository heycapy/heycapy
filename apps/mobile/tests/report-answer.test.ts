import { expect, it, vi } from "vitest";
import { AnswerReport, REPORT_MAX_LENGTH } from "@heycapy/core/feedback";
import { reportCall } from "@/capy/report/report-call";

vi.mock("expo-device", () => ({ modelName: "iPhone 15", osName: "iOS", osVersion: "26.2" }));
vi.mock("expo-constants", () => ({ default: { expoConfig: { version: "1.0.0" } } }));

it("sends the answer with what was asked, the app and the phone", () => {
  const { body } = reportCall("plan my day", "no.");
  expect(body).toEqual({
    question: "plan my day",
    answer: "no.",
    app: "1.0.0",
    phone: "iPhone 15, iOS 26.2",
  });
  expect(AnswerReport.safeParse(body).success).toBe(true);
});

it("cuts what is longer than the server takes, so it can still be reported", () => {
  const long = "a".repeat(REPORT_MAX_LENGTH + 1);
  expect(AnswerReport.safeParse(reportCall(long, long).body).success).toBe(true);
});
