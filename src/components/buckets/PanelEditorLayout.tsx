"use client";

import type { RefObject } from "react";
import { Icon } from "@/components/ui/Icon";
import type { BucketMember } from "@/lib/buckets/members";
import type { FieldDef, StatusDef } from "@heycapy/core/rules/schemas";
import { PANEL_ROW, PANEL_ROWS } from "@/components/ui/constants";
import type { OpenFocus } from "./constants";
import { InlineNotes } from "./InlineNotes";
import { InlineTitle } from "./InlineTitle";
import { PanelDetails } from "./PanelDetails";
import { useEditorDetails } from "./useEditorDetails";
import type { useEditorExit } from "./useEditorExit";
import type { InlineDraftState } from "./useInlineDraft";

type PanelEditorLayoutProps = {
  rootRef: RefObject<HTMLDivElement | null>;
  state: InlineDraftState;
  exit: ReturnType<typeof useEditorExit>;
  focus: OpenFocus;
  bucketId: number;
  members: BucketMember[];
  statuses: StatusDef[];
  fields: FieldDef[];
  bucketReminders: number[];
  onEnter: () => void;
  onDelete: () => void;
};

export function PanelEditorLayout({
  rootRef,
  state,
  exit,
  focus,
  bucketId,
  members,
  statuses,
  fields,
  bucketReminders,
  onEnter,
  onDelete,
}: PanelEditorLayoutProps) {
  const { draft, draftRef, update } = state;
  const { detailsInput, picker, mention, titleRef, submit } = useEditorDetails({
    state,
    exit,
    // The tick box is beside it in the list
    withStatus: false,
    plain: true,
    bucketId,
    members,
    statuses,
    fields,
    bucketReminders,
    onEnter,
  });

  return (
    <div
      ref={rootRef}
      data-inline-edit
      data-handles-escape
      role="group"
      aria-label="edit item"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (!picker.onKeyDown(e)) exit.onKeyDown(e);
      }}
      onClick={() => requestAnimationFrame(exit.keepFocus)}
      className="flex flex-col outline-none"
    >
      <InlineTitle
        large
        value={draft.title}
        autoFocus={focus === "title"}
        inputRef={titleRef}
        mention={mention}
        hash={picker.hash}
        onChange={(title) => update({ ...draftRef.current, title })}
        onEnter={submit}
      />
      <InlineNotes
        large
        value={draft.description}
        autoFocus={focus === "notes"}
        onChange={(description) => update({ ...draft, description })}
      />
      <PanelDetails
        input={detailsInput}
        panelState={picker.panelState}
        onEditorClosed={picker.onEditorClosed}
      />
      <div className={PANEL_ROWS}>
        <button type="button" onClick={onDelete} className={PANEL_ROW}>
          <Icon name="trash" className="text-muted-foreground shrink-0" />
          <span className="text-destructive">delete</span>
        </button>
      </div>
    </div>
  );
}
