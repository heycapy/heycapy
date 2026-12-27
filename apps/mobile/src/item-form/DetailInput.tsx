import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_DESCRIPTION_MAX_LENGTH } from "@heycapy/core/items/constants";
import { parseFields } from "@heycapy/core/rules/parse";
import { deadlineDate } from "@heycapy/core/time/editor";
import { TextField } from "@/components/TextField";
import { AssigneeInput } from "./AssigneeInput";
import { remindersOf, type DetailId } from "./details";
import { fieldHint, withDue, withRepeat, type Draft } from "./draft";
import { FieldInput } from "./FieldInput";
import { FormRow } from "./FormRow";
import { clockFor, otherClock, type Person } from "./people";
import { ReminderInput } from "./ReminderInput";
import { RepeatInput } from "./RepeatInput";
import { withAssigned } from "./title";
import { cityOf } from "./when";
import { WhenInput } from "./WhenInput";

type DetailInputProps = {
  id: DetailId;
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  // Left off where its name is already above it
  labelled?: boolean;
  onChange: (changed: Partial<Draft>) => void;
  // Picked, with nothing more to set here
  onDone: () => void;
};

export function DetailInput({
  id,
  bucket,
  people,
  draft,
  labelled = true,
  onChange,
  onDone,
}: DetailInputProps) {
  const zone = clockFor(people, draft.assigned);
  const theirs = otherClock(people, draft.assigned);
  const label = labelled ? id : undefined;
  switch (id) {
    case "due":
      return (
        <FormRow label={label} hint={theirs ? `on their clock, ${cityOf(theirs)}` : undefined}>
          <WhenInput
            label="due"
            value={draft.due}
            time="optional"
            shortcuts
            zone={zone}
            onChange={(due) =>
              onChange({ ...withDue(draft, due, zone), duePicked: true, dueBefore: null })
            }
          />
        </FormRow>
      );
    case "repeat":
      return (
        <FormRow label={label}>
          <RepeatInput
            value={draft.recurring}
            day={deadlineDate(draft.due, zone)}
            onDone={onDone}
            onChange={(recurring) => onChange(withRepeat(draft.due, recurring, zone))}
          />
        </FormRow>
      );
    case "reminders":
      return (
        <FormRow label={label} hint={draft.reminders ? undefined : "as set for the bucket"}>
          <ReminderInput
            value={remindersOf(bucket, draft)}
            allDay={!draft.due.includes("T")}
            onChange={(reminders) => onChange({ reminders })}
          />
        </FormRow>
      );
    case "for":
      return (
        <FormRow label={label} hint={draft.assigned?.length === 0 ? "no one" : undefined}>
          <AssigneeInput
            people={people}
            value={draft.assigned}
            onChange={(assigned) => onChange(withAssigned(draft, people, assigned, new Date()))}
          />
        </FormRow>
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
