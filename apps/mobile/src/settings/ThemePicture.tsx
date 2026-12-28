import { StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import type { Theme } from "@/theme/themes";

const DOT = 9;
const ADD = 18;
const LINES = [
  { bucket: 1, width: "55%" },
  { bucket: 0, width: "38%" },
  { bucket: 1, width: "55%" },
] as const;

// A list in the theme's colours, drawn small
export function ThemePicture({ theme }: { theme: Theme }) {
  const { radius } = useLookParts();
  const { colors, bucketColors } = theme;
  const round = (size: number) => ({ borderRadius: radius > 0 ? size / 2 : 0 });
  return (
    <View
      style={[
        styles.picture,
        { borderRadius: radius, borderColor: colors.border, backgroundColor: colors.background },
      ]}
    >
      {LINES.map(({ bucket, width }, index) => (
        <View key={index} style={styles.line}>
          <View style={[styles.dot, round(DOT), { borderColor: bucketColors[bucket] }]} />
          <View style={[styles.text, { width, backgroundColor: colors.foreground }]} />
        </View>
      ))}
      <View style={[styles.add, round(ADD), { backgroundColor: colors.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  picture: { height: 74, justifyContent: "center", gap: 6, paddingHorizontal: 10, borderWidth: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: DOT, height: DOT, borderWidth: 1.5 },
  text: { height: 4 },
  add: { position: "absolute", right: 8, bottom: 8, width: ADD, height: ADD },
});
