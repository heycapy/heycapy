import { useId } from "react";
import { Icon } from "@/components/ui/Icon";
import { TextButton } from "@/components/ui/TextButton";
import { cn } from "@/lib/utils";
import { PANEL_ROW } from "@/components/ui/constants";
import { NEEDS_DATE, UNSET_DETAIL } from "./constants";
import type { DetailEntry } from "./detailRegistry";

type PanelDetailRowProps = {
  entry: DetailEntry;
  locked: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
};

export function PanelDetailRow({ entry, locked, open, onToggle, onClose }: PanelDetailRowProps) {
  const hintId = useId();
  const value = locked ? NEEDS_DATE : entry.set ? entry.label : UNSET_DETAIL[entry.id];
  return (
    <div>
      <button
        type="button"
        data-panel-row={entry.id}
        data-field-key={entry.fieldKey}
        aria-label={entry.set ? `${entry.name}: ${entry.label}` : entry.name}
        aria-expanded={open}
        aria-disabled={locked || undefined}
        aria-describedby={locked ? hintId : undefined}
        onClick={() => !locked && onToggle()}
        className={cn(PANEL_ROW, locked && "cursor-default")}
      >
        {entry.icon && <Icon name={entry.icon} className="text-muted-foreground shrink-0" />}
        <span className={cn("shrink-0", entry.invalid && "text-destructive")}>
          {entry.name}
          {entry.required && (
            <span aria-hidden className="text-destructive ml-0.5 after:content-['*']" />
          )}
        </span>
        <span
          id={hintId}
          className={cn(
            "text-muted-foreground min-w-0 flex-1 truncate text-right",
            locked && "opacity-60"
          )}
        >
          {value}
        </span>
        <Icon
          name="chevron-right"
          className={cn(
            "text-muted-foreground shrink-0 transition-transform",
            open && "rotate-90",
            locked && "opacity-0"
          )}
        />
      </button>
      {open && entry.editor && (
        <div
          data-detail-editor
          // The row above already says what this is and what it is set to
          className="flex flex-col gap-3 pt-1 pb-4 [&_[data-editor-title]]:hidden"
        >
          {entry.editor(onClose)}
          {entry.fieldKey && entry.clear && (
            <TextButton
              aria-label={`remove ${entry.name}`}
              className="self-start"
              onClick={() => {
                entry.clear?.();
                onClose();
              }}
            >
              remove
            </TextButton>
          )}
        </div>
      )}
    </div>
  );
}
