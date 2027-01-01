import type { ItemId } from "@/types/ids";
import { useState, type ReactNode, type RefObject } from "react";
import { Reorder } from "framer-motion";
import { ItemRow, type ItemAssignee } from "./ItemRow";
import { itemAssignee } from "./assignee";
import { PressableRow } from "./PressableRow";
import { completionToggle } from "./completion";
import { DraggableItem } from "./DraggableItem";
import { ItemMenu, type MenuAt } from "./ItemMenu";
import { InlineItemEditor } from "./InlineItemEditor";
import { EMPTY, type OpenFocus } from "./constants";
import { cn } from "@/lib/utils";
import { ItemPanel } from "./ItemPanel";
import { useItemPanel } from "./useItemPanel";
import { useOpenItem } from "./useOpenItem";
import type { ItemPatch } from "@heycapy/core/items/edit-draft";
import type { ListItem, ReminderBadge } from "@/lib/reminders/status";
import type { StatusDef, FieldDef } from "@heycapy/core/rules/schemas";
import type { BucketMember } from "@/lib/buckets/members";
import { memberName } from "@/lib/buckets/member-name";

import { otherClock } from "@/lib/timezones/gap";
import { itemDeadline } from "@heycapy/core/time/editor";
import { ITEM_STATUS } from "@heycapy/core/items/constants";

type Item = ListItem;

type ItemListProps = {
  loading: boolean;
  items: Item[];
  emptyText?: string;
  // the new item row is open under an empty list, so the empty text would only sit above it
  adding: boolean;
  // The new item being written, where items open in the side panel
  composer?: ReactNode;
  orderedItemsRef: RefObject<Item[]>;
  draggable: boolean;
  readonly: boolean;
  offline: boolean;
  statuses: StatusDef[];
  fields: FieldDef[];
  color: string;
  bucket: { id: number; name: string; index: number };
  bucketReminders: number[];
  notifyAt: string;
  reminderBadges: Record<ItemId, ReminderBadge>;
  members: BucketMember[];
  shared: boolean;
  onAssign: (item: Item, assigneeIds: number[]) => Promise<boolean>;
  onReorder: (items: Item[]) => void;
  onPatch: (item: Item, patch: ItemPatch) => void;
  onStatusChange: (item: Item, status: string) => Promise<boolean>;
  onMove: (item: Item, deadline: string) => Promise<void>;
  onDelete: (itemId: ItemId) => void;
};

