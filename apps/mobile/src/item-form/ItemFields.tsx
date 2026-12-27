import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_DESCRIPTION_MAX_LENGTH, ITEM_TITLE_MAX_LENGTH } from "@heycapy/core/items/constants";
import { parseFields, parseNotificationRules } from "@heycapy/core/rules/parse";
import { TextField } from "@/components/TextField";
import { AssigneeInput } from "./AssigneeInput";
import { TITLE_HAS_DATE } from "./constants";
import { fieldHint, withDue, withRepeat, type Draft } from "./draft";
import { FieldInput } from "./FieldInput";
import { FormRow } from "./FormRow";
import { clockFor, otherClock, type Person } from "./people";
import { ReminderInput } from "./ReminderInput";
import { RepeatInput } from "./RepeatInput";
import { withAssigned, withTitle } from "./title";
import { cityOf } from "./when";
import { WhenInput } from "./WhenInput";

type ItemFieldsProps = {
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  autoFocus?: boolean;
  onChange: (changed: Partial<Draft>) => void;
  onSubmit: () => void;
};

export function ItemFields({
  bucket,
  people,
  draft,
  autoFocus = false,
  onChange,
  onSubmit,
}: ItemFieldsProps) {
  const zone = clockFor(people, draft.assigned);
  const theirs = otherClock(people, draft.assigned);
  return (
    <>
      <FormRow label="title" hint={draft.dueBefore === null ? undefined : TITLE_HAS_DATE}>
        <TextField
          label="title"
          value={draft.title}
          onChangeText={(title) => onChange(withTitle(draft, title, zone, new Date()))}
          maxLength={ITEM_TITLE_MAX_LENGTH}
          autoFocus={autoFocus}
          returnKeyType="done"
          onSubmitEditing={onSubmit}
        />
      </FormRow>
      {people.length > 1 && (
        <FormRow label="for" hint={draft.assigned?.length === 0 ? "no one" : undefined}>
          <AssigneeInput
            people={people}
            value={draft.assigned}
            onChange={(assigned) => onChange(withAssigned(draft, people, assigned, new Date()))}
          />
        </FormRow>
      )}
      <FormRow label="due" hint={theirs ? `on their clock, ${cityOf(theirs)}` : undefined}>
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
      {draft.due !== "" && (
        <FormRow label="repeat">
          <RepeatInput
            value={draft.recurring}
            onChange={(recurring) => onChange(withRepeat(draft.due, recurring, zone))}
          />
        </FormRow>
      )}
      {draft.due !== "" && (
        <FormRow label="reminders" hint={draft.reminders ? undefined : "as set for the bucket"}>
          <ReminderInput
            value={
              draft.reminders ?? parseNotificationRules(bucket.notificationsRules).defaultReminders
            }
            allDay={!draft.due.includes("T")}
            onChange={(reminders) => onChange({ reminders })}
          />
        </FormRow>
      )}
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
