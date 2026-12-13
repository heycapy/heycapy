import { useEffect, useRef } from "react";
import { notify } from "@/components/ui/notify";
import { setLastBucketAction } from "@/app/(app)/actions";
import { useUIStore } from "@/store/ui";
import type { ViewerBucket } from "@/lib/buckets/access";

export function useLastBucket(
  buckets: ViewerBucket[],
  lastBucketId: number | null,
  ready: boolean
) {
  const freshSession = useUIStore((s) => s.freshSession);
  const endFreshSession = useUIStore((s) => s.endFreshSession);
  const setActiveBucketId = useUIStore((s) => s.setActiveBucketId);
  const activeBucketId = useUIStore((s) => s.activeBucketId);
  const todayOpen = useUIStore((s) => s.todayOpen);
  const offline = useUIStore((s) => s.offline);
  const saved = useRef(lastBucketId);

  useEffect(() => {
    if (!ready || !freshSession) return;
    endFreshSession();
    if (lastBucketId !== null && buckets.some((b) => b.id === lastBucketId)) {
      setActiveBucketId(lastBucketId);
    }
  }, [ready, freshSession, endFreshSession, lastBucketId, buckets, setActiveBucketId]);

  useEffect(() => {
    if (!ready || freshSession || offline || todayOpen || activeBucketId === null) return;
    if (activeBucketId === saved.current || !buckets.some((b) => b.id === activeBucketId)) return;
    saved.current = activeBucketId;
    void setLastBucketAction(activeBucketId)
      .then((result) => {
        if (!result.ok) throw new Error(result.error);
      })
      .catch((error: Error) => {
        saved.current = null;
        notify.error(error.message);
      });
  }, [ready, freshSession, offline, todayOpen, activeBucketId, buckets]);
}
