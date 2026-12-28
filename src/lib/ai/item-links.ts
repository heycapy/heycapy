import { itemLink } from "@heycapy/core/items/item-link";
import { publicAppUrl } from "@/lib/app-url";
import { findAccessibleItem } from "@/lib/buckets/access";
import { db } from "@/lib/db";
import type { ChatChannel } from "./systemPrompt";

const UUID = "[\\da-f]{8}(?:-[\\da-f]{4}){3}-[\\da-f]{12}";
const NAMED = `\\[((?:\\\\.|[^\\]\\\\])+)\\]\\(\\s*<?([^()<>\\s]*(${UUID})[^()<>\\s]*)>?\\s*\\)`;
const BARE = `<?(https?:\\/\\/[^()<>\\s]*?(${UUID})[\\w/-]*)>?`;
const ADDRESSES = new RegExp(`${NAMED}|${BARE}`, "gi");
const OPEN_ITEM = "open it";

// A model makes up addresses when it has none to copy. Every one with an item's id in it becomes
// the item's own, and one for an item this person doesn't have goes away
export function withItemLinks(userId: number, answer: string, channel: ChatChannel): string {
  const base = publicAppUrl();
  return answer.replace(
    ADDRESSES,
    (
      written: string,
      name: string | undefined,
      namedAddress: string | undefined,
      namedId: string | undefined,
      bareAddress: string | undefined,
      bareId: string | undefined
    ) => {
      const id = (namedId ?? bareId ?? "").toLowerCase();
      const address = namedAddress ?? bareAddress ?? "";
      const item = findAccessibleItem(db, userId, id);
      if (!item) {
        const forItem = itemLink(address) || /\bitems?\b/i.test(address);
        return forItem ? (name ?? "") : written;
      }
      const path = `/?bucket=${item.bucketId}#item-${item.id}`;
      if (channel === "telegram") {
        if (!base) return name ?? "";
        return name ? `${name}: ${base}${path}` : `${base}${path}`;
      }
      return `[${name ?? OPEN_ITEM}](${base ?? ""}${path})`;
    }
  );
}
