import type { ReactNode, RefObject } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { ItemRow, type ItemAssignee } from "./ItemRow";
import { PressableRow } from "./PressableRow";
import type { MenuAt } from "./ItemMenu";
import type { OpenFocus } from "./constants";
import { reorderItemsAction } from "@/app/(app)/actions";
import type { ListItem, ReminderBadge } from "@/lib/reminders/status";
import type { StatusDef, FieldDef } from "@heycapy/core/rules/schemas";

type Item = ListItem;

type DraggableItemProps = {
  item: Item;
  statuses: StatusDef[];
  fields: FieldDef[];
  orderedItemsRef: RefObject<Item[]>;
  dimmed?: boolean;
  editor?: ReactNode;
  menuOpen?: boolean;
  opened?: boolean;
  onEditStart?: (focus: OpenFocus) => void;
  onStatusChange?: (status: string) => Promise<boolean>;
  onMenu: (at: MenuAt) => void;
  reminderBadge?: ReminderBadge;
  assignees?: ItemAssignee[];
  otherClock?: string;
  color: string;
  shared: boolean;
  tickedBy?: string;
};

export function DraggableItem({
  item,
  statuses,
  fields,
  orderedItemsRef,
  dimmed,
  editor,
  menuOpen,
  opened,
  onEditStart,
  onStatusChange,
  onMenu,
  reminderBadge,
  assignees,
  otherClock,
  color,
  shared,
  tickedBy,
}: DraggableItemProps) {
  const controls = useDragControls();

  return (
    <Reorder.Item
      value={item}
      dragControls={controls}
      dragListener={false}
      onDragEnd={async () => {
        await reorderItemsAction(
          item.bucketId,
          orderedItemsRef.current.map((i) => i.id)
        );
      }}
      className="list-none"
    >
      {editor ?? (
        <PressableRow dimmed={dimmed} onMenu={onMenu}>
          <ItemRow
            item={item}
            statuses={statuses}
            fields={fields}
            dragControls={controls}
            menuOpen={menuOpen}
            opened={opened}
            onEditStart={onEditStart}
            onStatusChange={onStatusChange}
            reminderBadge={reminderBadge}
            assignees={assignees}
            otherClock={otherClock}
            color={color}
            shared={shared}
            tickedBy={tickedBy}
            onMenu={onMenu}
          />
        </PressableRow>
      )}
    </Reorder.Item>
  );
}
