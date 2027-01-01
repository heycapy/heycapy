import { and, eq, isNotNull, isNull, notInArray } from "drizzle-orm";
import { db } from "./index";
import { templates } from "./schema";
import type { BucketSchema } from "@heycapy/core/rules/schemas";

type BuiltinTemplate = {
  name: string;
  description: string;
  rulesJson: string;
  fieldSchemaJson: string;
};

// Notification settings a template leaves out follow the owner's tweaks
const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  {
    name: "Blank",
    description: "Empty template. Start from scratch.",
    rulesJson: JSON.stringify({
      notifications: {},
      items: {
        sortBy: "created_at",
        drag: false,
        readonly: false,
        showCompleted: true,
        defaultDeadlineOffsetDays: null,
      },
      personality: { toneOverride: null },
    }),
    fieldSchemaJson: JSON.stringify({
      fields: [],
    } satisfies BucketSchema),
  },
  {
    name: "Reminders",
    description: "General reminders. Notifies at deadline.",
    rulesJson: JSON.stringify({
      notifications: {},
      items: {
        sortBy: "deadline",
        drag: false,
        readonly: false,
        showCompleted: true,
        defaultDeadlineOffsetDays: null,
      },
      personality: { toneOverride: null },
    }),
    fieldSchemaJson: JSON.stringify({
      fields: [],
      notifyWhenOverdue: true,
    } satisfies BucketSchema),
  },
  {
    name: "Subscriptions",
    description: "Track recurring bills. Notifies 3 days and 1 day before renewal.",
    rulesJson: JSON.stringify({
      notifications: {
        notifyAt: "09:00",
        defaultReminders: [4320],
      },
      items: {
        sortBy: "deadline",
        drag: false,
        readonly: false,
        showCompleted: true,
        defaultDeadlineOffsetDays: 30,
      },
      personality: { toneOverride: null },
    }),
    fieldSchemaJson: JSON.stringify({
      fields: [
        {
          key: "amount",
          label: "Amount",
          type: "currency",
          currency: "$",
          showInRow: true,
          validation: { required: true },
        },
        {
          key: "plan",
          label: "Plan",
          type: "select",
          options: ["free", "basic", "pro", "enterprise"],
        },
        { key: "website", label: "Website", type: "url" },
        { key: "autoRenew", label: "Auto-renew", type: "boolean" },
      ],
      notifyWhenOverdue: true,
    } satisfies BucketSchema),
  },
  {
    name: "Todo",
    description: "Simple manual todo list. Drag to reorder.",
    rulesJson: JSON.stringify({
      notifications: {},
      items: {
        sortBy: "manual",
        drag: true,
        readonly: false,
        showCompleted: true,
        defaultDeadlineOffsetDays: null,
      },
      personality: { toneOverride: null },
    }),
    fieldSchemaJson: JSON.stringify({
      fields: [
        {
          key: "priority",
          label: "Priority",
          type: "select",
          options: ["low", "medium", "high"],
          showInRow: true,
        },
      ],
      notifyWhenOverdue: true,
    } satisfies BucketSchema),
  },
  {
    name: "Work",
    description: "Work tasks with deadlines. Notifies 1 day before, quiet after 6pm.",
    rulesJson: JSON.stringify({
      notifications: {
        notifyAt: "09:00",
        quietHours: { from: "18:00", to: "09:00" },
        defaultReminders: [1440],
      },
      items: {
        sortBy: "deadline",
        drag: false,
        readonly: false,
        showCompleted: true,
        defaultDeadlineOffsetDays: null,
      },
      personality: { toneOverride: "professional" },
    }),
    fieldSchemaJson: JSON.stringify({
      fields: [
        {
          key: "priority",
          label: "Priority",
          type: "select",
          options: ["low", "medium", "high", "urgent"],
          showInRow: true,
        },
        { key: "project", label: "Project", type: "text" },
        { key: "notes", label: "Notes", type: "textarea" },
      ],
      notifyWhenOverdue: true,
    } satisfies BucketSchema),
  },
  {
    name: "Birthdays",
    description: "Comes back every year. Notifies a week before and on the day.",
    rulesJson: JSON.stringify({
      notifications: {
        notifyAt: "09:00",
        defaultReminders: [10080, 0],
      },
      items: {
        sortBy: "deadline",
        drag: false,
        readonly: false,
        showCompleted: true,
        defaultDeadlineOffsetDays: null,
        recurrenceMode: "moveOn",
        defaultRepeat: "yearly",
      },
      personality: { toneOverride: null },
    }),
    fieldSchemaJson: JSON.stringify({
      fields: [{ key: "date_of_birth", label: "Date of birth", type: "date", showInRow: true }],
      notifyWhenOverdue: false,
    } satisfies BucketSchema),
  },
  {
    name: "CI/CD Monitor",
    description: "Track deployments and pipeline runs. Notifies on arrival and when overdue.",
    rulesJson: JSON.stringify({
      notifications: {},
      items: {
        sortBy: "created_at",
        drag: false,
        readonly: false,
        showCompleted: true,
        defaultDeadlineOffsetDays: null,
      },
      personality: { toneOverride: "professional" },
    }),
    fieldSchemaJson: JSON.stringify({
      fields: [
        {
          key: "service",
          label: "Service",
          type: "text",
          showInRow: true,
          validation: { required: true },
        },
        {
          key: "status",
          label: "Status",
          type: "select",
          options: ["passing", "failing", "pending", "cancelled"],
          showInRow: true,
        },
        { key: "url", label: "Run URL", type: "url" },
        { key: "branch", label: "Branch", type: "text" },
      ],
      notifyOnArrival: true,
      notifyWhenOverdue: false,
    } satisfies BucketSchema),
  },
];

export async function seed(_userId: number) {
  // Fetch all existing builtin templates in one query to minimise the race window
  const existingBuiltins = await db.query.templates.findMany({
    where: (tmpl, { and, eq, isNull }) => and(eq(tmpl.isBuiltin, true), isNull(tmpl.userId)),
  });
  const existingByName = new Map(existingBuiltins.map((t) => [t.name, t]));

  for (const t of BUILTIN_TEMPLATES) {
    const existing = existingByName.get(t.name);
    if (existing) {
      await db
        .update(templates)
        .set({
          description: t.description,
          rulesJson: t.rulesJson,
          fieldSchemaJson: t.fieldSchemaJson,
        })
        .where(eq(templates.id, existing.id));
    } else {
      await db.insert(templates).values({ ...t, userId: null, isBuiltin: true });
    }
  }

  const currentNames = BUILTIN_TEMPLATES.map((t) => t.name);
  await db
    .delete(templates)
    .where(
      and(
        eq(templates.isBuiltin, true),
        isNull(templates.userId),
        notInArray(templates.name, currentNames)
      )
    );
  await db.delete(templates).where(and(eq(templates.isBuiltin, true), isNotNull(templates.userId)));
}
