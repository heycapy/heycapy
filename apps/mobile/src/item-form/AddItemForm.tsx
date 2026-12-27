import { useState } from "react";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { useSync } from "@/sync/SyncProvider";
import { SAVE_FAILED } from "./constants";
import { buildItem, newDraft, type Draft } from "./draft";
import { dropDraft, keepDraft, readDraft } from "./drafts";
import { newItemId } from "./item-id";
import { ItemFields } from "./ItemFields";
import { ItemFormScreen } from "./ItemFormScreen";
import type { Person } from "./people";

type AddItemFormProps = {
  bucket: SyncedBucket;
  people: Person[];
  dueToday: boolean;
  onClose: () => void;
};

export function AddItemForm({ bucket, people, dueToday, onClose }: AddItemFormProps) {
  const { userId, change } = useSync();
  const [draft, setDraft] = useState(
    () => readDraft(userId, bucket.id) ?? newDraft(bucket, dueToday)
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function update(changed: Partial<Draft>) {
    const next = { ...draft, ...changed };
    setDraft(next);
    setError("");
    keepDraft(userId, bucket.id, next);
  }

  async function add() {
    if (saving) return;
    const built = buildItem(bucket, draft, people, newItemId());
    if (!built.ok) return setError(built.error);
    setSaving(true);
    const saved = await change(built.mutation);
    setSaving(false);
    if (!saved) return setError(SAVE_FAILED);
    dropDraft(userId, bucket.id);
    onClose();
  }

  return (
    <ItemFormScreen
      heading={bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name}
      submitLabel="add"
      busy={saving}
      error={error}
      onCancel={onClose}
      onSubmit={() => void add()}
    >
      <ItemFields
        bucket={bucket}
        people={people}
        draft={draft}
        autoFocus
        onChange={update}
        onSubmit={() => void add()}
      />
    </ItemFormScreen>
  );
}
