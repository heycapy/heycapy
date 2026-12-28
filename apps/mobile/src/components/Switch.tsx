import { StyleSheet, Switch as PhoneSwitch } from "react-native";
import { useColors } from "@/theme/ThemeProvider";

type SwitchProps = { label: string; on: boolean; onChange: (on: boolean) => void };

export function Switch({ label, on, onChange }: SwitchProps) {
  const colors = useColors();
  return (
    <PhoneSwitch
      // It sits at the top of its row otherwise
      style={styles.switch}
      accessibilityLabel={label}
      value={on}
      onValueChange={onChange}
      trackColor={{ false: colors.raised, true: colors.primary }}
      ios_backgroundColor={colors.raised}
      thumbColor={on ? colors.primaryForeground : colors.foreground}
    />
  );
}

const styles = StyleSheet.create({ switch: { alignSelf: "center" } });
