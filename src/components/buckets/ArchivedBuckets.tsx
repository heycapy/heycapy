import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PANEL_ROWS } from "@/components/ui/constants";
import { TextButton } from "@/components/ui/TextButton";
import {
  getArchivedBucketsAction,
  restoreBucketAction,
  deleteBucketAction,
} from "@/app/(app)/actions";
import type { buckets } from "@/lib/db/schema";

type BucketRow = typeof buckets.$inferSelect;

export function ArchivedBuckets() {
  const router = useRouter();
  const [archived, setArchived] = useState<BucketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    void getArchivedBucketsAction().then((result) => {
      if (result.ok) setArchived(result.buckets);
      setLoading(false);
    });
  }, []);

  function handleRestore(bucketId: number) {
    startTransition(async () => {
      await restoreBucketAction(bucketId);
      router.refresh();
      setArchived((prev) => prev.filter((b) => b.id !== bucketId));
    });
  }

  function handleDelete(bucketId: number) {
    startTransition(async () => {
      await deleteBucketAction(bucketId);
      router.refresh();
      setArchived((prev) => prev.filter((b) => b.id !== bucketId));
      setConfirmDeleteId(null);
    });
  }

  return (
    <div>
      {loading ? (
        <p className="text-muted-foreground font-ui text-sm">loading...</p>
      ) : archived.length === 0 ? (
        <p className="text-muted-foreground font-ui text-sm">no archived buckets</p>
      ) : (
        <div className={PANEL_ROWS}>
          {archived.map((bucket) => (
            <div key={bucket.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-ui truncate text-sm">{bucket.name}</p>
                {bucket.archivedAt && (
                  <p className="text-muted-foreground font-ui mt-0.5 text-xs">
                    archived{" "}
                    {bucket.archivedAt.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                {confirmDeleteId === bucket.id ? (
                  <>
                    <TextButton
                      variant="destructive"
                      onClick={() => handleDelete(bucket.id)}
                      disabled={pending}
                    >
                      confirm
                    </TextButton>
                    <TextButton onClick={() => setConfirmDeleteId(null)} disabled={pending}>
                      cancel
                    </TextButton>
                  </>
                ) : (
                  <>
                    <TextButton onClick={() => handleRestore(bucket.id)} disabled={pending}>
                      restore
                    </TextButton>
                    <TextButton
                      variant="destructive"
                      onClick={() => setConfirmDeleteId(bucket.id)}
                      disabled={pending}
                    >
                      delete
                    </TextButton>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
