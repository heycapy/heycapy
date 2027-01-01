import type { ItemId } from "@/types/ids";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { PANEL_ROWS } from "@/components/ui/constants";
import { GROUP_LABEL } from "@/components/layout/settings-constants";
import { TextButton } from "@/components/ui/TextButton";
import {
  deleteItemForeverAction,
  emptyTrashAction,
  getTrashAction,
  permanentlyDeleteBucketAction,
  restoreDeletedBucketAction,
  restoreItemAction,
} from "@/app/(app)/actions";
import { TRASH_RETENTION_DAYS } from "@heycapy/core/buckets/old";
import type { TrashedBucket, TrashedItem } from "@/lib/items/trash";
import { PersonAvatar } from "@/components/avatar/PersonAvatar";

type ConfirmTarget = `bucket:${number}` | `item:${ItemId}` | "all";

const HINT = "text-muted-foreground font-ui text-xs";

function deletedOn(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function TrashRow({
  title,
  meta,
  confirming,
  pending,
  canRestore = true,
  canDelete = true,
  onRestore,
  onAskDelete,
  onConfirmDelete,
  onCancel,
}: {
  title: ReactNode;
  meta: ReactNode;
  confirming: boolean;
  pending: boolean;
  canRestore?: boolean;
  canDelete?: boolean;
  onRestore: () => void;
  onAskDelete: () => void;
  onConfirmDelete: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        {title}
        <p className={`${HINT} mt-0.5`}>{meta}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        {confirming ? (
          <>
            <TextButton variant="destructive" onClick={onConfirmDelete} disabled={pending}>
              confirm
            </TextButton>
            <TextButton onClick={onCancel} disabled={pending}>
              cancel
            </TextButton>
          </>
        ) : (
          <>
            {canRestore && (
              <TextButton onClick={onRestore} disabled={pending}>
                restore
              </TextButton>
            )}
            {canDelete && (
              <TextButton variant="destructive" onClick={onAskDelete} disabled={pending}>
                delete
              </TextButton>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function Trash() {
  const router = useRouter();
  const [bucketRows, setBucketRows] = useState<TrashedBucket[]>([]);
  const [itemRows, setItemRows] = useState<TrashedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState<ConfirmTarget | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    void getTrashAction().then((result) => {
      if (result.ok) {
        setBucketRows(result.buckets);
        setItemRows(result.items);
      }
      setLoading(false);
    });
  }, []);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, onDone: () => void) {
    startTransition(async () => {
      setError("");
      const result = await action();
      if (!result.ok) {
        setError(result.error ?? "something went wrong");
        return;
      }
      router.refresh();
      onDone();
      setConfirming(null);
    });
  }

  function restoreBucket(bucket: TrashedBucket) {
    run(
      () => restoreDeletedBucketAction(bucket.id),
      () => {
        setBucketRows((prev) => prev.filter((b) => b.id !== bucket.id));
        setItemRows((prev) =>
          prev.map((i) => (i.bucketId === bucket.id ? { ...i, bucketInTrash: false } : i))
        );
      }
    );
  }

  const empty = bucketRows.length === 0 && itemRows.length === 0;
  const canEmpty = bucketRows.length > 0 || itemRows.some((i) => i.canDelete);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className={HINT}>deleted forever after {TRASH_RETENTION_DAYS} days in the trash</p>
        {canEmpty &&
          (confirming === "all" ? (
            <span className="flex shrink-0 gap-2">
              <TextButton
                variant="destructive"
                onClick={() =>
                  run(emptyTrashAction, () => {
                    setBucketRows([]);
                    setItemRows((prev) => prev.filter((i) => !i.canDelete));
                  })
                }
                disabled={pending}
              >
                confirm
              </TextButton>
              <TextButton onClick={() => setConfirming(null)} disabled={pending}>
                cancel
              </TextButton>
            </span>
          ) : (
            <TextButton
              variant="destructive"
              onClick={() => setConfirming("all")}
              disabled={pending}
              className="shrink-0"
            >
              empty trash
            </TextButton>
          ))}
      </div>
      {error && <p className="text-destructive font-ui text-sm">{error}</p>}

      <div className="flex flex-col gap-4">
        {loading ? (
          <p className="text-muted-foreground font-ui text-sm">loading...</p>
        ) : empty ? (
          <p className="text-muted-foreground font-ui text-sm">trash is empty</p>
        ) : (
          <>
            {bucketRows.length > 0 && (
              <section aria-label="buckets">
                <p className={`${GROUP_LABEL} mb-1.5`}>buckets</p>
                <div className={PANEL_ROWS}>
                  {bucketRows.map((bucket) => (
                    <TrashRow
                      key={bucket.id}
                      title={<p className="font-ui truncate text-sm">{bucket.name}</p>}
                      meta={`${bucket.itemCount} ${bucket.itemCount === 1 ? "item" : "items"} · deleted ${deletedOn(bucket.deletedAt)}`}
                      confirming={confirming === `bucket:${bucket.id}`}
                      pending={pending}
                      onRestore={() => restoreBucket(bucket)}
                      onAskDelete={() => setConfirming(`bucket:${bucket.id}`)}
                      onConfirmDelete={() =>
                        run(
                          () => permanentlyDeleteBucketAction(bucket.id),
                          () => {
                            setBucketRows((prev) => prev.filter((b) => b.id !== bucket.id));
                            setItemRows((prev) => prev.filter((i) => i.bucketId !== bucket.id));
                          }
                        )
                      }
                      onCancel={() => setConfirming(null)}
                    />
                  ))}
                </div>
              </section>
            )}
            {itemRows.length > 0 && (
              <section aria-label="items">
                <p className={`${GROUP_LABEL} mb-1.5`}>items</p>
                <div className={PANEL_ROWS}>
                  {itemRows.map((item) => (
                    <TrashRow
                      key={item.id}
                      title={<p className="font-ui truncate text-sm">{item.title}</p>}
                      meta={
                        item.bucketInTrash ? (
                          `${item.bucketName} · restore its bucket first`
                        ) : (
                          <>
                            {item.bucketName} · deleted{" "}
                            {item.deletedBy && item.deletedById !== null && (
                              <>
                                by{" "}
                                <PersonAvatar
                                  userId={item.deletedById}
                                  avatar={item.deletedByAvatar}
                                  className="mr-1 inline-block align-text-bottom"
                                />
                                {item.deletedBy}{" "}
                              </>
                            )}
                            {deletedOn(item.deletedAt)}
                          </>
                        )
                      }
                      confirming={confirming === `item:${item.id}`}
                      pending={pending}
                      canRestore={!item.bucketInTrash}
                      canDelete={item.canDelete}
                      onRestore={() =>
                        run(
                          () => restoreItemAction(item.id),
                          () => setItemRows((prev) => prev.filter((i) => i.id !== item.id))
                        )
                      }
                      onAskDelete={() => setConfirming(`item:${item.id}`)}
                      onConfirmDelete={() =>
                        run(
                          () => deleteItemForeverAction(item.id),
                          () => setItemRows((prev) => prev.filter((i) => i.id !== item.id))
                        )
                      }
                      onCancel={() => setConfirming(null)}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
