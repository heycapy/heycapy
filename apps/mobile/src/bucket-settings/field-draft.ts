import { checkFields, type FieldsCheck } from "@heycapy/core/buckets/fields";
import { CURRENCIES, type FieldDef, type FieldType } from "@heycapy/core/rules/schemas";
import { FIELD_NAME_TAKEN, NO_CHOICES_YET } from "./constants";

export type FieldDraft = {
  // Undefined until a new field is saved
  key: string | undefined;
  name: string;
  type: FieldType;
  currency: string;
  choices: string;
  inList: boolean;
  required: boolean;
};

export const NEW_FIELD: FieldDraft = {
  key: undefined,
  name: "",
  type: "text",
  currency: CURRENCIES[0],
  choices: "",
  inList: true,
  required: false,
};

export const hasChoices = (type: FieldType) => type === "select" || type === "multiselect";

export const draftOf = (field: FieldDef): FieldDraft => ({
  key: field.key,
  name: field.label,
  type: field.type,
  currency: field.currency ?? NEW_FIELD.currency,
  choices: field.options?.join(", ") ?? "",
  inList: field.showInRow ?? false,
  required: field.validation?.required ?? false,
});

const choicesIn = (text: string) => [
  ...new Set(
    text
      .split(",")
      .map((choice) => choice.trim())
      .filter(Boolean)
  ),
];

function withDraft(draft: FieldDraft, was: FieldDef | undefined) {
  const { name, type, currency, choices, inList, required } = draft;
  // Limits set elsewhere, like a lowest number, only make sense for the kind they were made for
  const limits = was?.type === type ? was.validation : undefined;
  return {
    ...(was && { key: was.key }),
    ...(was?.icon && { icon: was.icon }),
    label: name.trim() || was?.label,
    type,
    ...(hasChoices(type) && { options: choicesIn(choices) }),
    ...(type === "currency" && { currency }),
    showInRow: inList,
    validation: { ...limits, required },
  };
}

// The bucket's fields with this one in them, or what is still wrong with it
export function fieldsWith(fields: FieldDef[], draft: FieldDraft): FieldsCheck {
  const was = fields.find(({ key }) => key === draft.key);
  const next = withDraft(draft, was);
  const same = (field: FieldDef) =>
    field.key !== was?.key && field.label.trim().toLowerCase() === next.label?.toLowerCase();
  if (fields.some(same)) return { ok: false, error: FIELD_NAME_TAKEN };
  if (next.options?.length === 0) return { ok: false, error: NO_CHOICES_YET };
  return checkFields(
    was ? fields.map((field) => (field === was ? next : field)) : [...fields, next]
  );
}

const asText = (draft: FieldDraft) => JSON.stringify(draft);

// Whether there is anything to save: a new field counts once it has a name
export function isChanged(fields: FieldDef[], draft: FieldDraft): boolean {
  if (draft.key === undefined) return draft.name.trim() !== "";
  const was = fields.find(({ key }) => key === draft.key);
  return was !== undefined && asText(draftOf(was)) !== asText(draft);
}

export function savedText(fields: FieldDef[], draft: FieldDraft): string {
  const name = draft.name.trim() || fields.find(({ key }) => key === draft.key)?.label;
  return `“${name}” ${draft.key === undefined ? "added" : "saved"}`;
}
