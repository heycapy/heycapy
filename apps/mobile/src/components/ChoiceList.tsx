import { Children, type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { COLORS } from "@/theme/constants";

export function ChoiceList({ children, label }: PropsWithChildren<{ label?: string }>) {
  return (
    <View accessibilityLabel={label}>
      {Children.toArray(children).map((row, index) => (
        <View key={index} style={index > 0 && styles.line}>
          {row}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { borderTopWidth: 1, borderTopColor: COLORS.border },
});
