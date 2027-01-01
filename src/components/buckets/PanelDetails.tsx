import type { Dispatch, SetStateAction } from "react";
import { OptionButton } from "@/components/ui/OptionButton";
import { Reveal } from "@/components/ui/Reveal";
import { PANEL_ROWS } from "@/components/ui/constants";
import { DetailChip } from "./DetailChip";
import { PanelDetailRow } from "./PanelDetailRow";
import { buildDetails, type DetailEntry, type DetailsInput } from "./detailRegistry";
import type { DetailPanelId } from "./constants";

type PanelDetailsProps = {
  input: DetailsInput;
  panelState: readonly [DetailPanelId | null, Dispatch<SetStateAction<DetailPanelId | null>>];
  onEditorClosed: () => boolean;
};

// When it is due in a line, then everything else as rows that open in place
export function PanelDetails({ input, panelState, onEditorClosed }: PanelDetailsProps) {
  const [panel, setPanel] = panelState;
  const hasDate = input.datePart.length > 0;
  const entries = buildDetails(input).filter((entry) => entry.group === "main");
  const urgent = entries.find((entry) => entry.toggle);
  const rows = entries.filter((entry) => !entry.toggle);

  function close(entry: DetailEntry) {
    setPanel(null);
    if (onEditorClosed()) return;
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`[data-panel-row="${entry.id}"]`)?.focus()
    );
  }

  return (
    <div role="group" aria-label="item details" className="flex flex-col">
      <div className="mt-5 mb-3 flex flex-wrap items-center gap-1.5">
        {!hasDate &&
          input.quickDates?.map(({ label, pick }) => (
            <OptionButton key={label} soft aria-pressed={undefined} onClick={pick}>
              {label}
            </OptionButton>
          ))}
        {input.dateSlot}
        {urgent && (
          <DetailChip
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
      <Reveal show={hasDate && !!input.clock}>
        <div className="pb-3">{input.clock}</div>
      </Reveal>
      {rows.length > 0 && (
        <div className={PANEL_ROWS}>
          {rows.map((entry) => {
            const usable = hasDate || !entry.needsDate;
            return (
              <Reveal key={entry.id} show={usable}>
                <PanelDetailRow
                  entry={entry}
                  open={usable && panel === entry.id}
                  onToggle={() => setPanel((current) => (current === entry.id ? null : entry.id))}
                  onClose={() => close(entry)}
                />
              </Reveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
