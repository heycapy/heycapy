import type { FieldDef } from "@heycapy/core/rules/schemas";
import { fieldHint, type Draft } from "./draft";
import { FieldInput } from "./FieldInput";
import { FormRow } from "./FormRow";

type FieldRowsProps = {
  fields: FieldDef[];
  draft: Draft;
  onChange: (changed: Partial<Draft>) => void;
};

// What the bucket asks for besides an item's own details
export function FieldRows({ fields, draft, onChange }: FieldRowsProps) {
  return fields.map((field) => (
    <FormRow
      key={field.key}
      label={field.icon ? `${field.icon} ${field.label}` : field.label}
      hint={fieldHint(field)}
    >
      <FieldInput
        field={field}
        value={draft.properties[field.key]}
        onChange={(value) => onChange({ properties: { ...draft.properties, [field.key]: value } })}
      />
    </FormRow>
  ));
}
