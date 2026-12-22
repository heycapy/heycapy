import type { NewMutation, StoredRecord, StoredRejection } from "./types";

// The name of the item a refused change was about, so the message can say which one
export function rejectionTitle(records: StoredRecord[], mutation: NewMutation): string | null {
  if (mutation.type === "item.create") return mutation.title.trim() || null;
  const item = records.find((r) => r.entity === "item" && r.id === mutation.id);
  return item?.entity === "item" ? item.data.title : null;
}

export function rejectionMessage({ title, reason }: Pick<StoredRejection, "title" | "reason">) {
  return `couldn't save${title ? ` "${title}"` : ""}: ${reason}`;
}
