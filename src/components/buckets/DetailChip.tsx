"use client";

import { OptionButton } from "@/components/ui/OptionButton";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { useId, useRef, type Ref } from "react";
import { Tooltip } from "@/components/ui/Tooltip";

type DetailChipProps = {
  name: string;
  label: string;
  prefix?: string;
  required?: boolean;
  set: boolean;
  open: boolean;
  // Only for a chip that goes on and off itself
  pressed?: boolean;
  icon?: IconName;
  dot?: string;
  hint?: string;
  invalid?: boolean;
  fieldKey?: string;
  plain?: boolean;
  ref?: Ref<HTMLButtonElement>;
  onClick: () => void;
  onClear?: () => void;
};

export function DetailChip({
  name,
  label,
  prefix,
  required,
  set,
  open,
  pressed,
  icon,
  dot,
  hint,
  invalid,
  fieldKey,
  plain = false,
  ref,
  onClick,
  onClear,
}: DetailChipProps) {
  const hintId = useId();
  const ownRef = useRef<HTMLButtonElement>(null);
  const chip = (
    <Tooltip text={hint} className="max-w-full">
      <OptionButton
        ref={(el) => {
          ownRef.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        data-field-key={fieldKey}
        active={open}
        pill
        plain={plain}
        aria-pressed={pressed}
        aria-expanded={pressed === undefined ? open : undefined}
        aria-label={set && pressed === undefined ? `${name}: ${label}` : name}
        onClick={onClick}
        aria-describedby={hint ? hintId : undefined}
        className={cn(
          "inline-flex max-w-full items-center",
          plain ? "gap-2" : "gap-1.5",
          set && !open && (plain ? "text-primary hover:text-primary" : "text-foreground"),
          pressed && !plain && "border-primary/40 bg-primary/10 text-primary hover:text-primary",
          invalid && "border-destructive text-destructive",
          hint && !open && "opacity-50"
        )}
      >
        {dot ? (
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: dot }}
          />
        ) : (
          icon && <Icon name={icon} className="shrink-0" />
        )}
        {prefix && (
          <span className={cn("shrink-0", !open && "text-muted-foreground")}>{prefix}</span>
        )}
        <span className="truncate">{label}</span>
        {required && (
          <span aria-hidden className="text-destructive -ml-0.5 shrink-0 after:content-['*']" />
        )}
        {hint && (
          <span id={hintId} hidden>
            {hint}
          </span>
        )}
      </OptionButton>
    </Tooltip>
  );
  return (
    <span className="inline-flex max-w-full items-center gap-0.5">
      {chip}
      {onClear && set && (
        <OptionButton
          pill
          aria-pressed={undefined}
          aria-label={`remove ${name}`}
          onClick={() => {
            onClear();
            ownRef.current?.focus();
          }}
        >
          <Icon name="close" />
        </OptionButton>
      )}
    </span>
  );
}
