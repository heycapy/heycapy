import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS } from "@/theme/constants";

export function TickMark({ checked, color }: { checked: boolean; color: string }) {
  const round = useLookParts().tickBox === "round";
  const line = checked ? color : COLORS.mutedForeground;
  return (
    <View
      style={[
        styles.box,
        round ? styles.round : styles.pixel,
        { borderColor: line },
        round && checked && { backgroundColor: color },
      ]}
    >
      {checked &&
        (round ? (
          <Icon name="check" color="background" size={16} />
        ) : (
          <View style={[styles.fill, { backgroundColor: color }]} />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  round: { width: 24, height: 24, borderWidth: 2, borderRadius: 12 },
  pixel: { borderWidth: 2 },
  fill: { width: 10, height: 10 },
});
