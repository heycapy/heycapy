import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemsOf } from "@/buckets/items";
import { BUCKET_GONE, ITEM_GONE } from "@/item-form/constants";
import { EditItemForm } from "@/item-form/EditItemForm";
import { GoneNotice } from "@/item-form/GoneNotice";
import { useOpenBucket } from "@/item-form/useOpenBucket";
import { useSync } from "@/sync/SyncProvider";

export default function Edit() {
  const router = useRouter();
  const { item: id } = useLocalSearchParams<{ item: string }>();
  const { snapshot, userId } = useSync();
  const open = useOpenBucket();
  const item = open && snapshot && itemsOf(snapshot, open.bucket, userId).find((i) => i.id === id);
  // Kept, so a drawer being filled in doesn't disappear when someone else deletes the item
  const [opened, setOpened] = useState(item);
  if (!opened && item) setOpened(item);
  const close = () => router.back();

  if (!snapshot) return null;
  if (!open || !opened) {
    return <GoneNotice text={open ? ITEM_GONE : BUCKET_GONE} onClose={close} />;
  }
  return <EditItemForm {...open} item={opened} current={item ?? null} onClose={close} />;
}
