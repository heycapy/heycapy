import type { KeyboardEvent } from "react";
import { TextButton } from "@/components/ui/TextButton";
import { PANEL_ROWS } from "@/components/ui/constants";
import { cn } from "@/lib/utils";
import { BESIDE_LABEL_FIELD_TYPES, type DetailPanelId } from "./constants";
import type { FieldChip } from "./detailRegistry";
import { FieldInput } from "./ItemFieldsForm";

type PanelFieldsProps = {
  fields: FieldChip[];
  picked: DetailPanelId | null;
  onChange: (key: string, value: unknown) => void;
  onClear: (key: string) => void;
  onEnter: () => void;
};

// The bucket's own fields, typed straight into: there is room to show every one
export function PanelFields({ fields, picked, onChange, onClear, onEnter }: PanelFieldsProps) {
  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== "Enter" || e.metaKey || e.ctrlKey || e.nativeEvent.isComposing) return;
    if (!(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    onEnter();
  }

  return (
    <div role="group" aria-label="item fields" className={PANEL_ROWS} onKeyDown={onKeyDown}>
      {fields.map((chip) => {
        const beside = BESIDE_LABEL_FIELD_TYPES.includes(chip.field.type);
        return (
          <div
            key={chip.key}
            role="group"
            aria-label={chip.name}
            data-field-key={chip.key}
            data-detail-editor={picked === `field:${chip.key}` || undefined}
            className={cn(
              "font-ui flex min-h-12 text-sm",
              beside ? "items-center gap-3" : "flex-col gap-2 py-3"
            )}
          >
            <span className={cn("shrink-0", chip.invalid && "text-destructive")}>
              {chip.name}
              {chip.required && (
                <span aria-hidden className="text-destructive ml-0.5 after:content-['*']" />
              )}
              {chip.invalid && " is required"}
            </span>
            <div
              className={cn(
                "min-w-0 flex-1",
                beside && "[&_input]:border-transparent [&_input]:text-right [&_input]:text-sm",
                // the currency sign stays with its number
                chip.field.type === "currency" &&
                  "[&_input]:field-sizing-content [&_input]:w-auto [&_input]:min-w-16 [&_input]:flex-none [&>div>div]:justify-end"
              )}
            >
              <FieldInput
                field={chip.field}
                value={chip.value}
                onChange={(value) => onChange(chip.key, value)}
              />
              {chip.field.type === "boolean" && chip.set && (
                <TextButton aria-label={`remove ${chip.name}`} onClick={() => onClear(chip.key)}>
                  remove
                </TextButton>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
