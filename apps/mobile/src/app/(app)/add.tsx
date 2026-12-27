import { useLocalSearchParams, useRouter } from "expo-router";
import { listBuckets } from "@heycapy/core/buckets/list";
import { TODAY } from "@/buckets/constants";
import { canChange } from "@/buckets/items";
import { AddItemForm } from "@/item-form/AddItemForm";
import { BUCKET_GONE } from "@/item-form/constants";
import { GoneNotice } from "@/item-form/GoneNotice";
import { useSync } from "@/sync/SyncProvider";

export default function Add() {
  const router = useRouter();
  const { bucket: id, from } = useLocalSearchParams<{ bucket: string; from?: string }>();
  const { snapshot, userId } = useSync();
  if (!snapshot) return null;

  const fromToday = from === TODAY;
  const writable = listBuckets(snapshot.records, userId).filter(canChange);
  const asked = writable.find((b) => String(b.id) === id);
  const first = asked ?? (fromToday ? writable[0] : undefined);
  const close = () => router.back();

  if (!first) return <GoneNotice text={BUCKET_GONE} onClose={close} />;
  return (
    <AddItemForm
      records={snapshot.records}
      from={fromToday ? TODAY : first.id}
      buckets={fromToday ? writable : [first]}
      first={first}
      onClose={close}
    />
  );
}
