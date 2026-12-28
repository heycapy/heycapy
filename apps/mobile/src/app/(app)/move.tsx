import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { isOpen, itemsOf } from "@/buckets/items";
import { MoveDrawer } from "@/buckets/MoveDrawer";
import { BUCKET_GONE, ITEM_GONE } from "@/item-form/constants";
import { GoneNotice } from "@/item-form/GoneNotice";
import { useOpenBucket } from "@/item-form/useOpenBucket";
import type { When } from "@/item-form/when";
import { useSync } from "@/sync/SyncProvider";

export default function Move() {
  const router = useRouter();
  const { item: id } = useLocalSearchParams<{ item: string }>();
  const { snapshot, userId } = useSync();
  const { move } = useItemActions();
  const open = useOpenBucket();
  // The drawer is still sliding away after a choice, a second tap must not move it again
  const [moved, setMoved] = useState(false);

  if (!snapshot) return null;
  const item = open && itemsOf(snapshot, open.bucket, userId).find((i) => i.id === id && isOpen(i));
  if (!item) {
    return <GoneNotice text={open ? ITEM_GONE : BUCKET_GONE} onClose={() => router.back()} />;
  }

  function moveTo(when: When) {
    if (moved || !item) return;
    setMoved(true);
    void move(item, when);
    router.back();
  }
  return <MoveDrawer item={item} onMove={moveTo} />;
}
