import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { ToolButton } from "@/components/ToolButton";
import { useSettingsPanel } from "@/settings/SettingsPanel";
import { SPACE, TOOL_PADDING } from "@/theme/constants";

// Tweaks on the left, what belongs to the open list on the right
export function HomeTools({ children }: PropsWithChildren) {
  const settings = useSettingsPanel();
  return (
    <View style={styles.row}>
      <ToolButton icon="menu" label="tweaks" onPress={settings.open} />
      <View style={styles.own}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The icons have room around them, this lines them up with the list's edges
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: SPACE.medium + 4 - TOOL_PADDING,
  },
  own: { flexDirection: "row" },
});
