"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { notify } from "@/components/ui/notify";
import type { BucketMember } from "@/lib/buckets/members";
import type { InlineDraft } from "@heycapy/core/items/edit-draft";
import { onComingDate, usualRepeat } from "@heycapy/core/items/usual-repeat";
import type { FieldDef, StatusDef } from "@heycapy/core/rules/schemas";
import { EMPTY_DRAFT, isEmptyDraft, useDraftStore, type ItemDraft } from "@/store/drafts";
import { useUIStore } from "@/store/ui";
import { useLayoutStore } from "@/store/layout";
import { queueMutation } from "@/hooks/useSync";
import { newItemId } from "@/lib/items/item-id";
import { resolveAssignees } from "./assignee";
import { InlineEditorLayout } from "./InlineEditorLayout";
import { PanelEditorLayout } from "./PanelEditorLayout";
import { TickBox } from "./TickBox";
import { useEditorExit } from "./useEditorExit";
import { useTitleDate } from "./useTitleDate";
import { useInlineDraft } from "./useInlineDraft";

type NewItemEditorProps = {
  bucketId: number;
  itemsRules: string;
  color: string;
  members: BucketMember[];
  statuses: StatusDef[];
  fields: FieldDef[];
  bucketReminders: number[];
  notifyAt: string;
  draggable: boolean;
  defaultDeadline: string;
  defaultStatus: string;
  onExit: (focusRow: boolean) => void;
  // Set in the side panel, which stays for the next one once an item is added
  onAdded?: () => void;
};

function sameIds(a: number[], b: number[]) {
  return a.length === b.length && a.every((id) => b.includes(id));
}

export function NewItemEditor({
  bucketId,
  itemsRules,
  color,
  members,
  statuses,
  fields,
  bucketReminders,
  notifyAt,
  draggable,
  defaultDeadline,
  defaultStatus,
  onExit,
  onAdded,
}: NewItemEditorProps) {
  const inPanel = onAdded !== undefined;
  const addedRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const updateDraft = useDraftStore((s) => s.updateDraft);
  const clearDraft = useDraftStore((s) => s.clearDraft);
  const markAdded = useUIStore((s) => s.markAdded);
  const [stored] = useState(() => useDraftStore.getState().drafts[bucketId] ?? EMPTY_DRAFT);
  const everyone = members.map((m) => m.userId);
  const datePickedAtOpen = stored.deadline !== null;

  const [initial] = useState<InlineDraft>(() => ({
    title: stored.title,
    description: stored.description ?? "",
    deadline: stored.deadline ?? defaultDeadline,
    recurring: stored.recurring ?? usualRepeat(itemsRules),
    status: stored.status ?? defaultStatus,
    reminders: stored.reminders,
    urgent: stored.urgent ?? false,
    assigneeIds: resolveAssignees(members, stored.assigneeIds),
    properties: stored.properties,
  }));

  // The draft stays in the store as it's edited, so a closed row loses nothing
  function toStored(next: InlineDraft, datePicked: boolean): Partial<ItemDraft> {
    return {
      title: next.title,
      description: next.description,
      deadline: datePicked || next.deadline !== initial.deadline ? next.deadline : null,
      recurring: next.recurring === initial.recurring ? stored.recurring : next.recurring,
      reminders: next.reminders,
      urgent: next.urgent,
      assigneeIds: sameIds(next.assigneeIds, everyone) ? null : next.assigneeIds,
      properties: next.properties,
    };
  }

  const drafted = useInlineDraft(initial, members, notifyAt, (next) =>
    updateDraft(bucketId, toStored(next, datePickedAtOpen))
  );
  const { state, titleToAdd } = useTitleDate(drafted, datePickedAtOpen);
  const { draft, draftRef, clock } = state;
  const blank = !draft.title.trim();

  function add() {
    addedRef.current = true;
    const sent = draftRef.current;
    const restore = { ...EMPTY_DRAFT, ...toStored(sent, true) };
    clearDraft(bucketId);
    const id = newItemId();
    const due = onComingDate(
      { deadline: sent.deadline, recurring: sent.deadline ? sent.recurring : null },
      itemsRules,
      clock.zone,
      new Date()
    );
    void (async () => {
      try {
        await queueMutation({
          type: "item.create",
          id,
          bucketId,
          title: titleToAdd(sent.title).trim(),
          deadline: due.deadline || null,
          status: stored.status ?? defaultStatus,
          recurring: due.recurring,
          properties: Object.keys(sent.properties).length > 0 ? sent.properties : null,
          reminders: sent.reminders,
          urgent: sent.urgent || undefined,
          assigneeIds: restore.assigneeIds ?? undefined,
          clock: clock.clock,
          description: sent.description.trim() || undefined,
        });
        markAdded(id);
      } catch {
        notify.error("couldn't keep the item on this device");
        const current = useDraftStore.getState().drafts[bucketId];
        if (!current || isEmptyDraft(current)) updateDraft(bucketId, restore);
      }
    })();
  }

  const exit = useEditorExit({
    rootRef,
    draftRef,
    fields,
    canSave: () => !!draftRef.current.title.trim(),
    onSave: add,
    saveOnOutsideTap: false,
    inPanel,
    onExit: (focusRow) => (addedRef.current && onAdded ? onAdded() : onExit(focusRow)),
  });

  // Something else opening in the panel closes this; what was typed stays as a draft
  const leave = useEffectEvent(() => {
    onExit(false);
    return true;
  });

  useEffect(() => {
    if (!inPanel) return;
    const guard = () => leave();
    const { setLeaveGuard } = useLayoutStore.getState();
    setLeaveGuard(guard);
    return () => {
      if (useLayoutStore.getState().leaveGuard === guard) setLeaveGuard(null);
    };
  }, [inPanel]);

  if (inPanel) {
    return (
      <PanelEditorLayout
        label="new item"
        rootRef={rootRef}
        state={state}
        exit={exit}
        focus="title"
        saveLabel="add"
        saveDisabled={blank}
        bucketId={bucketId}
        members={members}
        statuses={statuses}
        fields={fields}
        bucketReminders={bucketReminders}
        onEnter={() => exit.finish(true, true)}
      />
    );
  }

  return (
    <InlineEditorLayout
      label="new item"
      rootRef={rootRef}
      state={state}
      exit={exit}
      tick={
        <div aria-hidden className="flex items-start">
          <TickBox title="" checked={false} color={color} />
        </div>
      }
      focus="title"
      notesStartOpen={initial.description !== ""}
      saveLabel="add"
      saveDisabled={blank}
      withStatus={false}
      bucketId={bucketId}
      members={members}
      statuses={statuses}
      fields={fields}
      bucketReminders={bucketReminders}
      draggable={draggable}
      onEnter={() => exit.finish(true, true)}
    />
  );
}
