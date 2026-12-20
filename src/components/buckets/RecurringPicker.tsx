import { useEffect, useRef, useState } from "react";
import { DatePicker } from "@/components/ui/DatePicker";
import { OptionButton } from "@/components/ui/OptionButton";
import { Toggle } from "@/components/ui/Toggle";
import { TextButton } from "@/components/ui/TextButton";
import { WEEKDAY_NAMES, WORK_WEEK } from "@/constants";
import { describeRepeat } from "@/lib/items/repeat-label";
import { RECURRING_FREQUENCIES } from "./constants";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { LABEL, MUTED } from "@/components/layout/settings-constants";
import { smoothScroll } from "@/lib/motion";
import { LAST_DAY_OF_MONTH } from "@heycapy/core/items/constants";

const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

function toggleDay(config: RecurringConfig, day: number): RecurringConfig {
  const current = config.weekdays ?? [];
  const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day];
  return { ...config, weekdays: next.length > 0 ? next : undefined };
}

export type RecurringPickerProps = {
  recurring: RecurringConfig | null | undefined;
  deadlineDay?: number;
  initialShowEndDate?: boolean;
  disabled?: boolean;
  onChange: (v: RecurringConfig | null) => void;
};

export function RecurringPicker({
  recurring,
  deadlineDay,
  initialShowEndDate = false,
  disabled,
  onChange,
}: RecurringPickerProps) {
  const [showEndDate, setShowEndDate] = useState(initialShowEndDate);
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
    onChange(on ? { enabled: true, frequency: "monthly", interval: 1, endDate: null } : null);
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
              {MONDAY_FIRST.map((day) => (
                <OptionButton
                  soft
                  key={day}
                  active={recurring.weekdays?.includes(day) ?? false}
                  onClick={() => onChange(toggleDay(recurring, day))}
                  disabled={disabled}
                >
                  {WEEKDAY_NAMES[day]}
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
              <OptionButton
                soft
                active={recurring.anchorDay !== LAST_DAY_OF_MONTH}
                onClick={() => onChange({ ...recurring, anchorDay: deadlineDay || undefined })}
                disabled={disabled}
              >
                same day
              </OptionButton>
              <OptionButton
                soft
                active={recurring.anchorDay === LAST_DAY_OF_MONTH}
                onClick={() => onChange({ ...recurring, anchorDay: LAST_DAY_OF_MONTH })}
                disabled={disabled}
              >
                last day
              </OptionButton>
            </div>
          )}
          <p className={MUTED}>
            ↺ {describeRepeat(recurring)}
            {recurring.frequency === "weekly" && !recurring.weekdays && " · on the deadline's day"}
          </p>
          {showEndDate ? (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-ui text-xs">ends</span>
              <DatePicker
                value={recurring.endDate ?? ""}
                onChange={(v) => onChange({ ...recurring, endDate: v || null })}
                disabled={disabled}
              />
              <TextButton
                variant="ghost"
                icon="close"
                iconLabel="remove end date"
                aria-label="remove end date"
                onClick={() => {
                  setShowEndDate(false);
                  onChange({ ...recurring, endDate: null });
                }}
              >
                ×
              </TextButton>
            </div>
          ) : (
            <TextButton variant="ghost" onClick={() => setShowEndDate(true)} className="w-fit">
              + set end date
            </TextButton>
          )}
        </div>
      )}
    </div>
  );
}
