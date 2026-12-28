import { z } from "zod";
import { RecurringConfig } from "../rules/schemas";

import { PUSH_MAX_MUTATIONS } from "./constants";

export const PushEnvelope = z.object({
  deviceId: z.uuid(),
  mutations: z
    .array(z.object({ seq: z.int().positive(), type: z.string() }).loose())
    .max(PUSH_MAX_MUTATIONS),
});

const Recurring = z.custom<RecurringConfig>((v) => RecurringConfig.safeParse(v).success);
const Properties = z.record(z.string(), z.unknown());
const Fields = {
  deadline: z.string().nullable(),
  status: z.string(),
  recurring: Recurring.nullable(),
  properties: Properties.nullable(),
  reminders: z.array(z.number()).nullable(),
  urgent: z.boolean(),
  assigneeIds: z.array(z.int()),
  clock: z.string().nullable(),
};

const Seq = z.int().positive();

export const ItemCreate = z.strictObject({
  seq: Seq,
  type: z.literal("item.create"),
  id: z.uuid(),
  bucketId: z.int(),
  title: z.string(),
  description: z.string().optional(),
  deadline: Fields.deadline,
  status: Fields.status.optional(),
  recurring: Fields.recurring.optional(),
  properties: Fields.properties.optional(),
  reminders: Fields.reminders.optional(),
  urgent: Fields.urgent.optional(),
  assigneeIds: Fields.assigneeIds.optional(),
  clock: Fields.clock.optional(),
});

const Patch = z.strictObject({
  title: z.string().optional(),
  description: z.string().nullable().optional(),
  deadline: Fields.deadline.optional(),
  status: Fields.status.optional(),
  recurring: Fields.recurring.optional(),
  properties: Fields.properties.optional(),
  reminders: Fields.reminders.optional(),
  urgent: Fields.urgent.optional(),
  assigneeIds: Fields.assigneeIds.optional(),
  clock: Fields.clock.optional(),
});

export const ItemPatchMutation = z.strictObject({
  seq: Seq,
  type: z.literal("item.patch"),
  id: z.uuid(),
  patch: Patch,
});

export const ItemDelete = z.strictObject({
  seq: Seq,
  type: z.literal("item.delete"),
  id: z.uuid(),
});

// Moves the reminder and leaves the date, null takes it back
export const ItemRemind = z.strictObject({
  seq: Seq,
  type: z.literal("item.remind"),
  id: z.uuid(),
  at: z.iso.datetime().nullable(),
});

// Moves only this date, a repeat carries on as before
export const ItemMove = z.strictObject({
  seq: Seq,
  type: z.literal("item.move"),
  id: z.uuid(),
  deadline: z.union([z.iso.date(), z.iso.datetime()]),
  clock: z.string(),
});

// Moves it in the bucket's own order, to the top for null
export const ItemPlace = z.strictObject({
  seq: Seq,
  type: z.literal("item.place"),
  id: z.uuid(),
  after: z.uuid().nullable(),
});

export const Mutation = z.discriminatedUnion("type", [
  ItemCreate,
  ItemPatchMutation,
  ItemDelete,
  ItemRemind,
  ItemMove,
  ItemPlace,
]);

export type Mutation = z.infer<typeof Mutation>;
export type RawMutation = z.infer<typeof PushEnvelope>["mutations"][number];
export type PushResult =
  | { seq: number; result: "applied" | "duplicate" }
  | { seq: number; result: "rejected"; reason: string };
