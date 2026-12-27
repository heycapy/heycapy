import type { RecurringConfig } from "../rules/schemas";
import { REPEAT_PRESETS, type RepeatPresetId } from "./constants";

const sameDays = (a: readonly number[] = [], b: readonly number[] = []) =>
  [...a].sort().join() === [...b].sort().join();

// The preset a repeat is exactly, anything else (an interval, an end date, other days) is custom
export function repeatPreset(config: RecurringConfig | null | undefined): RepeatPresetId | null {
  if (!config?.enabled) return null;
  const match = REPEAT_PRESETS.find(
    ({ config: preset }) =>
      preset.frequency === config.frequency &&
      preset.interval === config.interval &&
      config.endDate === null &&
      config.anchorDay === undefined &&
      (config.weekdays === undefined
        ? !("weekdays" in preset)
        : "weekdays" in preset && sameDays(config.weekdays, preset.weekdays))
  );
  return match?.id ?? null;
}

// With no day left picked, the deadline's own weekday counts
export function toggleRepeatDay(config: RecurringConfig, day: number): RecurringConfig {
  const current = config.weekdays ?? [];
  const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day];
  return { ...config, weekdays: next.length > 0 ? next : undefined };
}
