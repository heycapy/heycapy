import { useRef, useState } from "react";
import { AccessibilityInfo, Keyboard } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { tapFeedback } from "@/components/haptics";
import { useSync } from "@/sync/SyncProvider";
import { AddDrawer } from "./AddDrawer";
import { SAVE_FAILED, TITLE_MISSING } from "./constants";
import { buildItem, isUnwritten, newDraft, titleOf, type Draft } from "./draft";
import { dropDraft, keepDraft, readDraft, type AddedFrom } from "./drafts";
import type { InputId } from "./DetailInput";
import { newItemId } from "./item-id";
import { clockFor, peopleIn } from "./people";
import { sentTitle, withoutSent, type SentTitle } from "./sent-title";
import { withBucketChanged, withFreshDay, withTitle } from "./title";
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
    return withUrgentTime(kept.draft, opened, { bucket, people, now });
  });
  // What was typed last. A key can come before the one before it is drawn, when `draft` is behind
  const latest = useRef(draft);
  const sent = useRef<SentTitle | null>(null);
  const [panel, setPanel] = useState<InputId | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState("");

  function keep(changed: Draft, nextBucket: SyncedBucket) {
    const next = withUrgentTime(latest.current, changed, {
      bucket: nextBucket,
      people: peopleIn(records, nextBucket.id, userId),
      now: new Date(),
    });
    latest.current = next;
    setDraft(next);
    setBucketId(nextBucket.id);
    setError("");
    keepDraft(userId, from, { bucketId: nextBucket.id, draft: next });
  }

  function type(typed: string) {
    const now = new Date();
    const { title, assigned } = latest.current;
    const left = withoutSent(typed, title, sent.current, now.getTime());
    sent.current = left.sent;
    keep(withTitle(latest.current, left.text, clockFor(people, assigned), now), bucket);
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
      const usual = newDraft(next, from === "today");
      keep(withBucketChanged(latest.current, people, nextPeople, usual, new Date()), next);
      setAdded("");
    }
    setPanel(null);
  }

  function startNext() {
    const title = titleOf(latest.current);
    sent.current = sentTitle(latest.current.title, Date.now());
    latest.current = newDraft(bucket, from === "today");
    setDraft(latest.current);
    dropDraft(userId, from);
    setAdded(title);
    setError("");
    showMore(false);
    tapFeedback();
    AccessibilityInfo.announceForAccessibility(`added ${title}`);
  }

  async function add({ another }: { another: boolean }) {
    if (saving) return;
    const written = latest.current;
    if (another && isUnwritten(written)) return onClose();
    const built = buildItem(bucket, written, people, newItemId());
    if (!built.ok) {
      setError(built.error);
      // The bucket's own fields are in there
      if (built.error !== TITLE_MISSING) showMore(true);
      return;
    }
    // Before it is saved, so what is typed meanwhile goes to the next one
    if (another) startNext();
    else setSaving(true);
    const saved = await change(built.mutation);
    setSaving(false);
    if (!saved) {
      if (another) {
        keep(written, bucket);
        setAdded("");
      }
      return setError(SAVE_FAILED);
    }
    if (another) return;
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
      added={added}
      onChange={(changed) => keep({ ...latest.current, ...changed }, bucket)}
      onTitle={type}
      onMove={moveTo}
      onOpen={open}
      onMore={showMore}
      onAdd={() => void add({ another: false })}
      onNext={() => void add({ another: true })}
    />
  );
}
