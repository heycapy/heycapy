import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { CUSTOM_REPEAT } from "@heycapy/core/items/constants";
import { MAX_REMINDERS_PER_ITEM } from "@heycapy/core/reminders/constants";
import { withReminder } from "@heycapy/core/reminders/custom";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { deadlineDate } from "@heycapy/core/time/editor";
import type { MenuChoice } from "@/components/Menu";
import { REMINDER_CHOICES } from "./constants";
import { remindersOf, type DetailId } from "./details";
import type { Draft } from "./draft";
import { assignedIds, clockFor, toggled, type Person } from "./people";
import { reminderName, reminderTimeText, type ReminderTimes } from "./reminder-times";
import { isChoice, isCustom, repeatChoices } from "./repeat-choices";
import { withAssigned, withPickedRepeat } from "./title";
import { todayIn } from "./when";

export type MenuId = Exclude<DetailId, "due" | "more">;
export type CustomId = "custom repeat" | "custom reminder";

type MenuContext = {
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  now: Date;
  timeOf: ReminderTimes;
  onChange: (changed: Partial<Draft>) => void;
  // What a menu has no room for, null once a plain choice is made instead
  onCustom: (id: CustomId | null) => void;
};

function repeatMenu({ people, draft, now, onChange, onCustom }: MenuContext): MenuChoice[] {
  const zone = clockFor(people, draft.assigned);
  const today = todayIn(now, zone);
  const day = draft.due ? deadlineDate(draft.due, zone) : today;
  const { recurring } = draft;
  const set = (next: RecurringConfig | null) => onChange(withPickedRepeat(draft, next, zone, now));
  return [
    { label: "never", config: null },
    ...repeatChoices(day, recurring),
    { label: "custom…", config: undefined },
  ].map(({ label, config }) => ({
    label,
    picked:
      config === undefined
        ? recurring !== null && isCustom(recurring, day)
        : config === null || recurring === null
          ? config === recurring
          : isChoice({ label, config }, recurring, day),
    onPick: () => {
      if (config !== undefined) {
        set(config);
        return onCustom(null);
      }
      if (!recurring) set(CUSTOM_REPEAT);
      onCustom("custom repeat");
    },
  }));
}

function reminderMenu({ bucket, draft, timeOf, onChange, onCustom }: MenuContext): MenuChoice[] {
  const reminders = remindersOf(bucket, draft);
  const full = reminders.length >= MAX_REMINDERS_PER_ITEM;
  const offered = [...new Set([...REMINDER_CHOICES, ...reminders])].sort((a, b) => a - b);
  return [
    ...offered.map((mins) => {
      const picked = reminders.includes(mins);
      const name = reminderName(mins, !draft.due.includes("T"));
      const time = timeOf(mins);
      return {
        label: time ? `${name} · ${reminderTimeText(time)}` : name,
        picked,
        disabled: full && !picked,
        onPick: () =>
          onChange({
            reminders: picked ? reminders.filter((m) => m !== mins) : withReminder(reminders, mins),
          }),
      };
    }),
    {
      label: "custom…",
      picked: false,
      disabled: full,
      onPick: () => onCustom("custom reminder"),
    },
  ];
}

function peopleMenu({ people, draft, now, onChange }: MenuContext): MenuChoice[] {
  const ids = assignedIds(people, draft.assigned);
  return people.map(({ userId, name }) => ({
    label: name,
    picked: ids.includes(userId),
    onPick: () =>
      onChange(withAssigned(draft, people, toggled(people, draft.assigned, userId), now)),
  }));
}

const MENUS = { repeat: repeatMenu, reminders: reminderMenu, for: peopleMenu };

export const isMenu = (id: DetailId): id is MenuId => id in MENUS;
export const menuOf = (id: MenuId, context: MenuContext): MenuChoice[] => MENUS[id](context);
