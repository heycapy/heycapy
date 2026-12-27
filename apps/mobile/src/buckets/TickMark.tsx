import { StyleSheet, View } from "react-native";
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
          <View style={styles.check} />
        ) : (
          <View style={[styles.fill, { backgroundColor: color }]} />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  round: { borderWidth: 2, borderRadius: 6 },
  pixel: { borderWidth: 2 },
  fill: { width: 10, height: 10 },
  check: {
    width: 6,
    height: 11,
    marginTop: -3,
    borderColor: COLORS.background,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    transform: [{ rotate: "45deg" }],
  },
});
