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
import { reminderName } from "./reminder-times";
import { isChoice, isCustom, repeatChoices, repeatName } from "./repeat-choices";
import { withAssigned, withPickedRepeat } from "./title";
import { todayIn } from "./when";

export type MenuId = Exclude<DetailId, "due" | "more">;
export type CustomId = "custom repeat" | "custom reminder";

type MenuContext = {
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  now: Date;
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
  const own = recurring !== null && isCustom(recurring, day) ? recurring : null;
  const pick = (config: RecurringConfig | null) => () => {
    set(config);
    onCustom(null);
  };
  const openCustom = () => {
    if (!recurring) set(CUSTOM_REPEAT);
    onCustom("custom repeat");
  };
  return [
    { label: "never", picked: recurring === null, onPick: pick(null) },
    ...repeatChoices(day, recurring).map((choice) => ({
      label: choice.label,
      picked: recurring !== null && isChoice(choice, recurring, day),
      onPick: pick(choice.config),
    })),
    // Named, so it is clear what is set and where to change it
    ...(own ? [{ label: repeatName(own), picked: true, onPick: openCustom }] : []),
    { label: "custom…", picked: false, onPick: openCustom },
  ];
}

function reminderMenu({ bucket, draft, onChange, onCustom }: MenuContext): MenuChoice[] {
  const reminders = remindersOf(bucket, draft);
  const full = reminders.length >= MAX_REMINDERS_PER_ITEM;
  const offered = [...new Set([...REMINDER_CHOICES, ...reminders])].sort((a, b) => a - b);
  return [
    ...offered.map((mins) => {
      const picked = reminders.includes(mins);
      return {
        label: reminderName(mins, !draft.due.includes("T")),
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
