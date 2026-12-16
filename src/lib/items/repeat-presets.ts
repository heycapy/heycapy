import type { RecurringConfig } from "@heycapy/core/rules/schemas";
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
