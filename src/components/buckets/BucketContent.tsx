import dynamic from "next/dynamic";
import { parseFields, parseItemsRules, parseNotificationRules } from "@heycapy/core/rules/parse";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { BucketHeading } from "./BucketHeading";
import { countOpen } from "./bucket-counts";
import { ItemList } from "./ItemList";
import type { BucketPage } from "./settings/constants";
import { RemindersOffNotice } from "./RemindersOffNotice";
import { TimezonesNotice } from "./TimezonesNotice";
import { useBucketItems } from "./useBucketItems";
import { useBucketMembers } from "./useBucketMembers";
import { defaultDeadline } from "@heycapy/core/items/default-deadline";
import { DEFAULT_BUCKET_STATUSES } from "./constants";
import type { ViewerBucket } from "@/lib/buckets/access";
import { useUIStore } from "@/store/ui";
import { useLayoutStore } from "@/store/layout";
import { placesOf } from "@/lib/timezones/gap";
import { OnceOpen } from "@/components/ui/OnceOpen";
import { NewItemEditor } from "./NewItemEditor";
import { useItemPanel } from "./useItemPanel";
import { useLookParts } from "@/components/looks/LookProvider";
import { cn } from "@/lib/utils";
import { queueMutation } from "@/hooks/useSync";
import { loadBucketSettings } from "@/components/layout/panels";
import { memberName } from "@/lib/buckets/member-name";
import { MembersBar, type MemberFilter } from "./MembersBar";
import { isClosedStatus } from "@heycapy/core/items/status";
import { ITEM_STATUS } from "@heycapy/core/items/constants";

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
};

export function BucketContent({ bucket, accentColor, viewRef, onAddClosed }: BucketContentProps) {
  const rules = parseItemsRules(bucket.itemsRules);
  const statuses = DEFAULT_BUCKET_STATUSES;
  const fields = parseFields(bucket.fieldSchema);
  const defaultStatus =
    statuses.find((s) => s.isDefault)?.name ?? statuses[0]?.name ?? ITEM_STATUS.active;
  const offline = useUIStore((s) => s.offline);
  const readonly = rules.readonly === true;
  const { defaultReminders: bucketReminders, notifyAt } = parseNotificationRules(
    bucket.notificationsRules
  );
  const bucketName = bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name;
  const framed = useLookParts().listFrame === "framed";

  const list = useBucketItems(bucket.id, bucket.itemsRules, rules.showCompleted !== false);
  const [adding, setAdding] = useState(false);
  const [composed, setComposed] = useState(0);
  const inPanel = useItemPanel();
  const panelShown = useLayoutStore((s) => s.sidePanel === "item");
  const openItemPanel = useLayoutStore((s) => s.openItemPanel);
  // Something else took the side panel over
  if (adding && inPanel && !panelShown) setAdding(false);
  const members = useBucketMembers(bucket.id, adding);
  const membersRequested = useUIStore((s) => s.membersRequested);
  const clearMembersRequest = useUIStore((s) => s.clearMembersRequest);
  const settingsRequested = useUIStore((s) => s.settingsRequestedId === bucket.id);
  const clearSettingsRequest = useUIStore((s) => s.clearSettingsRequest);
  const [filter, setFilter] = useState<MemberFilter>("all");
  const shared = members.length > 1;
  const focusMode = useUIStore((s) => s.focusMode);
  const showMembers = shared && !focusMode;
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
  // undefined while shut, null is the list of pages
  const settingsPage = useLayoutStore((s) =>
    s.sidePanel === "bucket-settings" && s.bucketSettings?.bucketId === bucket.id
      ? s.bucketSettings.page
      : undefined
  );
  const openBucketSettings = useLayoutStore((s) => s.openBucketSettings);
  const closeSidePanel = useLayoutStore((s) => s.closeSidePanel);
  const openSettings = useCallback(
    (page: BucketPage | null) => openBucketSettings(bucket.id, page),
    [openBucketSettings, bucket.id]
  );

  const settingsOpenRef = useRef(false);
  useEffect(() => {
    settingsOpenRef.current = settingsPage !== undefined;
  }, [settingsPage]);
  useEffect(
    () => () => {
      if (settingsOpenRef.current) closeSidePanel("bucket-settings");
    },
    [closeSidePanel]
  );

  useEffect(() => {
    if (!membersRequested && !settingsRequested) return;
    openSettings(membersRequested ? "people" : null);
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
    viewRef.current = {
      startAdding: () => {
        if (inPanel && !openItemPanel()) return;
        setAdding(true);
      },
      refetch: list.refetch,
    };
    return () => {
      viewRef.current = null;
    };
  });

  const composer = adding && members.length > 0 && (
    <NewItemEditor
      key={composed}
      bucketId={bucket.id}
      itemsRules={bucket.itemsRules}
      color={accentColor}
      members={members}
      statuses={statuses}
      fields={fields}
      bucketReminders={bucketReminders}
      notifyAt={notifyAt}
      draggable={dragOn}
      defaultDeadline={defaultDeadline(rules.defaultDeadlineOffsetDays)}
      defaultStatus={defaultStatus}
      onAdded={inPanel ? () => setComposed((n) => n + 1) : undefined}
      onExit={(focusBar) => {
        setAdding(false);
        closeSidePanel("item");
        if (focusBar) onAddClosed();
      }}
    />
  );

  return (
    <div className="flex flex-[1_0_auto] flex-col">
      {focusMode ? (
        <h2 className="sr-only">{bucketName}</h2>
      ) : (
        <BucketHeading
          title={bucketName}
          count={
            list.loading ? null : countOpen(list.items.filter((i) => !isClosedStatus(i.status)))
          }
        />
      )}

      {showMembers && (
        <MembersBar
          members={members}
          filter={activeFilter}
          onFilter={setFilter}
          onOpenMembers={() => openSettings("people")}
        />
      )}

      {!focusMode && (
        <>
          <TimezonesNotice members={members} />

          <RemindersOffNotice
            myChannels={bucket.myChannels}
            hasDatedItems={list.items.some((i) => i.deadline && !isClosedStatus(i.status))}
            onSetUp={() => openSettings("where reminders go")}
          />
        </>
      )}

      <div
        className={cn(
          "@container flex flex-[1_0_auto] flex-col overflow-hidden sm:mx-4",
          framed &&
            "border-border border-b-frame sm:border-x-frame sm:shadow-raised-sm sm:rounded-b-panel"
        )}
      >
        <ItemList
          loading={list.loading}
          items={shownItems}
          adding={!inPanel && !!composer}
          composer={inPanel ? composer : undefined}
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
          bucket={{ id: bucket.id, name: bucketName, index: bucket.colorIndex }}
          bucketReminders={bucketReminders}
          notifyAt={notifyAt}
          reminderBadges={list.reminderBadges}
          members={members}
          onReorder={list.reorder}
          onPatch={(item, patch) => void list.patchItem(item, patch)}
          onStatusChange={list.changeStatus}
          onMove={(item, deadline) => list.moveItem(item, deadline)}
          onDelete={(itemId) => void list.deleteItem(itemId)}
        />
        {!inPanel && composer}
      </div>

      <OnceOpen open={settingsPage !== undefined}>
        <BucketSettings
          open={settingsPage !== undefined}
          initialPage={settingsPage}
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
