import type { Dispatch, SetStateAction } from "react";
import { DetailChip } from "./DetailChip";
import { PanelDetailRow } from "./PanelDetailRow";
import { buildDetails, type DetailEntry, type DetailsInput } from "./detailRegistry";
import { PANEL_ROWS } from "@/components/ui/constants";
import type { DetailPanelId } from "./constants";

type PanelDetailsProps = {
  input: DetailsInput;
  panelState: readonly [DetailPanelId | null, Dispatch<SetStateAction<DetailPanelId | null>>];
  onEditorClosed: () => boolean;
};

// Date, time and urgent in a line, and everything else as rows that open in place
export function PanelDetails({ input, panelState, onEditorClosed }: PanelDetailsProps) {
  const [panel, setPanel] = panelState;
  const hasDate = input.datePart.length > 0;
  const entries = buildDetails(input);
  const urgent = entries.find((entry) => entry.toggle);

  function close(entry: DetailEntry) {
    setPanel(null);
    if (onEditorClosed()) return;
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`[data-panel-row="${entry.id}"]`)?.focus()
    );
  }

  const rows = (group: DetailEntry["group"]) =>
    entries
      .filter((entry) => entry.group === group && !entry.toggle)
      .map((entry) => (
        <PanelDetailRow
          key={entry.id}
          entry={entry}
          locked={entry.needsDate && !hasDate}
          open={panel === entry.id && (hasDate || !entry.needsDate)}
          onToggle={() => setPanel((current) => (current === entry.id ? null : entry.id))}
          onClose={() => close(entry)}
        />
      ));
  const fields = rows("fields");

  return (
    <>
      <div role="group" aria-label="item details">
        <div className="mt-3 mb-4 flex flex-wrap items-center gap-x-5">
          {input.dateSlot}
          {urgent && (
            <DetailChip
              plain
              name={urgent.name}
              label={urgent.label}
              icon={urgent.icon}
              set={urgent.set}
              open={false}
              pressed={urgent.set}
              onClick={() => urgent.toggle?.()}
            />
          )}
        </div>
        {hasDate && input.clock && <div className="-mt-2 mb-4">{input.clock}</div>}
        <div className={PANEL_ROWS}>{rows("main")}</div>
      </div>
      {fields.length > 0 && (
        <div role="group" aria-label="item fields" className={PANEL_ROWS}>
          {fields}
        </div>
      )}
    </>
  );
}
