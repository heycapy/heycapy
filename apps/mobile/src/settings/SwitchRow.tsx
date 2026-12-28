import { View } from "react-native";
import { Switch } from "@/components/Switch";
import { Text } from "@/components/Text";
import { ROW } from "./row";

type SwitchRowProps = { label: string; on: boolean; onChange: (on: boolean) => void };

export function SwitchRow({ label, on, onChange }: SwitchRowProps) {
  return (
    <View style={ROW.row}>
      <Text style={ROW.label}>{label}</Text>
      <Switch label={label} on={on} onChange={onChange} />
    </View>
  );
}
