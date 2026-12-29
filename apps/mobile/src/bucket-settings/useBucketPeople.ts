import { useEffect, useMemo, useState } from "react";
import { Alert, Share } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { SERVER } from "@/server/current";
import type { Result } from "@/server/request";
import { useServerCall, type ServerCall } from "@/server/useServerCall";
import { useSync } from "@/sync/SyncProvider";
import { NOT_REMOVED } from "./constants";
import { inviteText, peopleCalls, type Invites } from "./invites";

const complain = (problem: string) => Alert.alert(NOT_REMOVED, problem);

// Who is in the bucket comes with the sync. Its invites are asked for, and only the owner has any
export function useBucketPeople(bucket: SyncedBucket, owned: boolean) {
  const call = useServerCall();
  const { refresh } = useSync();
  const calls = useMemo(() => peopleCalls(bucket.id), [bucket.id]);
  const [loaded, setLoaded] = useState<Result<Invites>>();
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!owned) return;
    let left = false;
    void call(calls.invites).then((result) => {
      if (!left) setLoaded(result);
    });
    return () => {
      left = true;
    };
  }, [call, calls, owned, round]);

  function reload() {
    setLoaded((now) => (now?.ok ? now : undefined));
    setRound((count) => count + 1);
  }

  async function run<T>(what: ServerCall<T>): Promise<T | undefined> {
    setBusy(true);
    const result = await call(what);
    setBusy(false);
    if (result.ok) return result.value;
    complain(result.error);
  }

  async function invite() {
    const fresh = await run(calls.invite);
    if (!fresh) return;
    reload();
    await Share.share({ message: inviteText(bucket.name, fresh, SERVER) }).catch((error: unknown) =>
      complain(String(error))
    );
  }

  return {
    invites: loaded?.ok ? loaded.value : undefined,
    error: loaded && !loaded.ok ? loaded.error : undefined,
    busy,
    reload,
    invite,
    cancel: (id: number) => run(calls.cancel(id)).then(reload),
    remove: (userId: number) => run(calls.remove(userId)).then(refresh),
    makeOwner: (userId: number) => run(calls.makeOwner(userId)).then(refresh),
  };
}
