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
  disabled,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  start?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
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
  const [chosenAmpm, setChosenAmpm] = useState<Ampm | null>(null);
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
    setChosenAmpm(null);
    setOpen(false);
  }

  const typedHour = parseInt(typed, 10);
  // 13 to 23 and 0 already say which half of the day they are in
  const fixedAmpm = typedHour === 0 ? "am" : typedHour > 12 ? "pm" : null;
  const ampm = fixedAmpm ?? chosenAmpm ?? value.ampm;

  function applyTyped() {
    const parsed = parseTimeInput(typed);
    if (!parsed) {
      setTypedInvalid(parsed === null);
      return;
    }
    const [hours, minutes] = parsed.split(":").map(Number) as [number, number];
    pick(timeAt((fixedAmpm ? hours : toH24(hours, ampm)) * 60 + minutes));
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
              inputMode="numeric"
              onKeyDown={(e) => {
                const half = { a: "am", p: "pm" } as const;
                if (e.key === "a" || e.key === "p") setChosenAmpm(half[e.key]);
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyTyped();
                }
              }}
              placeholder="hh:mm"
              aria-label="type a time"
              className={cn(
                "placeholder:text-muted-foreground/70 font-ui min-w-0 flex-1 border-b bg-transparent py-1 text-xs outline-none",
                typedInvalid
                  ? "border-destructive text-destructive"
                  : "border-border focus:border-foreground"
              )}
            />
            {typed && (
              <>
                <Cell
                  selected={false}
                  disabled={fixedAmpm !== null}
                  onClick={() => setChosenAmpm(ampm === "am" ? "pm" : "am")}
                  className="border-border/60 justify-center border px-2"
                >
                  {ampm}
                </Cell>
                <DoneButton onClick={applyTyped} />
              </>
            )}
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
