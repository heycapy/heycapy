import type { StatusDef } from "@heycapy/core/rules/schemas";
import { ITEM_STATUS } from "@heycapy/core/items/constants";

export function completionToggle(status: string, statuses: StatusDef[]) {
  const done = status === ITEM_STATUS.completed;
  return {
    label: done ? "reopen" : "done",
    next: done
      ? (statuses.find((s) => s.isDefault)?.name ?? ITEM_STATUS.active)
      : ITEM_STATUS.completed,
  };
}
