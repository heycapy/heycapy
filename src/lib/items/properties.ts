import { parseFields } from "@/components/buckets/fields";
import { buildPropertyValidator } from "@heycapy/core/rules/schemas";
import { firstMissingRequired } from "@heycapy/core/items/edit-draft";

// The values a save sets, checked against the bucket's fields. A bucket without fields keeps any
// values, and a value left from a removed field is kept as it is
export function propertiesError(
  fieldSchema: unknown,
  properties: Record<string, unknown> | null | undefined
): string | null {
  const fields = parseFields(fieldSchema);
  if (fields.length === 0) return null;

  const given = properties ?? undefined;
  const missing = firstMissingRequired(fields, given);
  if (missing) return `${missing.label} is required`;

  const checked = buildPropertyValidator(fields).safeParse(given ?? {});
  if (checked.success) return null;
  const [issue] = checked.error.issues;
  const field = fields.find((f) => f.key === issue.path[0]);
  return field ? `${field.label}: ${issue.message}` : issue.message;
}
