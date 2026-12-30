import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { BarButton } from "@/components/BarButton";
import { Icon } from "@/components/Icon";
import { useSettingsPanel } from "@/settings/SettingsPanel";
import { SPACE, TOP_BUTTON_SIZE } from "@/theme/constants";

// Tweaks on the left, what belongs to the open list on the right
export function HomeTools({ children }: PropsWithChildren) {
  const settings = useSettingsPanel();
  return (
    <View style={styles.row}>
      <BarButton label="tweaks" size={TOP_BUTTON_SIZE} onPress={settings.open}>
        <Icon name="menu" size={22} />
      </BarButton>
      <View style={styles.own}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: SPACE.medium,
    paddingTop: 4,
    paddingBottom: 12,
  },
  own: { flexDirection: "row", gap: 10 },
});
