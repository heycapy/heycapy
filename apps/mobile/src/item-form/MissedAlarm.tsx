import { Text } from "@/components/Text";

// `clock` is when the alarm would have rung, null while it still can
export function MissedAlarm({ clock }: { clock: string | null }) {
  if (clock === null) return null;
  return (
    <Text accessibilityRole="alert" size="small" color="destructive">
      no alarm will ring, {clock} has already passed
    </Text>
  );
}
