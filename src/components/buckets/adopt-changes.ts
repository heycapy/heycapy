import type { InlineDraft } from "@heycapy/core/items/edit-draft";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// What changed on the item since `saved` goes into the draft, except where the person typed over it.
// Null when nothing did
export function adoptChanges(
  saved: InlineDraft,
  draft: InlineDraft,
  fresh: InlineDraft
): InlineDraft | null {
  const keys = (Object.keys(fresh) as (keyof InlineDraft)[]).filter(
    (key) => !same(saved[key], fresh[key]) && same(saved[key], draft[key])
  );
  if (keys.length === 0) return null;
  return { ...draft, ...Object.fromEntries(keys.map((key) => [key, fresh[key]])) };
}
