import * as z from "zod/mini";

const ItemId = z.uuid();
const LINK = /^(?:https?:\/\/[^/?#]+)?\/?(?:\?([^#]*))?#item-(.+)$/;

const ANY_ID = /[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}/i;

// Also from an address capy made up around it
export const idInAddress = (address: string): string | null =>
  ANY_ID.exec(address)?.[0].toLowerCase() ?? null;

// From a full address or only its path
export function itemLink(address: string): { bucketId: number | null; itemId: string } | null {
  const [, query = "", id] = LINK.exec(address) ?? [];
  const itemId = ItemId.safeParse(id);
  if (!itemId.success) return null;
  const bucket = /(?:^|&)bucket=(\d+)(?:&|$)/.exec(query)?.[1];
  return { bucketId: bucket ? Number(bucket) : null, itemId: itemId.data };
}
