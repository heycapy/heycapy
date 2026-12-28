import * as z from "zod/mini";

const ItemId = z.uuid();
const LINK = /^(?:https?:\/\/[^/?#]+)?\/?(?:\?([^#]*))?#item-(.+)$/;

// From a full address or only its path
export function itemLink(address: string): { bucketId: number | null; itemId: string } | null {
  const [, query = "", id] = LINK.exec(address) ?? [];
  const itemId = ItemId.safeParse(id);
  if (!itemId.success) return null;
  const bucket = /(?:^|&)bucket=(\d+)(?:&|$)/.exec(query)?.[1];
  return { bucketId: bucket ? Number(bucket) : null, itemId: itemId.data };
}
