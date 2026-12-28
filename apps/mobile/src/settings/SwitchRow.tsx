import { StyleSheet, Switch, View } from "react-native";
import { Text } from "@/components/Text";
import { COLORS } from "@/theme/constants";
import { ROW } from "./row";

type SwitchRowProps = { label: string; on: boolean; onChange: (on: boolean) => void };

export function SwitchRow({ label, on, onChange }: SwitchRowProps) {
  return (
    <View style={ROW.row}>
      <Text style={ROW.label}>{label}</Text>
      <Switch
        // It sits at the top of its row otherwise
        style={styles.switch}
        accessibilityLabel={label}
        value={on}
        onValueChange={onChange}
        trackColor={{ false: COLORS.raised, true: COLORS.primary }}
        ios_backgroundColor={COLORS.raised}
        thumbColor={COLORS.foreground}
      />
    </View>
  );
}

const styles = StyleSheet.create({ switch: { alignSelf: "center" } });