export function ItemList({
  loading,
  items,
  emptyText,
  adding,
  composer,
  orderedItemsRef,
  draggable,
  readonly,
  offline,
  statuses,
  fields,
  color,
  bucket,
  bucketReminders,
  notifyAt,
  reminderBadges,
  members,
  shared,
  onAssign,
  onReorder,
  onPatch,
  onStatusChange,
  onMove,
  onDelete,
}: ItemListProps) {
  const [menu, setMenu] = useState<{ item: Item; at: MenuAt } | null>(null);
  const inPanel = useItemPanel();
  const { openId, focus, open, close } = useOpenItem(inPanel);
  const openInList = !inPanel && openId !== null;

  const yours = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const clockHint = (item: Item) => {
    const due = item.deadline && itemDeadline(item.deadline, item.deadlineTimezone);
    if (!due || due.allDay) return undefined;
    const [only] = item.assigneeIds.length === 1 ? item.assigneeIds : [];
    const assignee = members.find((m) => m.userId === only);
    const setter = members.find((m) => m.timezone === item.deadlineTimezone && m.place);
    return (
      otherClock(
        due.at,
        yours,
        assignee && { ...assignee, name: memberName(assignee) },
        setter?.place ? { timezone: setter.timezone, place: setter.place } : undefined
      ) ?? undefined
    );
  };

  const assigneesOf = (item: ListItem): ItemAssignee[] =>
    !shared ? [] : members.filter((m) => item.assigneeIds.includes(m.userId)).map(itemAssignee);

  const tickedBy = (item: Item) => {
    if (!shared || item.status !== ITEM_STATUS.completed) return undefined;
    const member = members.find((m) => m.userId === item.completedBy);
    return member && (member.isYou ? "you" : memberName(member));
  };

  const rowProps = (item: Item) => ({
    item,
    statuses,
    fields,
    menuOpen: menu?.item.id === item.id,
    opened: inPanel && openId === item.id,
    onEditStart: readonly || openInList ? undefined : (at: OpenFocus) => open(item.id, at),
    onStatusChange: readonly ? undefined : (s: string) => onStatusChange(item, s),
    reminderBadge: reminderBadges[item.id],
    assignees: assigneesOf(item),
    otherClock: clockHint(item),
    color,
    shared,
    tickedBy: tickedBy(item),
    onMenu: (at: MenuAt) => setMenu({ item, at }),
  });

  const editorFor = (item: Item) =>
    openId === item.id ? (
      <InlineItemEditor
        key={item.id}
        onDelete={inPanel ? () => onDelete(item.id) : undefined}
        item={item}
        focus={focus}
        color={color}
        bucketId={bucket.id}
        members={members}
        statuses={statuses}
        fields={fields}
        bucketReminders={bucketReminders}
        notifyAt={notifyAt}
        draggable={draggable && !inPanel}
        onCommit={(patch) => onPatch(item, patch)}
        onExit={(focusRow) => close(item.id, focusRow)}
      />
    ) : undefined;

  const panelItem = inPanel ? items.find((item) => item.id === openId) : undefined;
  const panel = inPanel && (
    <ItemPanel
      itemId={composer ? null : (panelItem?.id ?? null)}
      composing={!!composer}
      bucket={bucket}
    >
      {composer || (panelItem && editorFor(panelItem))}
    </ItemPanel>
  );

  const menuItem: ListItem | undefined = menu?.item;
  const menuElement = menu && (
    <ItemMenu
      item={menu.item}
      at={menu.at}
      readonly={readonly}
      offline={offline}
      reminderBadge={reminderBadges[menu.item.id]}
      nextReminderAt={menuItem?.nextReminderAt}
      assign={shared ? { members, onAssign: (userIds) => onAssign(menu.item, userIds) } : undefined}
      completeLabel={completionToggle(menu.item.status, statuses).label}
      onComplete={() =>
        void onStatusChange(menu.item, completionToggle(menu.item.status, statuses).next)
      }
      onMove={(deadline) => onMove(menu.item, deadline)}
      onDelete={() => onDelete(menu.item.id)}
      onClose={() => setMenu(null)}
    />
  );

  const placeholder = (loading || items.length === 0) && (
    <p data-paper-row className={cn("text-muted-foreground font-ui text-xs", EMPTY)}>
      {loading
        ? "loading..."
        : (emptyText ?? (readonly ? "no items yet" : "no items yet · type one below"))}
    </p>
  );
  const rows = draggable ? (
    <Reorder.Group
      axis="y"
      values={items}
      onReorder={onReorder}
      data-item-list
      className="m-0 list-none p-0"
    >
      {items.map((item) => (
        <DraggableItem
          key={item.id}
          {...rowProps(item)}
          dimmed={openInList}
          editor={inPanel ? undefined : editorFor(item)}
          orderedItemsRef={orderedItemsRef}
        />
      ))}
    </Reorder.Group>
  ) : (
    <div data-item-list>
      {items.map((item) =>
        openInList && openId === item.id ? (
          <div key={item.id}>{editorFor(item)}</div>
        ) : (
          <PressableRow key={item.id} dimmed={openInList} onMenu={(at) => setMenu({ item, at })}>
            <ItemRow {...rowProps(item)} />
          </PressableRow>
        )
      )}
    </div>
  );

  return (
    <>
      {placeholder ? (!adding || loading) && placeholder : rows}
      {menuElement}
      {panel}
    </>
  );
}
