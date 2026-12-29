import { ActivityIndicator, StyleSheet } from "react-native";
import { useColors } from "@/theme/ThemeProvider";

export function Loading() {
  const colors = useColors();
  return (
    <ActivityIndicator
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="loading"
      color={colors.mutedForeground}
      style={styles.loading}
    />
  );
}

const styles = StyleSheet.create({ loading: { minHeight: 52 } });
