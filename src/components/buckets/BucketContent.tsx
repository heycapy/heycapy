import dynamic from "next/dynamic";
import { parseItemsRules, parseNotificationRules } from "@/lib/rules";
import { ITEM_STATUS, isClosedStatus } from "@/constants";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ItemList } from "./ItemList";
import type { SettingsTab } from "./BucketSettingsForm";
import { RemindersOffNotice } from "./RemindersOffNotice";
import { TimezonesNotice } from "./TimezonesNotice";
import { useBucketItems } from "./useBucketItems";
import { useBucketMembers } from "./useBucketMembers";
import { defaultDeadline } from "./defaultDeadline";
import { DEFAULT_BUCKET_STATUSES } from "./constants";
import type { ViewerBucket } from "@/lib/buckets/access";
import { parseFields } from "./fields";
import { useUIStore } from "@/store/ui";
import { useLayoutStore } from "@/store/layout";
import { placesOf } from "@/lib/timezones/gap";
import { OnceOpen } from "@/components/ui/OnceOpen";
import { NewItemEditor } from "./NewItemEditor";
import { SimpleAddSheet } from "./SimpleAddSheet";
import { SimpleList } from "./SimpleList";
import { useLookParts, useSimpleView } from "@/components/looks/LookProvider";
import { cn } from "@/lib/utils";
import { queueMutation } from "@/hooks/useSync";
import { loadBucketSettings } from "@/components/layout/panels";
import { memberName } from "@/lib/buckets/member-name";
import { MembersBar, type MemberFilter } from "./MembersBar";

const BucketSettings = dynamic(loadBucketSettings, { ssr: false });

// What the footer's add box reaches into the open bucket for
export type BucketView = {
  startAdding: () => void;
  refetch: () => Promise<void>;
};

type BucketContentProps = {
  bucket: ViewerBucket;
  accentColor: string;
  viewRef: RefObject<BucketView | null>;
  onAddClosed: () => void;
  // Replaces the visually hidden title; the simple view draws its own, with the open item count
  heading?: (todo: number) => ReactNode;
};

