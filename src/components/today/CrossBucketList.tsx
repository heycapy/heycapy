import { useState } from "react";
import { useUIStore } from "@/store/ui";
import { notify } from "@/components/ui/notify";
import { cn } from "@/lib/utils";
import { useLookParts } from "@/components/looks/LookProvider";
import { ItemRow } from "@/components/buckets/ItemRow";
import { CrossBucketEditor } from "./CrossBucketEditor";
import { ItemPanel } from "@/components/buckets/ItemPanel";
import { useItemPanel } from "@/components/buckets/useItemPanel";
import { useOpenItem } from "@/components/buckets/useOpenItem";
import type { ItemPatch } from "@heycapy/core/items/edit-draft";
import { itemAssignee } from "@/components/buckets/assignee";
import { parseFields } from "@heycapy/core/rules/parse";
import { DEFAULT_BUCKET_STATUSES, EMPTY } from "@/components/buckets/constants";
import { bucketColor } from "@/components/buckets/bucket-color";
import { deleteItemAction, moveItemAction, updateItemAction } from "@/app/(app)/actions";
import { ItemMenu, type MenuAt } from "@/components/buckets/ItemMenu";
import { PaperRest } from "@/components/buckets/PaperRest";
import { PressableRow } from "@/components/buckets/PressableRow";
import { completionToggle } from "@/components/buckets/completion";
import { offerUndoDelete } from "@/components/buckets/undoDelete";
import { isTick, offerUndoTick } from "@/components/buckets/undoTick";
import { deadlineValue } from "@heycapy/core/time/editor";
import type { CrossBucketItems } from "@/lib/items/today";
import type { ListItem } from "@/lib/reminders/status";

type Item = ListItem;

export type CrossBucketSection = { label: string; items: Item[] };

const HINT = "text-muted-foreground font-ui text-xs";

type CrossBucketListProps = {
  data: CrossBucketItems | null;
  sections: CrossBucketSection[];
  emptyText: string;
  onPatch: (item: Item, patch: ItemPatch) => void;
  onChanged: () => Promise<void>;
  boxed?: boolean;
  dueTimeOnly?: boolean;
};

export function CrossBucketList({
  data,
  sections,
  emptyText,
  onPatch,
  onChanged,
  boxed = false,
  dueTimeOnly = false,
}: CrossBucketListProps) {
  const [menu, setMenu] = useState<{ item: Item; at: MenuAt } | null>(null);
  // Search is itself above the page, so what it finds opens inside it
  const inPanel = useItemPanel() && !boxed;
  const { openId, focus, open, close } = useOpenItem(inPanel);
  const openInList = !inPanel && openId !== null;
  const offline = useUIStore((s) => s.offline);
  const framed = useLookParts().listFrame === "framed";
  const statuses = DEFAULT_BUCKET_STATUSES;
  const bucketOf = (item: Item) => data?.buckets.find((b) => b.id === item.bucketId);

  async function changeStatus(item: Item, status: string) {
    const result = await updateItemAction(
      item.id,
      item.title,
      item.deadline ? deadlineValue(item.deadline, item.deadlineTimezone) : null,
      status
    );
    if (!result.ok) notify.error(result.error);
    await onChanged();
    if (result.ok && isTick(item, status)) {
      offerUndoTick(item, () => changeStatus(item, item.status));
    }
    return result.ok;
  }

  async function moveItem(item: Item, deadline: string) {
    const result = await moveItemAction(item.id, deadline);
    if (!result.ok) notify.error(result.error);
    await onChanged();
  }

  async function deleteItem(item: Item) {
    const result = await deleteItemAction(item.id);
    await onChanged();
    if (!result.ok) {
      notify.error(result.error);
      return;
    }
    offerUndoDelete(item.id, item.title, onChanged);
  }

  const menuItem: ListItem | undefined = menu?.item;

  function editor(item: Item) {
    const bucket = bucketOf(item);
    return (
      bucket && (
        <CrossBucketEditor
          key={item.id}
          item={item}
          focus={focus}
          bucket={bucket}
          color={bucketColor(bucket.index)}
          onDelete={inPanel ? () => void deleteItem(item) : undefined}
          onCommit={(patch) => onPatch(item, patch)}
          onExit={(focusRow) => close(item.id, focusRow)}
        />
      )
    );
  }

  const panelItem = inPanel
    ? sections.flatMap((section) => section.items).find((item) => item.id === openId)
    : undefined;

  function row(item: Item) {
    const bucket = bucketOf(item);
    const readonly = bucket?.readonly === true || offline;
    const color = bucket && bucketColor(bucket.index);
    const assignees = data?.assignees[item.id];
    if (openInList && bucket && openId === item.id) return <div key={item.id}>{editor(item)}</div>;
    return (
      <PressableRow key={item.id} dimmed={openInList} onMenu={(at) => setMenu({ item, at })}>
        <ItemRow
          item={item}
          statuses={statuses}
          fields={bucket ? parseFields(bucket.fieldSchema) : []}
          menuOpen={menu?.item.id === item.id}
          opened={inPanel && openId === item.id}
          onEditStart={readonly || openInList ? undefined : (at) => open(item.id, at)}
          onStatusChange={readonly ? undefined : (status) => changeStatus(item, status)}
          reminderBadge={data?.reminderBadges[item.id]}
          assignees={assignees?.map(itemAssignee)}
          onMenu={(at) => setMenu({ item, at })}
          dueTimeOnly={dueTimeOnly}
          color={color}
          bucket={
            bucket && {
              name: bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name,
              color: color ?? "",
            }
          }
        />
      </PressableRow>
    );
  }

  return (
    <div
      data-item-list
      className={cn(
        "@container overflow-hidden sm:mx-4",
        !boxed && "flex flex-[1_0_auto] flex-col",
        (framed || boxed) &&
          "border-border border-b-frame sm:border-x-frame sm:shadow-raised-sm sm:rounded-b-panel",
        boxed && "border-x-frame border-t-frame shadow-raised-sm rounded-panel mx-4"
      )}
    >
      {!data ? (
        <p className={cn(HINT, "px-4 py-6 text-center")}>loading...</p>
      ) : sections.length === 0 ? (
        <p data-paper-row className={cn(HINT, EMPTY)}>
          {emptyText}
        </p>
      ) : (
        sections.map((section) => (
          <section key={section.label} aria-label={section.label}>
            <p
              className={cn(
                HINT,
                "bg-card border-border border-b px-3 py-1.5",
                section.label === "overdue" && "text-destructive"
              )}
            >
              {section.label}
            </p>
            <div>{section.items.map(row)}</div>
          </section>
        ))
      )}
      <PaperRest />
      {inPanel && (
        <ItemPanel
          itemId={panelItem?.id ?? null}
          bucket={(panelItem && bucketOf(panelItem)) ?? null}
          linked
        >
          {panelItem && editor(panelItem)}
        </ItemPanel>
      )}
      {menu && (
        <ItemMenu
          item={menu.item}
          at={menu.at}
          readonly={bucketOf(menu.item)?.readonly === true || offline}
          reminderBadge={data?.reminderBadges[menu.item.id]}
          nextReminderAt={menuItem?.nextReminderAt}
          completeLabel={completionToggle(menu.item.status, statuses).label}
          onComplete={() =>
            void changeStatus(menu.item, completionToggle(menu.item.status, statuses).next)
          }
          onMove={(deadline) => moveItem(menu.item, deadline)}
          onDelete={() => void deleteItem(menu.item)}
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  );
}
