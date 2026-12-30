import { useEffect, useRef, useState } from "react";
import { OptionButton } from "@/components/ui/OptionButton";
import { Toggle } from "@/components/ui/Toggle";
import { MONDAY_FIRST, WEEKDAY_NAMES, WORK_WEEK } from "@heycapy/core/time/constants";
import { toggleRepeatDay } from "@heycapy/core/items/repeat";
import { monthDays, onMonthDay } from "@heycapy/core/items/repeat-choices";
import { describeRepeat } from "@heycapy/core/items/repeat-label";
import { dayNumber } from "@heycapy/core/time/day";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { LABEL, MUTED } from "@/components/layout/settings-constants";
import { smoothScroll } from "@/lib/motion";
import { CUSTOM_REPEAT, RECURRING_FREQUENCIES } from "@heycapy/core/items/constants";

type RecurringPickerProps = {
  recurring: RecurringConfig | null | undefined;
  // The due date, "YYYY-MM-DD"
  day: string;
  disabled?: boolean;
  onChange: (v: RecurringConfig | null) => void;
};

export function RecurringPicker({ recurring, day, disabled, onChange }: RecurringPickerProps) {
  const [intervalStr, setIntervalStr] = useState(String(recurring?.interval ?? 1));
  const rootRef = useRef<HTMLDivElement>(null);
  const turnedOn = useRef(false);

  useEffect(() => {
    if (!turnedOn.current || !recurring?.enabled) return;
    turnedOn.current = false;
    rootRef.current?.scrollIntoView({ block: "nearest", behavior: smoothScroll() });
  }, [recurring?.enabled]);

  function toggle(on: boolean) {
    if (on === !!recurring?.enabled) return;
    turnedOn.current = on;
    onChange(on ? CUSTOM_REPEAT : null);
  }

  return (
    <div ref={rootRef} className="flex scroll-mb-4 flex-col gap-2">
      <div className="flex items-center gap-3">
        <label className={LABEL}>↺ repeats</label>
        <Toggle
          label="repeats"
          value={!!recurring?.enabled}
          onChange={toggle}
          disabled={disabled}
        />
      </div>

      {recurring?.enabled && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground font-ui text-xs">every</span>
            <input
              type="text"
              inputMode="numeric"
              value={intervalStr}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^0-9]/g, "");
                setIntervalStr(raw);
                const val = parseInt(raw, 10);
                if (Number.isFinite(val) && val > 0) {
                  onChange({ ...recurring, interval: val });
                }
              }}
              onBlur={() => {
                const val = parseInt(intervalStr, 10);
                if (!Number.isFinite(val) || val < 1) {
                  setIntervalStr(String(recurring.interval));
                }
              }}
              disabled={disabled}
              className="border-border font-ui w-10 border-b bg-transparent py-0.5 text-center text-xs outline-none disabled:opacity-50"
            />
            <div className="flex flex-wrap gap-1">
              {RECURRING_FREQUENCIES.map((f) => (
                <OptionButton
                  soft
                  key={f.value}
                  active={recurring.frequency === f.value}
                  onClick={() =>
                    onChange({
                      ...recurring,
                      frequency: f.value,
                      weekdays: undefined,
                      anchorDay: undefined,
                    })
                  }
                  disabled={disabled}
                >
                  {f.label}
                </OptionButton>
              ))}
            </div>
          </div>
          {recurring.frequency === "weekly" && (
            <div className="flex flex-wrap items-center gap-1">
              <span className={`${MUTED} pr-1`}>on</span>
              {MONDAY_FIRST.map((weekday) => (
                <OptionButton
                  soft
                  key={weekday}
                  active={recurring.weekdays?.includes(weekday) ?? false}
                  onClick={() => onChange(toggleRepeatDay(recurring, weekday))}
                  disabled={disabled}
                >
                  {WEEKDAY_NAMES[weekday]}
                </OptionButton>
              ))}
              <OptionButton
                soft
                onClick={() => onChange({ ...recurring, weekdays: WORK_WEEK })}
                disabled={disabled}
              >
                weekdays
              </OptionButton>
            </div>
          )}
          {recurring.frequency === "monthly" && (
            <div className="flex flex-wrap items-center gap-1">
              <span className={`${MUTED} pr-1`}>on</span>
              {monthDays(day, recurring).map(({ date, label }) => (
                <OptionButton
                  soft
                  key={date}
                  active={date === (recurring.anchorDay ?? dayNumber(day))}
                  onClick={() => onChange(onMonthDay(recurring, date))}
                  disabled={disabled}
                >
                  {label}
                </OptionButton>
              ))}
            </div>
          )}
          <p className={MUTED}>
            ↺ {describeRepeat(recurring)}
            {recurring.frequency === "weekly" && !recurring.weekdays && " · on the deadline's day"}
          </p>
        </div>
      )}
    </div>
  );
}
