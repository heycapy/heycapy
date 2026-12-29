import type { FieldDef } from "@heycapy/core/rules/schemas";
import { dayText, timeText } from "@/item-form/when";

const NAME_LENGTH = 15;
const VALUE_LENGTH = 20;

export type ShownField = { name: string; value: string };

const cut = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;

function valuesOf(properties: string | null): Record<string, unknown> {
  try {
    const values: unknown = properties ? JSON.parse(properties) : null;
    return values && typeof values === "object" ? { ...values } : {};
  } catch {
    return {};
  }
}

function textOf({ type, currency }: FieldDef, value: unknown, zone: string): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value === "number") {
    return type === "currency" ? `${currency ?? ""}${value.toFixed(2)}` : String(value);
  }
  if (Array.isArray(value)) return value.join(", ");
  const text = String(value).replace(/\s+/g, " ").trim();
  if ((type !== "date" && type !== "datetime") || Number.isNaN(Date.parse(text))) return text;
  return type === "date" ? dayText(text, zone) : `${dayText(text, zone)} ${timeText(text, zone)}`;
}

// What an item's row says of the bucket's own fields, as on the web
export function shownFields(
  fields: FieldDef[],
  properties: string | null,
  zone: string
): ShownField[] {
  const shown = fields.filter(({ showInRow }) => showInRow);
  if (shown.length === 0) return [];
  const values = valuesOf(properties);
  return shown
    .map((field) => ({
      name: cut(field.label, NAME_LENGTH),
      value: cut(textOf(field, values[field.key], zone), VALUE_LENGTH),
    }))
    .filter(({ value }) => value !== "");
}
