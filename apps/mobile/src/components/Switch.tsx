import { StyleSheet, Switch as PhoneSwitch } from "react-native";
import { COLORS } from "@/theme/constants";

type SwitchProps = { label: string; on: boolean; onChange: (on: boolean) => void };

export function Switch({ label, on, onChange }: SwitchProps) {
  return (
    <PhoneSwitch
      // It sits at the top of its row otherwise
      style={styles.switch}
      accessibilityLabel={label}
      value={on}
      onValueChange={onChange}
      trackColor={{ false: COLORS.raised, true: COLORS.primary }}
      ios_backgroundColor={COLORS.raised}
      thumbColor={COLORS.foreground}
    />
  );
}

const styles = StyleSheet.create({ switch: { alignSelf: "center" } });
