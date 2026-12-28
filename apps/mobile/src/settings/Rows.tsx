import { Children, type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { COLORS } from "@/theme/constants";

// Straight on the panel, with a thin line between them
export function Rows({ children }: PropsWithChildren) {
  return (
    <View>
      {Children.toArray(children).map((row, index) => (
        <View key={index} style={index > 0 && styles.line}>
          {row}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { borderTopWidth: 1, borderTopColor: COLORS.muted },
});
