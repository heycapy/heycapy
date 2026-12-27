import { StyleSheet, View } from "react-native";

type MarkProps = { color: string };

export function Plus({ color }: MarkProps) {
  return (
    <View style={styles.plus}>
      <View style={[styles.stroke, { backgroundColor: color }]} />
      <View style={[styles.stroke, styles.upright, { backgroundColor: color }]} />
    </View>
  );
}

// Up and down: tapping it offers other choices
export function Chevrons({ color }: MarkProps) {
  return (
    <View style={styles.chevrons}>
      <View style={[styles.corner, styles.up, { borderColor: color }]} />
      <View style={[styles.corner, styles.down, { borderColor: color }]} />
    </View>
  );
}

export function Check({ color }: MarkProps) {
  return <View style={[styles.check, { borderColor: color }]} />;
}

const styles = StyleSheet.create({
  plus: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  stroke: { position: "absolute", width: 18, height: 2.5 },
  upright: { transform: [{ rotate: "90deg" }] },
  chevrons: { width: 16, height: 20, alignItems: "center", justifyContent: "center", gap: 3 },
  corner: { width: 7, height: 7, borderTopWidth: 2, borderLeftWidth: 2 },
  up: { transform: [{ rotate: "45deg" }] },
  down: { transform: [{ rotate: "225deg" }] },
  check: {
    width: 6,
    height: 11,
    marginTop: -3,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    transform: [{ rotate: "45deg" }],
  },
});
