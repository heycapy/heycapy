"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { MOBILE_MEDIA_QUERY } from "@/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { DetailChip } from "./DetailChip";
import { EditorDrawer } from "./EditorDrawer";
import { buildDetails, type DetailEntry, type DetailsInput } from "./detailRegistry";
import { DETAIL_EDITOR as EDITOR, FIELD_LABEL, NEEDS_DATE, type DetailPanelId } from "./constants";

type ItemDetailsProps = DetailsInput & {
  panelState?: readonly [DetailPanelId | null, Dispatch<SetStateAction<DetailPanelId | null>>];
  onEditorClosed?: () => boolean;
};

export function ItemDetails(input: ItemDetailsProps) {
  const phone = useMediaQuery(MOBILE_MEDIA_QUERY);
  const own = useState<DetailPanelId | null>(null);
  const [panel, setPanel] = input.panelState ?? own;
  const hasDate = input.datePart.length > 0;
  const entries = buildDetails(input);
  const main = entries.filter((e) => e.group === "main");
  const fields = entries.filter((e) => e.group === "fields");
  const open = entries.find((e) => e.id === panel && (hasDate || !e.needsDate));

  function toggle(entry: DetailEntry) {
    if (entry.needsDate && !hasDate) return;
    setPanel((current) => (current === entry.id ? null : entry.id));
  }

  function close(entry: DetailEntry) {
    setPanel(null);
    if (input.onEditorClosed?.() || !entry.fieldKey) return;
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>(`[data-inline-edit] [data-field-key="${entry.fieldKey}"]`)
        ?.focus()
    );
  }

  function clearEntry(entry: DetailEntry) {
    if (panel === entry.id) setPanel(null);
    entry.clear?.();
  }

  const editor = open?.editor && (
    <div data-detail-editor className={EDITOR}>
      {open.editor(() => close(open))}
    </div>
  );

  function chip(entry: DetailEntry) {
    return (
      <DetailChip
        key={entry.id}
        fieldKey={entry.fieldKey}
        name={entry.name}
        label={entry.label}
        prefix={entry.prefix}
        icon={entry.icon}
        dot={entry.dot}
        required={entry.required}
        set={entry.set}
        invalid={entry.invalid}
        open={panel === entry.id}
        hint={entry.needsDate && !hasDate ? NEEDS_DATE : undefined}
        pressed={entry.toggle && entry.set}
        onClick={entry.toggle ?? (() => toggle(entry))}
        onClear={entry.clear && (() => clearEntry(entry))}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="item details" className="flex flex-wrap gap-1.5">
        {input.dateSlot}
        {main.map(chip)}
      </div>

      {hasDate && input.clock}

      {open && phone && <EditorDrawer label={open.name}>{editor}</EditorDrawer>}
      {open && !phone && open.group === "main" && editor}

      {fields.length > 0 && (
        <div className="flex flex-col gap-3 pt-1">
          <p className={FIELD_LABEL}>fields</p>
          <div role="group" aria-label="item fields" className="flex flex-wrap gap-1.5">
            {fields.map(chip)}
          </div>
          {open && !phone && open.group === "fields" && editor}
        </div>
      )}
    </div>
  );
}
