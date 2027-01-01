import { UnsentDot } from "./UnsentDot";
import { Icon } from "@/components/ui/Icon";
import { Tooltip } from "@/components/ui/Tooltip";
import { formatShortTime } from "@/lib/format-date";

import { ITEM_HIGHLIGHT_MS, JUST_ADDED_MS, TICK_SAVE_FAILED, type OpenFocus } from "./constants";
import { notify } from "@/components/ui/notify";
import { useUIStore } from "@/store/ui";
import { useLookParts, useTickSound } from "@/components/looks/LookProvider";
import { playTickSound } from "@/lib/sounds/tick";
import { TickBox } from "./TickBox";
import { completionToggle } from "./completion";
import { useEffect, useRef, useState } from "react";
import type { DragControls } from "framer-motion";
import { smoothScroll } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { askedReminder } from "@heycapy/core/reminders/schedule";
import type { StatusDef, FieldDef } from "@heycapy/core/rules/schemas";
import type { ListItem, ReminderBadge } from "@/lib/reminders/status";
import { ReminderInfoDialog } from "./ReminderInfoDialog";
import type { MenuAt } from "./ItemMenu";
import { pendingRemindAgainAt } from "@/lib/reminders/remind-again";
import { itemDeadline } from "@heycapy/core/time/editor";
import { parseRecurring } from "@heycapy/core/items/occurrence";
import { repeatLabel } from "@heycapy/core/items/repeat-label";
import { AssigneeStack } from "./AssigneeStack";
import { ItemDue } from "./ItemDue";
import { MODAL_PANEL_SELECTOR } from "@/components/ui/constants";
import { IconButton } from "@/components/ui/IconButton";
import { ITEM_STATUS } from "@heycapy/core/items/constants";

export type ItemAssignee = { userId: number; name: string; avatar: string | null; isYou: boolean };

type ItemRow = ListItem;

type ItemRowProps = {
  item: ItemRow;
  statuses: StatusDef[];
  fields?: FieldDef[];
  dragControls?: DragControls;
  menuOpen?: boolean;
  // Open in the side panel
  opened?: boolean;
  onEditStart?: (focus: OpenFocus) => void;
  onStatusChange?: (status: string) => Promise<boolean>;
  reminderBadge?: ReminderBadge;
  assignees?: ItemAssignee[];
  // The time on another clock that matters for this item, e.g. "9am for Sam"
  otherClock?: string;
  bucket?: { name: string; color: string };
  color?: string;
  dueTimeOnly?: boolean;
  // A bucket with more than one member says "no one" on items nobody is assigned to
  shared?: boolean;
  // Who completed it, named in shared buckets
  tickedBy?: string;
  onMenu?: (at: MenuAt) => void;
};

function getRecurringFrequency(raw: string | null): string | null {
  const config = parseRecurring(raw);
  return config?.enabled ? repeatLabel(config) : null;
}

function getShowInRowBadges(
  fields: FieldDef[],
  propertiesRaw: string | null
): { label: string; value: string }[] {
  if (!propertiesRaw) return [];
  let props: Record<string, unknown>;
  try {
    props = JSON.parse(propertiesRaw) as Record<string, unknown>;
  } catch {
    return [];
  }
  return fields
    .filter((f) => f.showInRow)
    .flatMap((f) => {
      const v = props[f.key];
      if (v === undefined || v === null || v === "") return [];
      let display: string;
      if (f.type === "boolean") {
        display = v ? "yes" : "no";
      } else if (f.type === "currency") {
        display = `${f.currency ?? ""}${typeof v === "number" ? v.toFixed(2) : String(v)}`;
      } else if (Array.isArray(v)) {
        display = v.join(", ");
      } else {
        display = String(v);
      }
      const label = f.label.length > 15 ? f.label.slice(0, 15) + "…" : f.label;
      const value = display.length > 20 ? display.slice(0, 20) + "…" : display;
      return [{ label, value }];
    });
}

function remindAgainLabel(item: ItemRow): string | null {
  const now = new Date();
  const at = pendingRemindAgainAt(item, now);
  return at ? `⏰ again ${formatShortTime(at, now)}` : null;
}

