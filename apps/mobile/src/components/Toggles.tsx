import { Pressable, StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { CONTROL_HEIGHT, PILL_HEIGHT } from "@/theme/constants";
import { useColors } from "@/theme/ThemeProvider";
import { Text } from "./Text";

type TogglesProps<Value> = {
  options: readonly { value: Value; label: string }[];
  isOn: (value: Value) => boolean;
  onPress: (value: Value) => void;
};

// Short choices that each go on and off, apart from each other
export function Toggles<Value extends string | number>({
  options,
  isOn,
  onPress,
}: TogglesProps<Value>) {
  const colors = useColors();
  const { pillRadius, selected } = useLookParts();
  const inverted = selected === "inverted";
  const onFill = inverted ? colors.foreground : colors.primarySoft;
  const onText = inverted ? "background" : "primarySoftForeground";
  return (
    <View style={styles.row}>
      {options.map(({ value, label }) => {
        const on = isOn(value);
        return (
          <Pressable
            key={value}
            accessibilityRole="checkbox"
            accessibilityLabel={label}
            accessibilityState={{ checked: on }}
            onPress={() => onPress(value)}
            style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
          >
            <View
              style={[
                styles.pill,
                { borderRadius: pillRadius, backgroundColor: on ? onFill : colors.muted },
              ]}
            >
              <Text
                size="small"
                strong={on}
                color={on ? onText : "mutedForeground"}
                numberOfLines={1}
              >
                {label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 6 },
  toggle: { flex: 1, minHeight: CONTROL_HEIGHT, justifyContent: "center" },
  pill: { minHeight: PILL_HEIGHT, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
});
