import { useState, type KeyboardEvent, type RefObject, type SetStateAction } from "react";
import { firstMissingRequired, type InlineDraft } from "@/lib/items/edit-draft";
import { hashTimeValue, type HashOption } from "@/lib/items/hash-token";
import { deadlineDate } from "@/lib/time";
import type { TimeValue } from "@/components/ui/TimeField";
import type { FieldDef } from "@/types/rules";
import type { DetailEntry } from "./detailRegistry";
import { DETAIL_EDITOR_FOCUSABLE, type DetailPanelId } from "./constants";
import type { HashPicker } from "./InlineTitle";

type HashPickerOptions = {
  entries: DetailEntry[];
  datePart: string;
  zone: string;
  fields: FieldDef[];
  draftRef: RefObject<InlineDraft>;
  rootRef: RefObject<HTMLDivElement | null>;
  titleRef: RefObject<HTMLTextAreaElement | null>;
  pickDay: (date: string) => void;
  pickClock: (time: TimeValue) => void;
};

// The # picker under the title and the detail editor it opens, which hands the cursor back to the title
export function useHashPicker({
  entries,
  datePart,
  zone,
  fields,
  draftRef,
  rootRef,
  titleRef,
  pickDay,
  pickClock,
}: HashPickerOptions) {
  const [panel, setPanel] = useState<DetailPanelId | null>(null);
  const [fromHash, setFromHash] = useState(false);
  const hasDate = datePart.length > 0;

  function focusTitle() {
    titleRef.current?.focus({ preventScroll: true });
  }

  function openDetail(id: string) {
    const entry = entries.find((candidate) => candidate.id === id);
    if (!entry) return;
    setFromHash(true);
    setPanel(entry.id);
    requestAnimationFrame(() =>
      rootRef.current?.querySelector<HTMLElement>(DETAIL_EDITOR_FOCUSABLE)?.focus()
    );
  }

  function onPick(option: HashOption) {
    if (option.kind === "when") {
      pickDay(option.date);
    } else if (option.kind === "time") {
      if (!hasDate) pickDay(deadlineDate(new Date().toISOString(), zone));
      pickClock(hashTimeValue(option.time));
    } else {
      openDetail(option.id);
    }
  }

  const hash: HashPicker = {
    date: datePart || deadlineDate(new Date().toISOString(), zone),
    details: entries.filter((entry) => hasDate || !entry.needsDate),
    onPick,
  };

  function changePanel(next: SetStateAction<DetailPanelId | null>) {
    setFromHash(false);
    setPanel(next);
  }

  // Called when an editor closes itself; true when the cursor went back to the title
  function onEditorClosed(): boolean {
    if (!fromHash) return false;
    setFromHash(false);
    focusTitle();
    return true;
  }

  function onKeyDown(e: KeyboardEvent): boolean {
    if (e.key !== "Escape" || !fromHash || panel === null || e.nativeEvent.isComposing) {
      return false;
    }
    e.preventDefault();
    e.stopPropagation();
    setFromHash(false);
    setPanel(null);
    focusTitle();
    return true;
  }

  // A required field still empty opens its editor instead of leaving a mark to hunt for
  function submit(onEnter: () => void, blocked: boolean) {
    const missing = firstMissingRequired(fields, draftRef.current.properties);
    onEnter();
    if (missing && !blocked) openDetail(`field:${missing.key}`);
  }

  return {
    hash,
    panelState: [panel, changePanel] as const,
    onEditorClosed,
    onKeyDown,
    submit,
  };
}
