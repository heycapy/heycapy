import { BucketSchema, buildPropertyValidator, type FieldDef } from "../rules/schemas";

const KEY_BASE_MAX_LENGTH = 90;
const KEY_WITHOUT_LETTERS = "field";

export function fieldKey(label: string): string {
  const key = label
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, KEY_BASE_MAX_LENGTH);
  return /[a-z0-9]/.test(key) ? key : KEY_WITHOUT_LETTERS;
}

function keyOf(field: unknown): string {
  const key = (field as { key?: unknown } | null)?.key;
  return typeof key === "string" ? key.trim() : "";
}

// Items keep their values under the key, so a field gets one once and a rename leaves it alone
function withKeys(input: unknown): unknown {
  if (!Array.isArray(input)) return input;
  const taken = new Set(input.map(keyOf));
  return input.map((field: unknown) => {
    if (!field || typeof field !== "object" || keyOf(field)) return field;
    const { label } = field as { label?: unknown };
    const base = fieldKey(typeof label === "string" ? label : "");
    let key = base;
    for (let n = 2; taken.has(key); n++) key = `${base}_${n}`;
    taken.add(key);
    return { ...field, key };
  });
}

export type FieldsCheck = { ok: true; fields: FieldDef[] } | { ok: false; error: string };

export function checkFields(input: unknown): FieldsCheck {
  const parsed = BucketSchema.safeParse({ fields: withKeys(input) });
  if (!parsed.success) return { ok: false, error: "Invalid field definitions" };
  const fields = parsed.data.fields;

  const seen = new Set<string>();
  const names = new Set<string>();
  for (const field of fields) {
    if (seen.has(field.key)) return { ok: false, error: `Two fields share the key "${field.key}"` };
    seen.add(field.key);
    const name = field.label.trim().toLowerCase();
    if (names.has(name)) return { ok: false, error: `Two fields are called "${field.label}"` };
    names.add(name);
    if ((field.type === "select" || field.type === "multiselect") && !field.options?.length) {
      return { ok: false, error: `"${field.label}" is a choice field and needs options` };
    }
  }

  try {
    buildPropertyValidator(fields);
  } catch {
    return { ok: false, error: "Invalid field definitions" };
  }
  return { ok: true, fields };
}