export function BucketContent({
  bucket,
  accentColor,
  viewRef,
  onAddClosed,
  heading,
}: BucketContentProps) {
  const rules = parseItemsRules(bucket.itemsRules);
  const statuses = DEFAULT_BUCKET_STATUSES;
  const fields = parseFields(bucket.fieldSchema);
  const defaultStatus =
    statuses.find((s) => s.isDefault)?.name ?? statuses[0]?.name ?? ITEM_STATUS.active;
  const offline = useUIStore((s) => s.offline);
  const readonly = rules.readonly === true;
  const bucketReminders = parseNotificationRules(bucket.notificationsRules).defaultReminders;
  const bucketName = bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name;
  const framed = useLookParts().listFrame === "framed";

  const list = useBucketItems(bucket.id, bucket.itemsRules, rules.showCompleted !== false);
  const [adding, setAdding] = useState(false);
  const members = useBucketMembers(bucket.id, adding);
  const membersRequested = useUIStore((s) => s.membersRequested);
  const clearMembersRequest = useUIStore((s) => s.clearMembersRequest);
  const settingsRequested = useUIStore((s) => s.settingsRequestedId === bucket.id);
  const clearSettingsRequest = useUIStore((s) => s.clearSettingsRequest);
  const [filter, setFilter] = useState<MemberFilter>("all");
  const shared = members.length > 1;
  const focusMode = useUIStore((s) => s.focusMode);
  const simple = useSimpleView();
  const lean = focusMode || simple;
  const showMembers = shared && !lean;
  const filtered =
    typeof filter === "number" ? members.find((m) => m.userId === filter) : undefined;
  const activeFilter = showMembers && (typeof filter !== "number" || filtered) ? filter : "all";
  const assigneeShown =
    activeFilter === "mine" ? members.find((m) => m.isYou)?.userId : activeFilter;
  const dragOn = rules.drag === true && rules.sortBy === "manual" && activeFilter === "all";
  const shownItems =
    activeFilter === "all"
      ? list.orderedItems
      : list.orderedItems.filter(
          (i) => typeof assigneeShown === "number" && i.assigneeIds.includes(assigneeShown)
        );
  const settingsTab = useLayoutStore((s) =>
    s.sidePanel === "bucket-settings" && s.bucketSettings?.bucketId === bucket.id
      ? s.bucketSettings.tab
      : null
  );
  const openBucketSettings = useLayoutStore((s) => s.openBucketSettings);
  const closeSidePanel = useLayoutStore((s) => s.closeSidePanel);
  const openSettings = useCallback(
    (tab: SettingsTab) => openBucketSettings(bucket.id, tab),
    [openBucketSettings, bucket.id]
  );

  const settingsOpenRef = useRef(false);
  useEffect(() => {
    settingsOpenRef.current = settingsTab !== null;
  }, [settingsTab]);
  useEffect(
    () => () => {
      if (settingsOpenRef.current) closeSidePanel("bucket-settings");
    },
    [closeSidePanel]
  );

  useEffect(() => {
    if (!membersRequested && !settingsRequested) return;
    openSettings(membersRequested ? "members" : "items");
    clearMembersRequest();
    clearSettingsRequest();
  }, [
    membersRequested,
    settingsRequested,
    openSettings,
    clearMembersRequest,
    clearSettingsRequest,
  ]);
  useEffect(() => {
    viewRef.current = { startAdding: () => setAdding(true), refetch: list.refetch };
    return () => {
      viewRef.current = null;
    };
  });

  return (
    <div className="flex flex-col">
      {heading ? (
        heading(list.items.filter((i) => !isClosedStatus(i.status)).length)
      ) : (
        <h2 className="sr-only">{bucketName}</h2>
      )}

      {showMembers && (
        <MembersBar
          members={members}
          filter={activeFilter}
          onFilter={setFilter}
          onOpenMembers={() => openSettings("members")}
        />
      )}

      {!lean && (
        <>
          <TimezonesNotice members={members} />

          <RemindersOffNotice
            myChannels={bucket.myChannels}
            hasDatedItems={list.items.some((i) => i.deadline && !isClosedStatus(i.status))}
            onSetUp={() => openSettings("notifications")}
          />
        </>
      )}

      {simple ? (
        <>
          <SimpleList
            loading={list.loading}
            items={list.orderedItems}
            statuses={statuses}
            color={accentColor}
            readonly={readonly}
            onStatusChange={list.changeStatus}
          />
          {adding && (
            <SimpleAddSheet
              bucketId={bucket.id}
              bucketName={bucketName}
              defaultDeadline={defaultDeadline(rules.defaultDeadlineOffsetDays)}
              defaultStatus={defaultStatus}
              onExit={() => {
                setAdding(false);
                onAddClosed();
              }}
            />
          )}
        </>
      ) : (
        <div
          className={cn(
            "@container overflow-hidden sm:mx-4",
            framed &&
              "border-border border-b-frame sm:border-x-frame sm:shadow-raised-sm sm:rounded-b-panel"
          )}
        >
          <ItemList
            loading={list.loading}
            items={shownItems}
            emptyText={
              activeFilter === "all"
                ? undefined
                : `nothing assigned to ${filtered ? memberName(filtered) : "you"}`
            }
            orderedItemsRef={list.orderedItemsRef}
            // A filtered list is only part of the order, so dragging in it would scramble the rest
            draggable={dragOn}
            shared={shared}
            onAssign={async (item, assigneeIds) => {
              await queueMutation({ type: "item.patch", id: item.id, patch: { assigneeIds } });
              return true;
            }}
            readonly={readonly}
            offline={offline}
            statuses={statuses}
            fields={fields}
            color={accentColor}
            bucketId={bucket.id}
            bucketReminders={bucketReminders}
            reminderBadges={list.reminderBadges}
            members={members}
            onReorder={list.reorder}
            onPatch={(item, patch) => void list.patchItem(item, patch)}
            onStatusChange={list.changeStatus}
            onMove={(item, deadline) => list.moveItem(item, deadline)}
            onDelete={(itemId) => void list.deleteItem(itemId)}
          />
          {adding && members.length > 0 && (
            <NewItemEditor
              bucketId={bucket.id}
              color={accentColor}
              members={members}
              statuses={statuses}
              fields={fields}
              bucketReminders={bucketReminders}
              draggable={dragOn}
              defaultDeadline={defaultDeadline(rules.defaultDeadlineOffsetDays)}
              defaultStatus={defaultStatus}
              onExit={(focusBar) => {
                setAdding(false);
                if (focusBar) onAddClosed();
              }}
            />
          )}
        </div>
      )}

      <OnceOpen open={settingsTab !== null}>
        <BucketSettings
          open={settingsTab !== null}
          initialTab={settingsTab ?? undefined}
          bucket={bucket}
          clocksDiffer={placesOf(members).differ}
          onClose={() => {
            closeSidePanel("bucket-settings");
          }}
        />
      </OnceOpen>
    </div>
  );
}
