"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { BucketMember } from "@/lib/buckets/members";
import { inlinePatch, type InlineDraft, type ItemPatch } from "@heycapy/core/items/edit-draft";
import { parseRecurring } from "@heycapy/core/items/occurrence";
import type { ListItem } from "@/lib/reminders/status";
import { deadlineValue } from "@heycapy/core/time/editor";
import type { FieldDef, StatusDef } from "@heycapy/core/rules/schemas";
import { cn } from "@/lib/utils";
import { useLayoutStore } from "@/store/layout";
import { adoptChanges } from "./adopt-changes";
import { InlineEditorLayout } from "./InlineEditorLayout";
import { PanelEditorLayout } from "./PanelEditorLayout";
import { TickBox } from "./TickBox";
import type { OpenFocus } from "./constants";
import { useEditorExit } from "./useEditorExit";
import { useInlineDraft } from "./useInlineDraft";
import { ITEM_STATUS } from "@heycapy/core/items/constants";

type InlineItemEditorProps = {
  item: ListItem;
  focus: OpenFocus;
  color: string;
  bucketId: number;
  members: BucketMember[];
  statuses: StatusDef[];
  fields: FieldDef[];
  bucketReminders: number[];
  notifyAt: string;
  draggable: boolean;
  // Set in the side panel, where there is no row to delete it from
  onDelete?: () => void;
  onCommit: (patch: ItemPatch) => void;
  onExit: (focusRow: boolean) => void;
};

function startingDraft(item: ListItem): InlineDraft {
  return {
    title: item.title,
    description: item.description ?? "",
    deadline: item.deadline ? deadlineValue(item.deadline, item.deadlineTimezone) : "",
    recurring: parseRecurring(item.recurring),
    status: item.status,
    reminders: item.reminderOffsets,
    urgent: item.urgent,
    assigneeIds: item.assigneeIds,
    properties: item.properties ? (JSON.parse(item.properties) as Record<string, unknown>) : {},
  };
}

export function InlineItemEditor({
  item,
  focus,
  color,
  bucketId,
  members,
  statuses,
  fields,
  bucketReminders,
  notifyAt,
  draggable,
  onDelete,
  onCommit,
  onExit,
}: InlineItemEditorProps) {
  const inPanel = onDelete !== undefined;
  const done = item.status === ITEM_STATUS.completed;
  const rootRef = useRef<HTMLDivElement>(null);
  const [initial] = useState(() => startingDraft(item));
  const savedRef = useRef(initial);
  const state = useInlineDraft(initial, members, notifyAt);
  const { draftRef, clock } = state;

  function flush() {
    const patch = inlinePatch(savedRef.current, draftRef.current, clock.clock);
    if (Object.keys(patch).length === 0) return;
    savedRef.current = draftRef.current;
    onCommit(patch);
  }

  const exit = useEditorExit({
    rootRef,
    draftRef,
    fields,
    onSave: flush,
    saveOnOutsideTap: true,
    inPanel,
    onExit,
  });

  const flushFromEffect = useEffectEvent(() => {
    if (!exit.closedRef.current) flush();
  });

  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden") flushFromEffect();
    };
    window.addEventListener("pagehide", flushFromEffect);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("pagehide", flushFromEffect);
      document.removeEventListener("visibilitychange", onHidden);
      flushFromEffect();
    };
  }, []);

  // In the panel its row stays in use, so it can be ticked or moved meanwhile
  const adoptFromRow = useEffectEvent((fresh: InlineDraft) => {
    const adopted = adoptChanges(savedRef.current, draftRef.current, fresh);
    savedRef.current = fresh;
    if (adopted) state.update(adopted);
  });

  useEffect(() => {
    if (inPanel) adoptFromRow(startingDraft(item));
  }, [inPanel, item]);

  const saveAndLeave = useEffectEvent(() => exit.finish(true, false));

  useEffect(() => {
    if (!inPanel) return;
    const guard = () => saveAndLeave();
    const { setLeaveGuard } = useLayoutStore.getState();
    setLeaveGuard(guard);
    return () => {
      // The panel opened in its place may have set its own by now
      if (useLayoutStore.getState().leaveGuard === guard) setLeaveGuard(null);
    };
  }, [inPanel]);

  const onEnter = () => exit.finish(true, true);

  if (onDelete) {
    return (
      <PanelEditorLayout
        label="edit item"
        saveLabel="save"
        rootRef={rootRef}
        state={state}
        exit={exit}
        focus={focus}
        bucketId={bucketId}
        members={members}
        statuses={statuses}
        fields={fields}
        bucketReminders={bucketReminders}
        onEnter={onEnter}
        onDelete={() => {
          exit.finish(false, false);
          onDelete();
        }}
      />
    );
  }

  return (
    <InlineEditorLayout
      label="edit item"
      rootRef={rootRef}
      state={state}
      exit={exit}
      tick={
        <div className={cn("flex items-start", done && "opacity-45")}>
          <TickBox title={item.title} checked={done} color={color} />
        </div>
      }
      focus={focus}
      notesStartOpen={initial.description !== ""}
      saveLabel="save"
      withStatus
      bucketId={bucketId}
      members={members}
      statuses={statuses}
      fields={fields}
      bucketReminders={bucketReminders}
      draggable={draggable}
      onEnter={onEnter}
    />
  );
}
