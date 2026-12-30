import { z } from "zod";
import { CHANNELS, ReminderOffsets } from "../rules/schemas";
import { parseClock } from "../time/zoned";

// What an app may change of a person's reminder settings. Anything left out stays as it is
export const ReminderSettingsPatch = z.strictObject({
  quietHours: z.strictObject({ from: z.string(), to: z.string() }).nullable().optional(),
  defaultReminders: z.custom<number[]>((v) => ReminderOffsets.safeParse(v).success).optional(),
  // "HH:MM", when all-day items remind and ring
  notifyAt: z
    .string()
    .refine((clock) => parseClock(clock) !== null)
    .optional(),
  repeat: z.enum(["once", "daily"]).optional(),
  notifyWhenOverdue: z.boolean().optional(),
  // null for every channel that is set up
  medium: z.array(z.enum(CHANNELS)).nullable().optional(),
});

export type ReminderSettingsPatch = z.infer<typeof ReminderSettingsPatch>;

const App = z.object({
  id: z.number(),
  name: z.string(),
  url: z.string(),
  chat: z.enum(["discord", "slack"]).nullable(),
  on: z.boolean(),
});

// Where reminders can go besides the phone. `on` is what a bucket without its own choice uses
export const ChannelSetup = z.object({
  telegram: z.object({ available: z.boolean(), connected: z.boolean(), on: z.boolean() }),
  push: z.object({ available: z.boolean(), on: z.boolean() }),
  ntfy: z.object({ ready: z.boolean(), on: z.boolean(), url: z.string(), topic: z.string() }),
  email: z.object({
    ready: z.boolean(),
    on: z.boolean(),
    from: z.string(),
    // Never the password itself
    passwordSaved: z.boolean(),
    to: z.string(),
    server: z.string(),
    port: z.number().nullable(),
    account: z.string(),
  }),
  apps: z.array(App),
  appsMax: z.number(),
});
export type ChannelSetup = z.infer<typeof ChannelSetup>;
export type ChannelApp = z.infer<typeof App>;

const TextInput = z.string().trim().max(500);
const Switch = z.strictObject({ on: z.boolean() }).optional();
export const ChannelSetupPatch = z.strictObject({
  telegram: Switch,
  push: Switch,
  ntfy: z
    .strictObject({ on: z.boolean(), url: TextInput, topic: TextInput.max(100) })
    .partial()
    .optional(),
  email: z
    .strictObject({
      on: z.boolean(),
      from: TextInput,
      password: z.string().min(1).max(500),
      to: z.union([z.literal(""), z.email()]),
      server: TextInput,
      port: z.int().min(1).max(65535),
    })
    .partial()
    .optional(),
});
export type ChannelSetupPatch = z.infer<typeof ChannelSetupPatch>;
