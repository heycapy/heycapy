import { useState, type ReactNode } from "react";
import { TextButton } from "@/components/ui/TextButton";
import { OptionButton } from "@/components/ui/OptionButton";
import { customReminder, describeReminder } from "@heycapy/core/reminders/custom";
import {
  earlyOf,
  isFull,
  withEarly,
  withNoneToggled,
  withoutEarly,
} from "@heycapy/core/reminders/early";
import { HINT, LABEL, MUTED } from "@/components/layout/settings-constants";
import {
  CUSTOM_REMINDER_UNITS,
  NO_REMINDERS,
  REMINDER_PRESETS,
} from "@heycapy/core/reminders/constants";

type ReminderPickerProps = {
  reminders: number[];
  followsBucket?: boolean;
  hint?: string;
  disabled?: boolean;
  labelTag?: ReactNode;
  // for a caller whose own row already says what this is
  untitled?: boolean;
  onChange: (v: number[]) => void;
};

export function ReminderPicker({
  reminders,
  followsBucket = false,
  hint,
  disabled,
  labelTag,
  untitled,
  onChange,
}: ReminderPickerProps) {
  const [adding, setAdding] = useState(false);
  const [amount, setAmount] = useState("");
  const [unitMins, setUnitMins] = useState<number>(60);
  const [customError, setCustomError] = useState("");

  const none = reminders.length === 0;
  const early = earlyOf(reminders);
  const full = isFull(reminders);
  const presets = REMINDER_PRESETS.filter((m) => !reminders.includes(m));

  function add(mins: number) {
    onChange(withEarly(reminders, mins));
    closeAdding();
  }

  function closeAdding() {
    setAdding(false);
    setAmount("");
    setCustomError("");
  }

  function addCustom() {
    const custom = customReminder(amount, unitMins);
    if (!custom.ok) return setCustomError(custom.error);
    add(custom.mins);
  }

  return (
    <div className="flex flex-col gap-2">
      {!untitled && (
        <div className="flex items-center justify-between gap-2">
          <label data-editor-title className={LABEL}>
            early reminder
          </label>
          <span className="flex shrink-0 items-center gap-2">
            {labelTag}
            {followsBucket && <span className={MUTED}>bucket default</span>}
          </span>
        </div>
      )}
      {hint && <span className={HINT}>{hint}</span>}

      <div className="flex flex-wrap items-center gap-1.5">
        {early.map((mins) => {
          const label = describeReminder(mins);
          return (
            <OptionButton
              soft
              key={mins}
              onClick={() => onChange(withoutEarly(reminders, mins))}
              disabled={disabled}
              aria-label={`remove reminder ${label}`}
            >
              {label}
              <span data-remove> ×</span>
            </OptionButton>
          );
        })}
        {!none && early.length === 0 && (
          <span data-editor-title className={MUTED}>
            only when due
          </span>
        )}
        <OptionButton
          soft
          active={none}
          onClick={() => onChange(withNoneToggled(reminders))}
          disabled={disabled}
        >
          {NO_REMINDERS}
        </OptionButton>
        {!full && !adding && (
          <TextButton
            icon="plus"
            iconLabel="add reminder"
            onClick={() => setAdding(true)}
            disabled={disabled}
            className="rounded-(--chip-radius)! px-1"
          >
            + add
          </TextButton>
        )}
      </div>
      {full && <p className={MUTED}>that&apos;s the max — remove one to add another</p>}

      {adding && (
        <div className="flex flex-col gap-2">
          {presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {presets.map((mins) => (
                <OptionButton soft key={mins} onClick={() => add(mins)} disabled={disabled}>
                  {describeReminder(mins)}
                </OptionButton>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value.replace(/[^0-9]/g, ""));
                setCustomError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustom();
                }
              }}
              aria-label="custom reminder amount"
              placeholder="3"
              disabled={disabled}
              className="border-border focus:border-foreground placeholder:text-muted-foreground/50 font-ui w-10 border-b bg-transparent py-0.5 text-center text-base outline-none disabled:opacity-50 sm:text-xs"
            />
            <div role="group" aria-label="custom reminder unit" className="flex gap-1">
              {CUSTOM_REMINDER_UNITS.map((u) => (
                <OptionButton
                  soft
                  key={u.mins}
                  active={unitMins === u.mins}
                  onClick={() => setUnitMins(u.mins)}
                  disabled={disabled}
                >
                  {u.name === "min" ? "min" : `${u.name}s`}
                </OptionButton>
              ))}
            </div>
            <span className={`${MUTED} pl-0.5`}>before</span>
          </div>
          <div className="flex items-center gap-3">
            <TextButton
              onClick={addCustom}
              disabled={disabled}
              aria-label="add custom reminder"
              className="px-1"
            >
              add
            </TextButton>
            <TextButton onClick={closeAdding} disabled={disabled} className="px-1">
              cancel
            </TextButton>
          </div>
          {customError && <p className="text-destructive font-ui text-2xs">{customError}</p>}
        </div>
      )}
    </div>
  );
}
