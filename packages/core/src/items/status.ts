import { CLOSED_ITEM_STATUSES } from "./constants";

export function isClosedStatus(status: string): boolean {
  return CLOSED_ITEM_STATUSES.includes(status);
}
