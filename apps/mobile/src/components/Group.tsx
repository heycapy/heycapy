import { Children, type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS } from "@/theme/constants";

// Rows that belong together, on one surface with a line between them
export function Group({ children }: PropsWithChildren) {
  const { radius } = useLookParts();
  return (
    <View style={[styles.group, { borderRadius: radius }]}>
      {Children.toArray(children).map((row, index) => (
        <View key={index} style={index > 0 && styles.line}>
          {row}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { backgroundColor: COLORS.muted, overflow: "hidden" },
  line: { borderTopWidth: 1, borderTopColor: COLORS.background },
});
