import { z } from "zod";
import {
  ChannelSetup,
  type ChannelApp,
  type ChannelSetupPatch,
} from "@heycapy/core/reminders/settings";
import type { ServerCall } from "@/server/useServerCall";

const path = "settings/channels";
export type TestTarget = { channel: "telegram" | "ntfy" | "email" } | { app: number };
export type AppDraft = Pick<ChannelApp, "name" | "url" | "on">;

const appBody = ({ name, url, on }: AppDraft) => ({ name, url, isDefault: on });

export const channelCalls = {
  load: { path, method: "GET", answer: ChannelSetup } satisfies ServerCall<ChannelSetup>,
  change: (body: ChannelSetupPatch): ServerCall<ChannelSetup> => ({
    path,
    method: "PATCH",
    body,
    answer: ChannelSetup,
  }),
  test: (body: TestTarget): ServerCall<undefined> => ({
    path: `${path}/test`,
    method: "POST",
    body,
    answer: z.undefined(),
  }),
  telegramLink: {
    path: `${path}/telegram`,
    method: "POST",
    answer: z.object({ url: z.url({ protocol: /^https$/ }) }),
  } satisfies ServerCall<{ url: string }>,
  disconnectTelegram: {
    path: `${path}/telegram`,
    method: "DELETE",
    answer: ChannelSetup,
  } satisfies ServerCall<ChannelSetup>,
  saveApp: (id: number | undefined, draft: AppDraft): ServerCall<ChannelSetup> => ({
    path: id === undefined ? `${path}/apps` : `${path}/apps/${id}`,
    method: id === undefined ? "POST" : "PUT",
    body: appBody(draft),
    answer: ChannelSetup,
  }),
  appSecret: (id: number): ServerCall<{ secret: string }> => ({
    path: `${path}/apps/${id}/secret`,
    method: "GET",
    answer: z.object({ secret: z.string() }),
  }),
  removeApp: (id: number): ServerCall<ChannelSetup> => ({
    path: `${path}/apps/${id}`,
    method: "DELETE",
    answer: ChannelSetup,
  }),
};
