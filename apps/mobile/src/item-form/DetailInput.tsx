import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { CUSTOM_REPEAT, ITEM_DESCRIPTION_MAX_LENGTH } from "@heycapy/core/items/constants";
import { withReminder } from "@heycapy/core/reminders/custom";
import { parseFields } from "@heycapy/core/rules/parse";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { deadlineDate } from "@heycapy/core/time/editor";
import { TextField } from "@/components/TextField";
import { AssigneeInput } from "./AssigneeInput";
import { Calendar } from "./Calendar";
import { Clock } from "./Clock";
import { CustomReminder } from "./CustomReminder";
import { CustomRepeat } from "./CustomRepeat";
import { remindersOf } from "./details";
import { fieldHint, type Draft } from "./draft";
import { FieldInput } from "./FieldInput";
import { FormRow } from "./FormRow";
import { clockFor, type Person } from "./people";
import { ReminderInput } from "./ReminderInput";
import { RepeatInput } from "./RepeatInput";
import { withAssigned, withPickedDue, withPickedRepeat } from "./title";
import { minutesOf, nextDays, withDay, withMinutes, type When } from "./when";
import type { WhenPanel } from "./WhenRows";

export type InputId =
  WhenPanel | "repeat" | "custom repeat" | "reminders" | "custom reminder" | "for" | "more";

type DetailInputProps = {
  id: InputId;
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  onChange: (changed: Partial<Draft>) => void;
  onOpen: (id: InputId | null) => void;
};

export function DetailInput({ id, bucket, people, draft, onChange, onOpen }: DetailInputProps) {
  const zone = clockFor(people, draft.assigned);
  const now = new Date();
  const [today = ""] = nextDays(now, zone);
  const day = draft.due ? deadlineDate(draft.due, zone) : "";
  const setDue = (due: When) => onChange(withPickedDue(draft, due, zone));
  const setRepeat = (recurring: RecurringConfig | null) =>
    onChange(withPickedRepeat(draft, recurring, zone, now));

  switch (id) {
    case "calendar":
      return (
        <Calendar
          value={day}
          today={today}
          onPick={(picked) => {
            setDue(picked === day ? "" : withDay(draft.due, picked, "optional", zone, now));
            onOpen(null);
          }}
        />
      );
    case "clock":
      return (
        <Clock
          value={minutesOf(draft.due, zone)}
          onPick={(time) => setDue(withMinutes(draft.due, time, zone, now))}
        />
      );
    case "repeat":
      return (
        <RepeatInput
          value={draft.recurring}
          day={day || today}
          onPick={(recurring) => {
            setRepeat(recurring);
            onOpen(null);
          }}
          onCustom={() => {
            if (!draft.recurring) setRepeat(CUSTOM_REPEAT);
            onOpen("custom repeat");
          }}
        />
      );
    case "custom repeat":
      return draft.recurring && <CustomRepeat value={draft.recurring} onChange={setRepeat} />;
    case "reminders":
      return (
        <ReminderInput
          value={remindersOf(bucket, draft)}
          allDay={!draft.due.includes("T")}
          onChange={(reminders) => onChange({ reminders })}
          onCustom={() => onOpen("custom reminder")}
        />
      );
    case "custom reminder":
      return (
        <CustomReminder
          onAdd={(mins) => {
            onChange({ reminders: withReminder(remindersOf(bucket, draft), mins) });
            onOpen(null);
          }}
        />
      );
    case "for":
      return (
        <AssigneeInput
          people={people}
          value={draft.assigned}
          onChange={(assigned) => onChange(withAssigned(draft, people, assigned, now))}
        />
      );
    case "more":
      return (
        <>
          {parseFields(bucket.fieldSchema).map((field) => (
            <FormRow
              key={field.key}
              label={field.icon ? `${field.icon} ${field.label}` : field.label}
              hint={fieldHint(field)}
            >
              <FieldInput
                field={field}
                value={draft.properties[field.key]}
                onChange={(value) =>
                  onChange({ properties: { ...draft.properties, [field.key]: value } })
                }
              />
            </FormRow>
          ))}
          <FormRow label="notes">
            <TextField
              label="notes"
              value={draft.notes}
              onChangeText={(notes) => onChange({ notes })}
              maxLength={ITEM_DESCRIPTION_MAX_LENGTH}
              multiline
            />
          </FormRow>
        </>
      );
  }
}
