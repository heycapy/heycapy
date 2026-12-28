import { useMemo, useRef, useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import type { SheetCommands } from "react-native-screens";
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
  const sheet = useRef<SheetCommands>(null);
  // Expo Router has no option of its own for changing the height of an open drawer
  const options = useMemo(() => ({ unstable_nativeProps: { sheetRef: sheet } }), []);

  if (!snapshot) return null;
  if (!open || !opened) {
    return <GoneNotice text={open ? ITEM_GONE : BUCKET_GONE} onClose={close} />;
  }
  return (
    <>
      <Stack.Screen options={options} />
      <EditItemForm
        {...open}
        item={opened}
        current={item ?? null}
        onExpand={() => sheet.current?.selectDetent("last")}
        onClose={close}
      />
    </>
  );
}
