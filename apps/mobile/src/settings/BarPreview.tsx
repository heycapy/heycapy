import { StyleSheet, View } from "react-native";
import { BarButtons } from "@/buckets/BarButtons";
import { TODAY_LIST } from "@/buckets/constants";
import { pileColors } from "@/buckets/pile";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { BAR_HEIGHT, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useTheme } from "@/theme/ThemeProvider";

const SCALE = 0.8;
const TICK = 14;
const LINES = ["52%", "38%"] as const;
const SAMPLE = [0, 1, 2].map((id) => ({ id, colorIndex: id }));

// The end of the home screen drawn small, so its buttons don't look like ones to press
export function BarPreview() {
  const styles = useStyles();
  const { theme } = useTheme();
  const { radius } = useLookParts();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.section}
    >
      <Text size="small" color="mutedForeground">
        preview
      </Text>
      <View style={[styles.screen, { borderRadius: radius }]}>
        {LINES.map((width) => (
          <View key={width} style={styles.line}>
            <View style={[styles.tick, { borderRadius: radius > 0 ? TICK / 2 : 0 }]} />
            <View style={[styles.text, { width }]} />
          </View>
        ))}
        <View style={styles.bar}>
          <View style={styles.small}>
            <BarButtons listName={TODAY_LIST} colors={pileColors(theme, SAMPLE)} canAdd />
          </View>
        </View>
      </View>
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    section: { gap: SPACE.small },
    screen: {
      gap: 10,
      padding: 12,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    line: { flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 4 },
    tick: { width: TICK, height: TICK, borderWidth: 2, borderColor: colors.muted },
    text: { height: 7, backgroundColor: colors.muted },
    bar: { height: BAR_HEIGHT * SCALE, marginTop: 4 },
    small: {
      width: `${100 / SCALE}%`,
      transform: [{ scale: SCALE }],
      transformOrigin: "top left",
    },
  })
);
