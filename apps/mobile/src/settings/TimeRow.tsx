import { Pressable } from "react-native";
import { Text } from "@/components/Text";
import { ClockPicker } from "./ClockPicker";
import { clockName } from "./clock";
import { ROW } from "./row";

type TimeRowProps = {
  label: string;
  // "HH:MM"
  value: string;
  open: boolean;
  onOpen: (open: boolean) => void;
  onChange: (value: string) => void;
};

export function TimeRow({ label, value, open, onOpen, onChange }: TimeRowProps) {
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${clockName(value)}`}
        accessibilityState={{ expanded: open }}
        onPress={() => onOpen(!open)}
        style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
      >
        <Text>{label}</Text>
        <Text color={open ? "primarySoftForeground" : "mutedForeground"} style={ROW.value}>
          {clockName(value)}
        </Text>
      </Pressable>
      {open && <ClockPicker value={value} onChange={onChange} onClose={() => onOpen(false)} />}
    </>
  );
}