export function ItemRow({
  item,
  statuses,
  fields,
  dragControls,
  menuOpen,
  opened = false,
  onEditStart,
  onStatusChange,
  reminderBadge,
  assignees,
  otherClock,
  bucket,
  color = "var(--muted-foreground)",
  dueTimeOnly = false,
  shared = false,
  tickedBy,
  onMenu,
}: ItemRowProps) {
  const [reminderOpen, setReminderOpen] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const anchor = `item-${item.id}`;
  const highlighted = useUIStore((s) => s.highlightedItemId === item.id);
  const clearHighlight = useUIStore((s) => s.clearHighlight);
  const justAdded = useUIStore((s) => s.lastAddedItemId === item.id);
  const clearAdded = useUIStore((s) => s.clearAdded);
  const tickSound = useTickSound();
  const roundTick = useLookParts().tickBox === "round";
  // Shown while saves are in flight and until the list hands over a fresh copy of the item,
  // so the box answers the tap at once and a quick second tap doesn't flicker
  const [tick, setTick] = useState<{ checked: boolean; of: ItemRow; saving: number } | null>(null);
  const latestItem = useRef(item);
  useEffect(() => {
    latestItem.current = item;
  });

  useEffect(() => {
    if (!justAdded) return;
    rowRef.current?.scrollIntoView({ block: "nearest", behavior: smoothScroll() });
    const fade = setTimeout(() => clearAdded(item.id), JUST_ADDED_MS);
    return () => clearTimeout(fade);
  }, [justAdded, clearAdded, item.id]);

  useEffect(() => {
    if (!highlighted) return;
    rowRef.current?.scrollIntoView({ block: "center" });
    const fade = setTimeout(() => clearHighlight(item.id), ITEM_HIGHLIGHT_MS);
    return () => clearTimeout(fade);
  }, [highlighted, clearHighlight, item.id]);
  const due = item.deadline ? itemDeadline(item.deadline, item.deadlineTimezone) : null;
  const isCompleted =
    tick && (tick.saving > 0 || tick.of === item)
      ? tick.checked
      : item.status === ITEM_STATUS.completed;
  const isMissed = item.status === ITEM_STATUS.missed;

  async function toggle(save: (status: string) => Promise<boolean>) {
    const shown = isCompleted ? ITEM_STATUS.completed : ITEM_STATUS.active;
    setTick((t) => ({ checked: !isCompleted, of: item, saving: (t?.saving ?? 0) + 1 }));
    if (!isCompleted) playTickSound(tickSound);
    const saved = await save(completionToggle(shown, statuses).next).catch(() => {
      notify.error(TICK_SAVE_FAILED, {
        action: { label: "retry", onClick: () => void toggle(save) },
      });
      return false;
    });
    setTick((t) => {
      if (!saved || !t) return null;
      if (t.saving > 1) return { ...t, saving: t.saving - 1 };
      return latestItem.current === t.of ? { ...t, saving: 0 } : null;
    });
  }

  const remindAgain = remindAgainLabel(item);
  const recurringFreq = getRecurringFrequency(item.recurring);
  const titleLines = item.title.split("\n").filter((line) => line.trim());
  const notesLine = item.description?.split("\n").find((line) => line.trim());
  const badges = fields ? getShowInRowBadges(fields, item.properties) : [];
  const dueChip = due && (
    <ItemDue due={due} status={item.status} timeOnly={dueTimeOnly} urgent={item.urgent} />
  );
  const meta = [
    otherClock && <span key="clock">({otherClock})</span>,
    assignees && assignees.length > 0 && (
      <span key="assignees">
        <AssigneeStack people={assignees} />
      </span>
    ),
    tickedBy && <span key="ticked">ticked by {tickedBy}</span>,
    shared && !assignees?.length && !tickedBy && (
      <span key="no-one" className="text-muted-foreground/60">
        no one
      </span>
    ),
    bucket && (
      <span key="bucket" className="flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: bucket.color }} />
        {bucket.name}
      </span>
    ),
    recurringFreq && <span key="repeat">↺ {recurringFreq}</span>,
    item.notifiedAt && !askedReminder(item) && <span key="notified">notified</span>,
  ].filter((part) => !!part);

  return (
    <div
      ref={rowRef}
      id={anchor}
      data-just-added={justAdded || undefined}
      className={cn(
        "group/row hand-left:flex-row-reverse flex items-stretch gap-0 px-3 [transition:background-color_1s,opacity_300ms]",
        justAdded && "bg-primary/8",
        highlighted && "bg-primary/15",
        opened && "bg-muted/50 rounded-panel",
        menuOpen && "bg-card [transition:opacity_300ms]",
        (isCompleted || isMissed) && "opacity-45"
      )}
    >
      {dragControls && (
        <IconButton
          icon="grip"
          className="text-muted-foreground/60 hand-left:pr-0 hand-left:pl-2.5 paper:w-(--paper-cell) paper:px-0 flex cursor-grab touch-none items-center justify-center pr-2.5 active:cursor-grabbing"
          onPointerDown={(e) => dragControls.start(e)}
          aria-label="drag to reorder"
        />
      )}

      <TickBox
        title={item.title}
        checked={isCompleted}
        color={color}
        onToggle={onStatusChange && (() => void toggle(onStatusChange))}
      />

      <button
        data-item-title
        aria-current={opened || undefined}
        onClick={(e) =>
          onEditStart?.(
            e.target instanceof Element && e.target.closest("[data-item-notes]") ? "notes" : "title"
          )
        }
        className={cn(
          "flex min-w-0 flex-1 items-start text-left",
          "paper:py-[calc(var(--paper-cell)/2)]",
          roundTick ? "py-3" : "py-2.5"
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="paper:leading-(--paper-cell) block truncate text-sm">
            {titleLines[0] ?? item.title}
            {titleLines.length > 1 && " …"}
          </span>
          {notesLine && (
            <span
              data-item-notes
              className="text-muted-foreground font-ui paper:mt-0 paper:leading-(--paper-cell) mt-0.5 block truncate text-xs"
            >
              {notesLine}
            </span>
          )}
          {badges.length > 0 && (
            <span className="paper:mt-0 paper:gap-y-0 mt-0.5 flex flex-wrap gap-1">
              {badges.map((b) => (
                <span key={b.label} className="paper:h-(--paper-cell) flex items-center">
                  <span className="rounded-control border-border text-muted-foreground font-ui text-2xs border px-1 py-1 [text-box:trim-both_cap_alphabetic]">
                    {b.label}: {b.value}
                  </span>
                </span>
              ))}
            </span>
          )}
          {(dueChip || meta.length > 0) && (
            <span className="text-muted-foreground font-ui paper:mt-0 paper:gap-y-0 paper:leading-(--paper-cell) mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs *:whitespace-nowrap">
              {dueChip}
              {meta.length > 0 && (
                <span className="paper:gap-y-0 flex flex-wrap items-center gap-x-1 gap-y-0.5">
                  {meta.map((part, i) => (
                    <span key={part.key} className="flex items-center gap-1">
                      {i > 0 && <span aria-hidden>·</span>}
                      {part}
                    </span>
                  ))}
                </span>
              )}
            </span>
          )}
          {remindAgain && (
            <span className="text-foreground/80 font-ui paper:mt-0 paper:leading-(--paper-cell) mt-0.5 block text-xs">
              {remindAgain}
            </span>
          )}
        </span>
      </button>

      <UnsentDot itemId={item.id} />

      {/* Only a failed send shows in the row; everything else about reminders is in the menu */}
      {reminderBadge === "failed" && (
        <Tooltip text="reminder failed" className="shrink-0">
          <button
            type="button"
            onClick={() => setReminderOpen(true)}
            aria-label="reminder failed"
            className="text-destructive hand-left:pr-2 hand-left:pl-0 flex items-center pl-2 transition-opacity hover:opacity-70"
          >
            <Icon name="warning" />
          </button>
        </Tooltip>
      )}
      {onMenu && (
        <IconButton
          icon="more"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            onMenu({
              x: rect.left,
              top: rect.top,
              bottom: rect.bottom,
              within: e.currentTarget.closest<HTMLElement>(MODAL_PANEL_SELECTOR),
            });
          }}
          aria-label="item menu"
          className={cn(
            "hand-left:mr-0 hand-left:-ml-3 -mr-3 flex items-center px-3 transition-[color,opacity]",
            // Mouse users see it on hover, touch screens always; right-click and long-press open it too
            !menuOpen &&
              "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/row:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
          )}
        />
      )}
      {reminderOpen && (
        <ReminderInfoDialog
          itemId={item.id}
          title={item.title}
          onClose={() => setReminderOpen(false)}
        />
      )}
    </div>
  );
}
