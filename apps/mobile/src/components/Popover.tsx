import type { PropsWithChildren } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";

// Floats right above the view it is in, so the keyboard can stay
export function Popover({ children }: PropsWithChildren) {
  const { radius } = useLookParts();
  return (
    <View style={[styles.popover, { borderRadius: radius }]}>
      <ScrollView keyboardShouldPersistTaps="always" contentContainerStyle={styles.content}>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  popover: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: "100%",
    // Three rows of choices, as a drawer cuts off what is taller than it
    maxHeight: CONTROL_HEIGHT * 3 + SPACE.small * 4 + 2,
    borderWidth: 1,
    borderColor: COLORS.mutedForeground,
    backgroundColor: COLORS.background,
    overflow: "hidden",
  },
  content: { gap: SPACE.small, padding: SPACE.small },
});
