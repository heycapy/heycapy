import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { useItemActions } from "./ItemActionsProvider";

export function UndoBar() {
  const { notice, undo } = useItemActions();
  const { radius } = useLookParts();
  if (!notice) return null;
  const { kind, item, to } = notice;
  // A repeating item makes its next date when ticked, so reopening it would leave two
  const canUndo = kind !== "done" || !item.recurring;

  return (
    <View accessibilityLiveRegion="polite" style={[styles.bar, { borderRadius: radius }]}>
      <Text size="small" numberOfLines={1} style={styles.title}>
        {kind}
        {to && ` to ${to}`} “{item.title}”
      </Text>
      {canUndo && <TextButton label="undo" onPress={() => void undo()} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: SPACE.medium,
    right: SPACE.medium,
    bottom: SPACE.small,
    minHeight: CONTROL_HEIGHT + SPACE.small,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.medium,
    paddingLeft: SPACE.medium,
    paddingRight: SPACE.small,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  title: { flex: 1 },
});
