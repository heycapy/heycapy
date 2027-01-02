import { Icon } from "@/components/ui/Icon";
import { useCallback, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { formatTypedTime, nextSlot, parseTimeInput, quickTimes, timeSlots } from "@/lib/time-input";
import { browserTimezone, toH12, toH24 } from "@heycapy/core/time/editor";
import { toLocal } from "@heycapy/core/time/zoned";
import { TIME_PANEL } from "./constants";
import { DoneButton } from "./DoneButton";
import { OptionButton } from "./OptionButton";
import { usePopover } from "./usePopover";

export type Ampm = "am" | "pm";

export type TimeValue = { hour: string; min: string; ampm: Ampm };

export function timeLabel({ hour, min, ampm }: TimeValue): string {
  if (!hour) return "all day";
  return min === "00" ? `${hour} ${ampm}` : `${hour}:${min} ${ampm}`;
}

function timeAt(minutes: number): TimeValue {
  return { ...toH12(Math.floor(minutes / 60)), min: String(minutes % 60).padStart(2, "0") };
}

function minutesOf({ hour, min, ampm }: TimeValue): number | null {
  return hour ? toH24(Number(hour), ampm) * 60 + Number(min) : null;
}

type TimeFieldProps = {
  value: TimeValue;
  onChange: (value: TimeValue) => void;
  disabled?: boolean;
  allowAllDay?: boolean;
  // the clock "now" is read on
  timezone?: string;
};

function Cell({
  selected,
  onClick,
  children,
  start,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  start?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      data-start={start || undefined}
      className={cn(
        "rounded-control font-ui flex h-8 shrink-0 items-center text-xs transition-colors",
        selected ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
        className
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
  timezone = browserTimezone(),
}: TimeFieldProps) {
  const { open, setOpen, toggle, pos, positioning, portalTarget, triggerRef, popoverRef } =
    usePopover(TIME_PANEL);
  const [typed, setTyped] = useState("");
  const [typedInvalid, setTypedInvalid] = useState(false);
  const allDay = !value.hour;
  const display = timeLabel(value);
  const selected = minutesOf(value);
  const clock = toLocal(new Date(), timezone);
  const now = clock.hour * 60 + clock.minute;
  const startAt = selected ?? nextSlot(now);

  // opens with the chosen time, or the next one from now, two rows down
  const scrollToStart = useCallback((list: HTMLDivElement | null) => {
    const row = list?.querySelector<HTMLElement>("[data-start]");
    if (list && row) list.scrollTop = row.offsetTop - row.offsetHeight * 2;
  }, []);

  function pick(next: TimeValue) {
    onChange(next);
    setTyped("");
    setTypedInvalid(false);
    setOpen(false);
  }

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
    pick({
      hour: String(h24 % 12 === 0 ? 12 : h24 % 12),
      min: String(m).padStart(2, "0"),
      ampm: keepMeridiem ? value.ampm : h24 >= 12 ? "pm" : "am",
    });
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
          style={{ top: pos.top, left: pos.left, width: TIME_PANEL.width }}
          className={cn(
            positioning,
            "border-border bg-card rounded-panel border-frame shadow-raised z-[65] flex flex-col gap-2.5 p-3 select-none"
          )}
        >
          <div className="flex h-8 items-center gap-2">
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
              placeholder="type: 937p"
              aria-label="type a time"
              className={cn(
                "placeholder:text-muted-foreground/70 font-ui min-w-0 flex-1 border-b bg-transparent py-1 text-xs outline-none",
                typedInvalid
                  ? "border-destructive text-destructive"
                  : "border-border focus:border-foreground"
              )}
            />
            {typed.trim() && <DoneButton onClick={applyTyped} />}
            {allowAllDay && (
              <Cell
                selected={allDay}
                onClick={() => pick({ ...value, hour: "" })}
                className="px-2.5"
              >
                all day
              </Cell>
            )}
          </div>
          <div role="group" aria-label="quick times" className="grid grid-cols-3 gap-1">
            {quickTimes(now).map((minutes) => (
              <Cell
                key={minutes}
                selected={minutes === selected}
                onClick={() => pick(timeAt(minutes))}
                className="border-border/60 justify-center border"
              >
                {timeLabel(timeAt(minutes))}
              </Cell>
            ))}
          </div>
          <div
            ref={scrollToStart}
            role="group"
            aria-label="times"
            className="border-border relative flex h-56 flex-col overflow-y-auto overscroll-contain border-t pt-1"
          >
            {timeSlots(selected).map((minutes) => (
              <Cell
                key={minutes}
                selected={minutes === selected}
                start={minutes === startAt}
                onClick={() => pick(timeAt(minutes))}
                className="px-2.5"
              >
                {timeLabel(timeAt(minutes))}
              </Cell>
            ))}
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
        aria-pressed={undefined}
        aria-expanded={open}
        onClick={() => !disabled && toggle()}
        disabled={disabled}
        aria-label={`time: ${display}`}
        className={cn("inline-flex items-center", "gap-1.5", !allDay && !open && "text-foreground")}
      >
        <Icon name="clock" className="shrink-0" />
        <span>{display}</span>
      </OptionButton>
      {portalTarget && createPortal(panel, portalTarget)}
    </div>
  );
}
