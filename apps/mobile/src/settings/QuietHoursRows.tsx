import { useState } from "react";
import type { QuietHours } from "@heycapy/core/reminders/schedule";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { FIRST_QUIET_HOURS, QUIET_HOURS_NOTE } from "./constants";
import { Rows } from "./Rows";
import { SwitchRow } from "./SwitchRow";
import { TimeRow } from "./TimeRow";

type QuietHoursRowsProps = {
  value: QuietHours | null;
  onChange: (value: QuietHours | null) => void;
};

export function QuietHoursRows({ value, onChange }: QuietHoursRowsProps) {
  const [open, setOpen] = useState<keyof QuietHours | null>(null);

  function turn(on: boolean) {
    setOpen(null);
    onChange(on ? FIRST_QUIET_HOURS : null);
  }

  return (
    <View style={styles.quiet}>
      <Rows>
        <SwitchRow label="quiet hours" on={value !== null} onChange={turn} />
        {value &&
          (["from", "to"] as const).map((end) => (
            <TimeRow
              key={end}
              label={end}
              value={value[end]}
              open={open === end}
              onOpen={(opened) => setOpen(opened ? end : null)}
              onChange={(clock) => onChange({ ...value, [end]: clock })}
            />
          ))}
      </Rows>
      <Text size="small" color="mutedForeground">
        {QUIET_HOURS_NOTE}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ quiet: { gap: 4 } });
