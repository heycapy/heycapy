import { RingingAlarm } from "@/components/RingingAlarm";
import { ToolSwitch } from "@/components/ToolButton";

const ALARM_HEIGHT = 22;

type UrgentSwitchProps = { on: boolean; onChange: (on: boolean) => void };

export function UrgentSwitch({ on, onChange }: UrgentSwitchProps) {
  return (
    <ToolSwitch
      label="urgent"
      mark={<RingingAlarm color={on ? "primary" : "mutedForeground"} height={ALARM_HEIGHT} />}
      text="urgent"
      set={on}
      onPress={() => onChange(!on)}
    />
  );
}
