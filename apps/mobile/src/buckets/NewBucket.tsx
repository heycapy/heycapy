import { useState } from "react";
import { listBuckets } from "@heycapy/core/buckets/list";
import { BUCKET_KINDS, DEFAULT_BUCKET_KIND, type BucketKind } from "@heycapy/core/buckets/new";
import { listOldBuckets } from "@heycapy/core/buckets/old";
import { BUCKET_NAME_MAX_LENGTH } from "@/bucket-settings/constants";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import { useServerCall } from "@/server/useServerCall";
import { ChoiceRow } from "@/settings/ChoiceRow";
import { useSync } from "@/sync/SyncProvider";
import { KIND_HINTS, NEW_BUCKET } from "./constants";
import { ListsPage, type ListsPageProps } from "./ListsPage";
import { newBucketCall, usualName } from "./new-bucket";

export function NewBucket({
  onMade,
  ...page
}: ListsPageProps & { onMade: (bucketId: number) => void }) {
  const call = useServerCall();
  const { refresh, snapshot, userId } = useSync();
  const [typed, setTyped] = useState<string>();
  const [kind, setKind] = useState<BucketKind>(DEFAULT_BUCKET_KIND);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [taken] = useState(() => {
    const records = snapshot?.records ?? [];
    const archived = listOldBuckets(records, userId).filter(({ kind }) => kind === "archived");
    return [...listBuckets(records, userId), ...archived].map((bucket) => bucket.name);
  });
  const name = typed ?? usualName(kind, taken);
  const ready = name.trim() !== "";

  function pick(next: BucketKind) {
    setKind(next);
    setError(undefined);
    if (typed?.trim() === "") setTyped(undefined);
  }

  async function make() {
    if (!ready || busy) return;
    setError(undefined);
    setBusy(true);
    const result = await call(newBucketCall({ name, kind }));
    if (result.ok) {
      await refresh();
      onMade(result.value.bucketId);
      return;
    }
    setBusy(false);
    setError(result.error);
  }

  return (
    <ListsPage title={NEW_BUCKET} {...page}>
      <TextField
        label="bucket name"
        placeholder="name"
        value={name}
        onChangeText={(text) => {
          setTyped(text);
          setError(undefined);
        }}
        maxLength={BUCKET_NAME_MAX_LENGTH}
        selectTextOnFocus
        editable={!busy}
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={() => void make()}
      />
      {error && (
        <Text size="small" color="destructive" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <ChoiceRow label="kind" value={kind} options={BUCKET_KINDS} onPick={pick} />
      <Text size="small" color="mutedForeground">
        {KIND_HINTS[kind]}
      </Text>
      <Button label="make bucket" loading={busy} disabled={!ready} onPress={() => void make()} />
    </ListsPage>
  );
}
