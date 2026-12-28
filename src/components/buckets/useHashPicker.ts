import { useState, type KeyboardEvent, type RefObject, type SetStateAction } from "react";
import { firstMissingRequired, type InlineDraft } from "@heycapy/core/items/edit-draft";
import { hashOptions, hashTimeValue, stripOptions, type HashOption } from "@/lib/items/hash-token";
import { ITEM_TITLE_MAX_LENGTH } from "@heycapy/core/items/constants";
import { deadlineDate } from "@heycapy/core/time/editor";
import type { TimeValue } from "@/components/ui/TimeField";
import type { FieldDef } from "@heycapy/core/rules/schemas";
import type { DetailEntry } from "./detailRegistry";
import { DETAIL_EDITOR_FOCUSABLE, type DetailPanelId } from "./constants";
import type { HashPicker } from "./InlineTitle";

type HashPickerOptions = {
  entries: DetailEntry[];
  datePart: string;
  zone: string;
  fields: FieldDef[];
  draftRef: RefObject<InlineDraft>;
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
    if (entry.toggle) {
      entry.toggle();
      focusTitle();
      return;
    }
    setFromHash(true);
    setPanel(entry.id);
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(DETAIL_EDITOR_FOCUSABLE)?.focus()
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

  const date = datePart || deadlineDate(new Date().toISOString(), zone);
  const details = entries.filter((entry) => hasDate || !entry.needsDate);
  const hash: HashPicker = { date, details, onPick };

  // Typed through the textarea's own input event, so the title's # handling sees it like a keystroke
  function insertHash() {
    const el = titleRef.current;
    if (!el || el.value.length + 2 > ITEM_TITLE_MAX_LENGTH) return;
    el.focus({ preventScroll: true });
    const at = el.selectionStart;
    const lead = at > 0 && !/\s/.test(el.value.charAt(at - 1)) ? " " : "";
    el.setRangeText(`${lead}#`, at, el.selectionEnd, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  const strip = stripOptions(hashOptions("", { now: new Date(), date, details }), hasDate);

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
    strip,
    insertHash,
    onPick,
    panelState: [panel, changePanel] as const,
    onEditorClosed,
    onKeyDown,
    submit,
  };
}
