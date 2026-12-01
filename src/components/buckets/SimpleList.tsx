"use client";

import { useState } from "react";
import { isClosedStatus } from "@/constants";
import { useUIStore } from "@/store/ui";
import type { ListItem } from "@/lib/reminders/status";
import type { StatusDef } from "@/types/rules";
import { ItemRow } from "./ItemRow";
import { SIMPLE_LIST_LIMIT } from "./constants";

type SimpleListProps = {
  loading: boolean;
  items: ListItem[];
  statuses: StatusDef[];
  color: string;
  readonly: boolean;
  onStatusChange: (item: ListItem, status: string) => Promise<boolean>;
};

export function SimpleList({
  loading,
  items,
  statuses,
  color,
  readonly,
  onStatusChange,
}: SimpleListProps) {
  const [all, setAll] = useState(false);
  const justAddedId = useUIStore((s) => s.lastAddedItemId);
  const open = items.filter((item) => !isClosedStatus(item.status));
  // What was just added shows first, so it is never hidden behind "more"
  const added = open.find((item) => item.id === justAddedId);
  const ordered = added ? [added, ...open.filter((item) => item !== added)] : open;
  const shown = all ? ordered : ordered.slice(0, SIMPLE_LIST_LIMIT);
  const hidden = ordered.length - shown.length;

  if (loading) return null;
  if (open.length === 0) {
    return <p className="text-muted-foreground font-ui px-5 py-6 text-xl">nothing to do</p>;
  }

  return (
    <div data-item-list className="flex flex-col gap-2.5 px-4 py-2">
      {shown.map((item) => (
        <div key={item.id} className="border-border bg-card rounded-2xl border">
          <ItemRow
            item={item}
            statuses={statuses}
            color={color}
            onStatusChange={readonly ? undefined : (status) => onStatusChange(item, status)}
          />
        </div>
      ))}
      {ordered.length > SIMPLE_LIST_LIMIT && (
        <button
          type="button"
          onClick={() => setAll((value) => !value)}
          className="text-muted-foreground font-ui min-h-12 self-start px-1 text-base underline"
        >
          {all ? "show less" : `${hidden} more`}
        </button>
      )}
    </div>
  );
}
