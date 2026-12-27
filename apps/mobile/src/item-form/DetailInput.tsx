import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_DESCRIPTION_MAX_LENGTH } from "@heycapy/core/items/constants";
import { withReminder } from "@heycapy/core/reminders/custom";
import { parseFields } from "@heycapy/core/rules/parse";
import { deadlineDate } from "@heycapy/core/time/editor";
import { TextField } from "@/components/TextField";
import { CustomReminder } from "./CustomReminder";
import { CustomRepeat } from "./CustomRepeat";
import { remindersOf } from "./details";
import { fieldHint, type Draft } from "./draft";
import { FieldInput } from "./FieldInput";
import { FormRow } from "./FormRow";
import type { CustomId } from "./menus";
import { withPickedDue, withPickedRepeat } from "./title";
import { WhenPicker } from "./WhenPicker";
import type { WhenPanel } from "./WhenRows";

export type InputId = WhenPanel | CustomId | "more";

type DetailInputProps = {
  id: InputId;
  bucket: SyncedBucket;
  draft: Draft;
  // The clock its date is read on
  zone: string;
  onChange: (changed: Partial<Draft>) => void;
  onClose: () => void;
};

// What a row or a menu has no room for
export function DetailInput({ id, bucket, draft, zone, onChange, onClose }: DetailInputProps) {
  switch (id) {
    case "calendar":
    case "clock":
      return (
        <WhenPicker
          key={id}
          mode={id === "calendar" ? "date" : "time"}
          value={draft.due}
          zone={zone}
          time="optional"
          onChange={(due) => onChange(withPickedDue(draft, due, zone))}
          onClose={onClose}
        />
      );
    case "custom repeat":
      return (
        draft.recurring && (
          <CustomRepeat
            value={draft.recurring}
            day={deadlineDate(draft.due, zone)}
            onChange={(recurring) => onChange(withPickedRepeat(draft, recurring, zone, new Date()))}
          />
        )
      );
    case "custom reminder":
      return (
        <CustomReminder
          onAdd={(mins) => {
            onChange({ reminders: withReminder(remindersOf(bucket, draft), mins) });
            onClose();
          }}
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
