"use client";

import { useEffect, type ReactNode, type RefObject } from "react";
import { motion } from "framer-motion";
import { MOBILE_MEDIA_QUERY } from "@/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useLookParts } from "@/components/looks/LookProvider";
import { DoneButton } from "@/components/ui/DoneButton";
import { SubmitKeyHint } from "@/components/ui/KeyHint";
import { TextButton } from "@/components/ui/TextButton";
import { IconButton } from "@/components/ui/IconButton";
import type { BucketMember } from "@/lib/buckets/members";
import { useLayoutStore } from "@/store/layout";
import type { FieldDef, StatusDef } from "@heycapy/core/rules/schemas";
import { cn } from "@/lib/utils";
import { InlineNotes } from "./InlineNotes";
import { InlineTitle } from "./InlineTitle";
import { DetailStrip } from "./DetailStrip";
import { ItemDetails } from "./ItemDetails";
import { INLINE_EDIT_SECONDS, type OpenFocus } from "./constants";
import { useEditorDetails } from "./useEditorDetails";
import type { InlineDraftState } from "./useInlineDraft";
import type { useEditorExit } from "./useEditorExit";

type InlineEditorLayoutProps = {
  label: "edit item" | "new item";
  rootRef: RefObject<HTMLDivElement | null>;
  state: InlineDraftState;
  exit: ReturnType<typeof useEditorExit>;
  tick: ReactNode;
  focus: OpenFocus;
  notesStartOpen: boolean;
  saveLabel: "save" | "add";
  saveDisabled?: boolean;
  withStatus: boolean;
  bucketId: number;
  members: BucketMember[];
  statuses: StatusDef[];
  fields: FieldDef[];
  bucketReminders: number[];
  draggable: boolean;
  onEnter: () => void;
};

export function InlineEditorLayout({
  label,
  rootRef,
  state,
  exit,
  tick,
  focus,
  notesStartOpen,
  saveLabel,
  saveDisabled,
  withStatus,
  bucketId,
  members,
  statuses,
  fields,
  bucketReminders,
  draggable,
  onEnter,
}: InlineEditorLayoutProps) {
  const roundTick = useLookParts().tickBox === "round";
  const phone = useMediaQuery(MOBILE_MEDIA_QUERY);
  const { draft, draftRef, update } = state;
  const editorOpened = useLayoutStore((s) => s.editorOpened);
  const editorClosed = useLayoutStore((s) => s.editorClosed);

  useEffect(() => {
    editorOpened();
    return editorClosed;
  }, [editorOpened, editorClosed]);

  const { detailsInput, picker, mention, titleRef, submit } = useEditorDetails({
    state,
    exit,
    saveDisabled,
    withStatus,
    bucketId,
    members,
    statuses,
    fields,
    bucketReminders,
    onEnter,
  });
  const notes = (
    <InlineNotes
      value={draft.description}
      autoFocus={focus === "notes"}
      onChange={(description) => update({ ...draft, description })}
    />
  );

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
      className="bg-muted/20 hand-left:flex-row-reverse flex items-stretch gap-0 px-3 outline-none"
    >
      {draggable && (
        <IconButton
          icon="grip"
          disabled
          tabIndex={-1}
          aria-label="drag to reorder"
          className="hand-left:pr-0 hand-left:pl-2.5 invisible flex items-center justify-center pr-2.5"
        />
      )}
      {tick}
      <div className={cn("min-w-0 flex-1", roundTick ? "pt-3" : "pt-2.5")}>
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <InlineTitle
              value={draft.title}
              autoFocus={focus === "title"}
              inputRef={titleRef}
              mention={mention}
              hash={picker.hash}
              onChange={(title) => update({ ...draftRef.current, title })}
              onEnter={submit}
            />
          </div>
          <div className="-mt-1 -mr-0.5 flex items-center gap-1">
            <div className="hidden items-center gap-1 sm:flex">
              <SubmitKeyHint form className="ml-0" />
              <TextButton
                variant="ghost"
                aria-label="cancel"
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
            <div className="sm:hidden">
              <DoneButton
                label={saveLabel}
                icon="arrow-up"
                disabled={saveDisabled}
                onClick={submit}
              />
            </div>
          </div>
        </div>
        {notesStartOpen && notes}
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={exit.closing ? { height: 0, opacity: 0 } : { height: "auto", opacity: 1 }}
          transition={{ duration: INLINE_EDIT_SECONDS }}
          onUpdate={() => {
            if (!exit.closing) rootRef.current?.scrollIntoView({ block: "nearest" });
          }}
          onAnimationComplete={() => {
            if (exit.closing) exit.folded();
          }}
          className="-mx-1 overflow-hidden px-1"
        >
          {!notesStartOpen && notes}
          <div className="pt-2 pb-3">
            <ItemDetails
              {...detailsInput}
              panelState={picker.panelState}
              onEditorClosed={picker.onEditorClosed}
            />
          </div>
        </motion.div>
      </div>
      {phone && !exit.closing && (
        <DetailStrip
          options={picker.strip}
          onPick={picker.onPick}
          onHash={picker.hash.details.length > 0 ? picker.insertHash : undefined}
        />
      )}
    </div>
  );
}
