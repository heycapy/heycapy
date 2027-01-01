import type { ReactNode } from "react";
import type { IconName } from "@/components/ui/icons";
import { WHEN_DUE } from "@heycapy/core/reminders/constants";
import { earlyOf, remindersText } from "@heycapy/core/reminders/early";
import { repeatName } from "@heycapy/core/items/repeat-choices";
import type { FieldDef, RecurringConfig, StatusDef } from "@heycapy/core/rules/schemas";
import { ItemFieldChipPanel } from "./ItemFieldChipPanel";
import { ItemStatusField } from "./ItemStatusField";
import { RepeatChoice } from "./RepeatChoice";
import { ReminderPicker } from "./ReminderPicker";
import type { DetailPanelId } from "./constants";

export type FieldChip = {
  key: string;
  name: string;
  label: string;
  prefix?: string;
  required: boolean;
  set: boolean;
  invalid: boolean;
  field: FieldDef;
  value: unknown;
};

export type DetailsInput = {
  dateSlot: ReactNode;
  // The days offered before there is a date, where there is room to show them
  quickDates?: { label: string; pick: () => void }[];
  datePart: string;
  clock?: ReactNode;
  withStatus: boolean;
  status: string;
  statuses: StatusDef[];
  recurring?: RecurringConfig | null;
  reminders?: number[] | null;
  bucketReminders?: number[];
  assignee?: { label: string; set: boolean; field: ReactNode; clear?: () => void };
  fieldChips?: FieldChip[];
  onFieldChange?: (key: string, value: unknown) => void;
  onFieldClear?: (key: string) => void;
  onStatusChange: (v: string) => void;
  onRecurringChange?: (v: RecurringConfig | null) => void;
  onRemindersChange?: (v: number[]) => void;
  urgent?: boolean;
  onUrgentChange?: (v: boolean) => void;
};

export type DetailEntry = {
  id: DetailPanelId;
  group: "main" | "fields";
  name: string;
  label: string;
  prefix?: string;
  icon?: IconName;
  dot?: string;
  required: boolean;
  set: boolean;
  invalid: boolean;
  needsDate: boolean;
  fieldKey?: string;
  clear?: () => void;
  // One or the other: a chip opens an editor, or goes on and off itself
  editor?: (close: () => void) => ReactNode;
  toggle?: () => void;
};

export function buildDetails(input: DetailsInput): DetailEntry[] {
  const {
    datePart,
    status,
    statuses,
    recurring,
    reminders,
    bucketReminders,
    assignee,
    fieldChips,
  } = input;
  const hasDate = datePart.length > 0;
  const reminderList = reminders ?? bucketReminders ?? [];
  const early = earlyOf(reminderList).length > 0;
  const entries: DetailEntry[] = [];

  const { onRecurringChange, onRemindersChange } = input;
  if (onRecurringChange) {
    const set = hasDate && !!recurring?.enabled;
    entries.push({
      id: "repeat",
      group: "main",
      name: "repeat",
      label: set ? repeatName(recurring) : "repeat",
      icon: "reload",
      required: false,
      set,
      invalid: false,
      needsDate: true,
      clear: set ? () => onRecurringChange(null) : undefined,
      editor: (close) => (
        <RepeatChoice
          recurring={recurring}
          day={datePart}
          onChange={onRecurringChange}
          onDone={close}
        />
      ),
    });
  }

  if (onRemindersChange && bucketReminders) {
    const set = hasDate && (early || reminderList.length === 0);
    entries.push({
      id: "reminders",
      group: "main",
      name: "early reminder",
      label: set ? remindersText(reminderList) : "early reminder",
      prefix: set && early ? "early reminder" : undefined,
      icon: "bell",
      required: false,
      set,
      invalid: false,
      needsDate: true,
      clear: set ? () => onRemindersChange([WHEN_DUE]) : undefined,
      editor: () => (
        <ReminderPicker
          reminders={reminderList}
          followsBucket={!reminders}
          onChange={onRemindersChange}
        />
      ),
    });
  }

  const { urgent = false, onUrgentChange } = input;
  if (hasDate && onUrgentChange) {
    entries.push({
      id: "urgent",
      group: "main",
      name: "urgent",
      label: "urgent",
      icon: "alarm",
      required: false,
      set: urgent,
      invalid: false,
      needsDate: true,
      toggle: () => onUrgentChange(!urgent),
    });
  }

  if (assignee) {
    entries.push({
      id: "assignee",
      group: "main",
      name: "assignee",
      label: assignee.label,
      icon: "user-plus",
      required: false,
      set: assignee.set,
      invalid: false,
      needsDate: false,
      clear: assignee.set ? assignee.clear : undefined,
      editor: () => assignee.field,
    });
  }

  if (input.withStatus) {
    entries.push({
      id: "status",
      group: "main",
      name: "status",
      label: status,
      dot: statusDefColor(statuses, status),
      required: false,
      set: true,
      invalid: false,
      needsDate: false,
      editor: () => (
        <ItemStatusField status={status} statuses={statuses} onChange={input.onStatusChange} />
      ),
    });
  }

  for (const chip of fieldChips ?? []) {
    entries.push({
      id: `field:${chip.key}`,
      group: "fields",
      name: chip.name,
      label: chip.label,
      prefix: chip.prefix,
      required: chip.required,
      set: chip.set,
      invalid: chip.invalid,
      needsDate: false,
      fieldKey: chip.key,
      clear: chip.set && input.onFieldClear ? () => input.onFieldClear?.(chip.key) : undefined,
      editor: (close) => (
        <ItemFieldChipPanel
          field={chip.field}
          value={chip.value}
          invalid={chip.invalid}
          onChange={(next) => input.onFieldChange?.(chip.key, next)}
          onDone={close}
        />
      ),
    });
  }

  return entries;
}

function statusDefColor(statuses: StatusDef[], status: string): string | undefined {
  return statuses.find((s) => s.name === status)?.color;
}
