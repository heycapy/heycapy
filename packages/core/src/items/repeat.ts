import type { RecurringConfig } from "../rules/schemas";

// With no day left picked, the deadline's own weekday counts
export function toggleRepeatDay(config: RecurringConfig, day: number): RecurringConfig {
  const current = config.weekdays ?? [];
  const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day];
  return { ...config, weekdays: next.length > 0 ? next : undefined };
}
