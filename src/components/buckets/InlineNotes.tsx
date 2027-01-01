import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { ITEM_DESCRIPTION_MAX_LENGTH } from "@heycapy/core/items/constants";

const COUNTER_FROM = Math.floor(ITEM_DESCRIPTION_MAX_LENGTH * 0.9);

type InlineNotesProps = {
  value: string;
  large?: boolean;
  autoFocus: boolean;
  onChange: (value: string) => void;
};

export function InlineNotes({ value, large = false, autoFocus, onChange }: InlineNotesProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !autoFocus) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, [autoFocus]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        maxLength={ITEM_DESCRIPTION_MAX_LENGTH}
        placeholder={large ? "add notes" : "notes"}
        aria-label="notes"
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "text-muted-foreground font-ui placeholder:text-muted-foreground/50 block w-full resize-none bg-transparent p-0 outline-none",
          large
            ? "placeholder:text-muted-foreground mt-3 max-h-[14lh] text-sm leading-6"
            : "mt-1.5 max-h-[6lh] text-base leading-5 sm:text-xs"
        )}
      />
      {value.length >= COUNTER_FROM && (
        <span className="text-muted-foreground font-ui text-2xs block text-right">
          {value.length}/{ITEM_DESCRIPTION_MAX_LENGTH}
        </span>
      )}
    </>
  );
}
