import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedItem } from "@heycapy/core/items/list";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { UNDO_TICK_MS } from "./constants";

type TickedBarProps = { item: SyncedItem; onUndo: () => void; onGone: () => void };

export function TickedBar({ item, onUndo, onGone }: TickedBarProps) {
  const { radius } = useLookParts();
  const { bottom } = useSafeAreaInsets();
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });
  useEffect(() => {
    const timer = setTimeout(() => gone.current(), UNDO_TICK_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.bar, { borderRadius: radius, bottom: bottom + SPACE.small }]}
    >
      <Text size="small" numberOfLines={1} style={styles.title}>
        done “{item.title}”
      </Text>
      {/* A repeating item makes its next date when ticked, so reopening it would leave two */}
      {!item.recurring && <TextButton label="undo" onPress={onUndo} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: SPACE.medium,
    right: SPACE.medium,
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
