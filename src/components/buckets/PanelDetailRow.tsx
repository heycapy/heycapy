import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";
import { PANEL_ROW } from "@/components/ui/constants";
import { UNSET_DETAIL } from "./constants";
import type { DetailEntry } from "./detailRegistry";

type PanelDetailRowProps = {
  entry: DetailEntry;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
};

export function PanelDetailRow({ entry, open, onToggle, onClose }: PanelDetailRowProps) {
  return (
    <div>
      <button
        type="button"
        data-panel-row={entry.id}
        aria-label={entry.set ? `${entry.name}: ${entry.label}` : entry.name}
        aria-expanded={open}
        onClick={onToggle}
        className={PANEL_ROW}
      >
        {entry.icon && <Icon name={entry.icon} className="text-muted-foreground shrink-0" />}
        <span className="shrink-0">{entry.name}</span>
        <span className="text-muted-foreground min-w-0 flex-1 truncate text-right">
          {entry.set ? entry.label : UNSET_DETAIL[entry.id]}
        </span>
        <Icon
          name="chevron-right"
          className={cn(
            "text-muted-foreground shrink-0 transition-transform duration-150",
            open && "rotate-90"
          )}
        />
      </button>
      <Reveal show={open && !!entry.editor}>
        <div
          data-detail-editor
          // The row above already says what this is and what it is set to
          className="flex flex-col gap-3 pt-1 pb-4 [&_[data-editor-title]]:hidden"
        >
          {entry.editor?.(onClose)}
        </div>
      </Reveal>
    </div>
  );
}
