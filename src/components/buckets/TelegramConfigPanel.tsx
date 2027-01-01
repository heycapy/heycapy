import { formatSlot } from "@/lib/format-date";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { TELEGRAM_ALIAS_MAX_LENGTH } from "@/constants";
import {
  DEFAULT_TELEGRAM_BOT_CONFIG,
  TELEGRAM_DEADLINE_PRESETS,
  TELEGRAM_RECURRING_OPTIONS,
  TELEGRAM_TIME_SLOT_OPTIONS,
} from "./constants";
import type { TelegramBotConfig, TelegramDeadlinePreset } from "./constants";
import { HINT, INPUT, LABEL } from "@/components/layout/settings-constants";
import { TextButton } from "@/components/ui/TextButton";
import { SwitchRow } from "@/components/layout/SwitchRow";
import { MenuRow } from "@/components/ui/MenuRow";
import { PANEL_ROWS } from "@/components/ui/constants";

type TelegramConfigPanelProps = {
  config: TelegramBotConfig;
  onChange: (config: TelegramBotConfig) => void;
  disabled?: boolean;
};

const STANDARD_SLOT_VALUES = new Set(TELEGRAM_TIME_SLOT_OPTIONS.map((o) => o.value));

function parseCustomTimeToHHMM(input: string): string | null {
  const s = input.trim().toLowerCase().replace(/\s+/g, "");
  const ampm = s.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)$/);
  if (ampm) {
    let h = parseInt(ampm[1] ?? "0");
    const m = parseInt(ampm[2] ?? "0");
    if (ampm[3] === "pm" && h !== 12) h += 12;
    if (ampm[3] === "am" && h === 12) h = 0;
    if (h >= 0 && h < 24 && m >= 0 && m < 60)
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  const h24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (h24) {
    const h = parseInt(h24[1] ?? "0");
    const m = parseInt(h24[2] ?? "0");
    if (h >= 0 && h < 24 && m >= 0 && m < 60)
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  return null;
}

export function TelegramConfigPanel({ config, onChange, disabled }: TelegramConfigPanelProps) {
  const [customInput, setCustomInput] = useState("");
  const [customError, setCustomError] = useState("");

  function set<K extends keyof TelegramBotConfig>(key: K, value: TelegramBotConfig[K]) {
    onChange({ ...config, [key]: value });
  }

  // at least one button has to stay
  function toggleSlot(hhmm: string) {
    const active = config.timeSlots.includes(hhmm);
    if (active && config.timeSlots.length === 1) return;
    set(
      "timeSlots",
      active ? config.timeSlots.filter((s) => s !== hhmm) : [...config.timeSlots, hhmm].sort()
    );
  }

  function addCustomSlot() {
    setCustomError("");
    const hhmm = parseCustomTimeToHHMM(customInput);
    if (!hhmm) {
      setCustomError("invalid — try 5:30pm or 17:30");
      return;
    }
    if (config.timeSlots.includes(hhmm)) {
      setCustomError("already added");
      return;
    }
    set("timeSlots", [...config.timeSlots, hhmm].sort());
    setCustomInput("");
  }

  function togglePreset(preset: TelegramDeadlinePreset) {
    const active = config.deadlinePresets.includes(preset);
    if (active && config.deadlinePresets.length === 1) return;
    const next = active
      ? config.deadlinePresets.filter((p) => p !== preset)
      : [...config.deadlinePresets, preset];
    set("deadlinePresets", next);
  }

  const customSlots = config.timeSlots.filter((s) => !STANDARD_SLOT_VALUES.has(s));
  const slots = [
    ...TELEGRAM_TIME_SLOT_OPTIONS,
    ...customSlots.map((value) => ({ value, label: formatSlot(value) })),
  ];
  const presets = TELEGRAM_DEADLINE_PRESETS.filter((p) => config.deadlinePresets.includes(p.value));
  const recurring = TELEGRAM_RECURRING_OPTIONS.find((o) => o.value === config.defaultRecurring);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>alias</label>
        <input
          type="text"
          value={config.alias ?? ""}
          onChange={(e) =>
            set("alias", e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") || null)
          }
          placeholder="e.g. todo, sub, work"
          disabled={disabled}
          maxLength={TELEGRAM_ALIAS_MAX_LENGTH}
          className={INPUT}
        />
        <p className={HINT}>
          {config.alias
            ? `type /${config.alias} title in telegram to skip the bucket picker`
            : "optional, a shortcut that skips the bucket picker"}
        </p>
      </div>

      <div className={PANEL_ROWS}>
        <MenuRow
          label="deadline buttons"
          value={presets.map((p) => p.label).join(", ")}
          disabled={disabled}
          multi
          choices={TELEGRAM_DEADLINE_PRESETS.map(({ value, label }) => ({
            label,
            picked: config.deadlinePresets.includes(value),
            onPick: () => togglePreset(value),
          }))}
        />
        <MenuRow
          label="time buttons"
          value={`${config.timeSlots.length} picked`}
          disabled={disabled}
          multi
          choices={slots.map(({ value, label }) => ({
            label,
            picked: config.timeSlots.includes(value),
            onPick: () => toggleSlot(value),
          }))}
        />
        <SwitchRow
          label="ask if it repeats"
          on={config.showRecurring}
          onChange={(on) => set("showRecurring", on)}
          disabled={disabled}
        />
        {config.showRecurring && (
          <MenuRow
            label="starts on"
            value={recurring?.label ?? config.defaultRecurring}
            disabled={disabled}
            choices={TELEGRAM_RECURRING_OPTIONS.map(({ value, label }) => ({
              label,
              picked: config.defaultRecurring === value,
              onPick: () => set("defaultRecurring", value),
            }))}
          />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>another time</label>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={customInput}
            onChange={(e) => {
              setCustomInput(e.target.value);
              setCustomError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomSlot();
              }
            }}
            placeholder="e.g. 5:30pm or 17:30"
            disabled={disabled}
            className={cn(INPUT, "min-w-0 flex-1")}
          />
          <TextButton
            onClick={addCustomSlot}
            disabled={disabled || !customInput.trim()}
            aria-label="add time"
            className="px-1"
          >
            + add
          </TextButton>
        </div>
        {customError && <p className="text-destructive font-ui text-2xs">{customError}</p>}
      </div>

      <TextButton
        onClick={() => onChange(DEFAULT_TELEGRAM_BOT_CONFIG)}
        disabled={disabled}
        variant="warning"
        className="self-start px-1"
      >
        reset to defaults
      </TextButton>
    </div>
  );
}
