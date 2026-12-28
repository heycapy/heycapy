import { useState } from "react";
import { formatInviteCode, isInviteCode } from "@heycapy/core/buckets/invite-code";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import { useServerCall } from "@/server/useServerCall";
import { useSync } from "@/sync/SyncProvider";
import { JOIN_BUCKET, JOIN_HINT } from "./constants";
import { joinCall } from "./join";
import { ListsPage, type ListsPageProps } from "./ListsPage";

export function JoinBucket({
  onJoined,
  ...page
}: ListsPageProps & { onJoined: (bucketId: number) => void }) {
  const call = useServerCall();
  const { refresh } = useSync();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const ready = isInviteCode(code);

  async function join() {
    if (!ready || busy) return;
    setError(undefined);
    setBusy(true);
    const result = await call(joinCall(code));
    if (result.ok) {
      await refresh();
      onJoined(result.value.bucketId);
      return;
    }
    setBusy(false);
    setError(result.error);
  }

  return (
    <ListsPage title={JOIN_BUCKET} {...page}>
      <Text color="mutedForeground">{JOIN_HINT}</Text>
      <TextField
        label="invite code or link"
        placeholder="code or link"
        value={code}
        onChangeText={(text) => {
          setCode(formatInviteCode(text));
          setError(undefined);
        }}
        autoFocus
        autoCapitalize="characters"
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        editable={!busy}
        returnKeyType="join"
        submitBehavior="submit"
        onSubmitEditing={() => void join()}
      />
      {error && (
        <Text size="small" color="destructive" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label="join" loading={busy} disabled={!ready} onPress={() => void join()} />
    </ListsPage>
  );
}
