"use client";

import type { RefObject } from "react";
import { SubmitKeyHint } from "@/components/ui/KeyHint";
import { TextButton } from "@/components/ui/TextButton";
import type { BucketMember } from "@/lib/buckets/members";
import type { FieldDef, StatusDef } from "@heycapy/core/rules/schemas";
import type { OpenFocus } from "./constants";
import { InlineNotes } from "./InlineNotes";
import { InlineTitle } from "./InlineTitle";
import { PanelDetails } from "./PanelDetails";
import { PanelFields } from "./PanelFields";
import { useEditorDetails } from "./useEditorDetails";
import type { useEditorExit } from "./useEditorExit";
import type { InlineDraftState } from "./useInlineDraft";

type PanelEditorLayoutProps = {
  label: "edit item" | "new item";
  rootRef: RefObject<HTMLDivElement | null>;
  state: InlineDraftState;
  exit: ReturnType<typeof useEditorExit>;
  focus: OpenFocus;
  saveLabel: "save" | "add";
  saveDisabled?: boolean;
  bucketId: number;
  members: BucketMember[];
  statuses: StatusDef[];
  fields: FieldDef[];
  bucketReminders: number[];
  onEnter: () => void;
  onDelete?: () => void;
};

// The whole of an item in the side panel, for adding one and for changing one
export function PanelEditorLayout({
  label,
  rootRef,
  state,
  exit,
  focus,
  saveLabel,
  saveDisabled,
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
    saveDisabled,
    // The tick box is beside it in the list
    withStatus: false,
    bucketId,
    members,
    statuses,
    fields,
    bucketReminders,
    onEnter,
  });
  const [picked] = picker.panelState;
  const fieldChips = detailsInput.fieldChips ?? [];

  return (
    <div
      ref={rootRef}
      data-inline-edit
      data-handles-escape
      role="group"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (!picker.onKeyDown(e)) exit.onKeyDown(e);
      }}
      onClick={() => requestAnimationFrame(exit.keepFocus)}
      className="flex flex-1 flex-col outline-none"
    >
      <InlineTitle
        large
        placeholder="what needs doing?"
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
      {fieldChips.length > 0 && (
        <PanelFields
          fields={fieldChips}
          picked={picked}
          onChange={state.setProperty}
          onClear={state.clearProperty}
          onEnter={() => {
            if (!picker.onEditorClosed()) submit();
          }}
        />
      )}
      <div className="bg-card border-border sticky bottom-0 -mx-5.5 mt-auto flex items-center gap-2 border-t px-5.5 py-3">
        {onDelete && (
          <TextButton variant="destructive" aria-label="delete" onClick={onDelete}>
            delete
          </TextButton>
        )}
        <SubmitKeyHint form className="ml-auto" />
        <TextButton
          variant="ghost"
          aria-label="cancel"
          className="ml-auto"
          onClick={() => exit.finish(false, true)}
        >
          cancel
        </TextButton>
        <TextButton
          variant="primary"
          aria-label={saveLabel}
          disabled={saveDisabled}
          onClick={submit}
        >
          {saveLabel}
        </TextButton>
      </div>
    </div>
  );
}
