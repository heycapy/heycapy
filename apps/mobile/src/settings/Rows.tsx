import { Children, type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { themedStyles } from "@/theme/themed-styles";

// Straight on the panel, with a thin line between them
export function Rows({ children }: PropsWithChildren) {
  const styles = useStyles();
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

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    line: { borderTopWidth: 1, borderTopColor: colors.muted },
  })
);
