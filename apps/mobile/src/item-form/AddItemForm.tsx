import { useState } from "react";
import { Keyboard } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { useSync } from "@/sync/SyncProvider";
import { AddDrawer } from "./AddDrawer";
import { SAVE_FAILED, TITLE_MISSING } from "./constants";
import { buildItem, newDraft, type Draft } from "./draft";
import { dropDraft, keepDraft, readDraft, type AddedFrom } from "./drafts";
import type { InputId } from "./DetailInput";
import { newItemId } from "./item-id";
import { clockFor, peopleIn } from "./people";
import { withBucketChanged, withFreshDay } from "./title";
import { withUrgentTime } from "./urgent-time";

type AddItemFormProps = {
  records: StoredRecord[];
  from: AddedFrom;
  // The buckets it can go to, and the one it goes to unless another is picked
  buckets: SyncedBucket[];
  first: SyncedBucket;
  onClose: () => void;
};

export function AddItemForm({ records, from, buckets, first, onClose }: AddItemFormProps) {
  const { snapshot, userId, change } = useSync();
  const settings = snapshot?.reminderSettings;
  const [kept] = useState(() => readDraft(userId, from));
  const [bucketId, setBucketId] = useState(kept?.bucketId ?? first.id);
  const bucket = buckets.find((b) => b.id === bucketId) ?? first;
  const people = peopleIn(records, bucket.id, userId);
  const [draft, setDraft] = useState(() => {
    const fresh = newDraft(bucket, from === "today");
    if (!kept) return fresh;
    const zone = clockFor(people, kept.draft.assigned);
    const now = new Date();
    const opened = withFreshDay(kept.draft, fresh.due, zone, now);
    return withUrgentTime(kept.draft, opened, { bucket, people, settings, now });
  });
  const [panel, setPanel] = useState<InputId | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function keep(changed: Draft, nextBucket: SyncedBucket) {
    const next = withUrgentTime(draft, changed, {
      bucket: nextBucket,
      people: peopleIn(records, nextBucket.id, userId),
      settings,
      now: new Date(),
    });
    setDraft(next);
    setBucketId(nextBucket.id);
    setError("");
    keepDraft(userId, from, { bucketId: nextBucket.id, draft: next });
  }

  function open(next: InputId | null) {
    // A panel takes the keyboard's place
    if (next) Keyboard.dismiss();
    setPanel(next);
  }

  function showMore(shown: boolean) {
    setMore(shown);
    setPanel(null);
  }

  function moveTo(next: SyncedBucket) {
    if (next.id !== bucket.id) {
      const nextPeople = peopleIn(records, next.id, userId);
      keep(withBucketChanged(draft, people, nextPeople, new Date()), next);
    }
    setPanel(null);
  }

  async function add() {
    if (saving) return;
    const built = buildItem(bucket, draft, people, newItemId());
    if (!built.ok) {
      setError(built.error);
      // The bucket's own fields are in there
      if (built.error !== TITLE_MISSING) showMore(true);
      return;
    }
    setSaving(true);
    const saved = await change(built.mutation);
    setSaving(false);
    if (!saved) return setError(SAVE_FAILED);
    dropDraft(userId, from);
    onClose();
  }

  return (
    <AddDrawer
      buckets={buckets}
      bucket={bucket}
      people={people}
      draft={draft}
      settings={settings}
      panel={panel}
      more={more}
      error={error}
      busy={saving}
      onChange={(changed) => keep({ ...draft, ...changed }, bucket)}
      onMove={moveTo}
      onOpen={open}
      onMore={showMore}
      onAdd={() => void add()}
    />
  );
}
