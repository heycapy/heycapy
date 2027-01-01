import { Icon } from "@/components/ui/Icon";
import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { formatTypedTime, parseTimeInput } from "@/lib/time-input";
import { DoneButton } from "./DoneButton";
import { OptionButton } from "./OptionButton";
import { usePopover } from "./usePopover";

export type Ampm = "am" | "pm";

const HOURS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const QUARTERS = ["00", "15", "30", "45"];
const PANEL = { width: 252, height: 272 };
const LABEL = "text-muted-foreground font-ui text-2xs";

export type TimeValue = { hour: string; min: string; ampm: Ampm };

export function timeLabel({ hour, min, ampm }: TimeValue): string {
  if (!hour) return "all day";
  return min === "00" ? `${hour} ${ampm}` : `${hour}:${min} ${ampm}`;
}

type TimeFieldProps = {
  value: TimeValue;
  onChange: (value: TimeValue) => void;
  disabled?: boolean;
  allowAllDay?: boolean;
  plain?: boolean;
};

function Cell({
  selected,
  onClick,
  children,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={label}
      className={cn(
        "rounded-control font-ui flex h-8 items-center justify-center text-xs transition-colors",
        selected ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"
      )}
    >
      {children}
    </button>
  );
}

export function TimeField({
  value,
  onChange,
  disabled,
  allowAllDay = false,
  plain = false,
}: TimeFieldProps) {
  const { hour, min, ampm } = value;
  const { open, setOpen, toggle, pos, positioning, portalTarget, triggerRef, popoverRef } =
    usePopover(PANEL);
  const [typed, setTyped] = useState("");
  const [typedInvalid, setTypedInvalid] = useState(false);
  const minutes = QUARTERS.includes(min) ? QUARTERS : [...QUARTERS, min].sort();
  const allDay = !hour;
  const display = timeLabel(value);

  function applyTyped() {
    const parsed = parseTimeInput(typed);
    if (!parsed) {
      setTypedInvalid(parsed === null);
      return;
    }
    const [h24, m] = parsed.split(":").map(Number) as [number, number];
    const typedHour = parseInt(typed, 10);
    // "4:30" with no am/pm keeps whichever is selected, 13–23 and 0 are read as 24-hour times
    const keepMeridiem = !/[ap]/i.test(typed) && typedHour >= 1 && typedHour <= 12;
    onChange({
      hour: String(h24 % 12 === 0 ? 12 : h24 % 12),
      min: String(m).padStart(2, "0"),
      ampm: keepMeridiem ? ampm : h24 >= 12 ? "pm" : "am",
    });
    setTyped("");
    setTypedInvalid(false);
    setOpen(false);
  }

  const panel = (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={popoverRef}
          data-popover
          role="dialog"
          aria-label="pick a time"
          initial={{ opacity: 0, y: -4, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.97 }}
          transition={{ duration: 0.12 }}
          style={{ top: pos.top, left: pos.left, width: PANEL.width }}
          className={cn(
            positioning,
            "border-border bg-card rounded-panel border-frame shadow-raised z-[65] flex flex-col gap-2.5 p-3 select-none"
          )}
        >
          <div role="group" aria-label="hour" className="flex flex-col gap-1">
            <span className={LABEL}>hour</span>
            <div className="grid grid-cols-6 gap-0.5">
              {HOURS.map((h) => (
                <Cell key={h} selected={h === hour} onClick={() => onChange({ ...value, hour: h })}>
                  {h}
                </Cell>
              ))}
            </div>
          </div>
          <div role="group" aria-label="minute" className="flex flex-col gap-1">
            <span className={LABEL}>minute</span>
            <div
              className="grid gap-0.5"
              style={{ gridTemplateColumns: `repeat(${minutes.length}, 1fr)` }}
            >
              {minutes.map((m) => (
                <Cell
                  key={m}
                  selected={!allDay && m === min}
                  onClick={() => onChange({ ...value, min: m, hour: hour || "9" })}
                  label={`:${m}`}
                >
                  :{m}
                </Cell>
              ))}
            </div>
          </div>
          <div className={cn("grid gap-0.5", allowAllDay ? "grid-cols-3" : "grid-cols-2")}>
            {(["am", "pm"] as const).map((a) => (
              <Cell
                key={a}
                selected={!allDay && a === ampm}
                onClick={() => onChange({ ...value, ampm: a, hour: hour || "9" })}
              >
                {a}
              </Cell>
            ))}
            {allowAllDay && (
              <Cell
                selected={allDay}
                onClick={() => {
                  onChange({ ...value, hour: "" });
                  setOpen(false);
                }}
              >
                all day
              </Cell>
            )}
          </div>
          <div className="border-border flex items-center gap-2 border-t pt-2.5">
            <input
              value={typed}
              onChange={(e) => {
                const next = e.target.value;
                // Deleting is left alone, so a backspace never gets refilled
                setTyped(next.length < typed.length ? next : formatTypedTime(next));
                setTypedInvalid(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyTyped();
                }
              }}
              placeholder="or type: 937p"
              aria-label="type a time"
              className={cn(
                "placeholder:text-muted-foreground/70 font-ui min-w-0 flex-1 border-b bg-transparent py-1 text-xs outline-none",
                typedInvalid
                  ? "border-destructive text-destructive"
                  : "border-border focus:border-foreground"
              )}
            />
            <DoneButton onClick={() => (typed.trim() ? applyTyped() : setOpen(false))} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="shrink-0">
      <OptionButton
        ref={triggerRef}
        active={open}
        pill
        plain={plain}
        aria-pressed={undefined}
        aria-expanded={open}
        onClick={() => !disabled && toggle()}
        disabled={disabled}
        aria-label={`time: ${display}`}
        className={cn(
          "inline-flex items-center",
          plain ? "gap-2" : "gap-1.5",
          !allDay && !open && (plain ? "text-primary hover:text-primary" : "text-foreground")
        )}
      >
        <Icon name="clock" className="shrink-0" />
        <span>{display}</span>
      </OptionButton>
      {portalTarget && createPortal(panel, portalTarget)}
    </div>
  );
}
