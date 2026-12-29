import Constants from "expo-constants";
import * as Device from "expo-device";
import { z } from "zod";
import type { AppFeedback } from "@heycapy/core/feedback";
import type { ServerCall } from "@/server/useServerCall";

// "iPhone 15, iOS 26.2"
export function phoneText(
  model: string | null,
  system: string | null,
  version: string | null
): string {
  const runs = [system, version].filter(Boolean).join(" ");
  return [model, runs].filter(Boolean).join(", ") || "unknown";
}

export const feedbackCall = (message: string): ServerCall<undefined> => ({
  path: "feedback",
  method: "POST",
  body: {
    message,
    app: Constants.expoConfig?.version ?? "unknown",
    phone: phoneText(Device.modelName, Device.osName, Device.osVersion),
  } satisfies AppFeedback,
  answer: z.undefined(),
});
