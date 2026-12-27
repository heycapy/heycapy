import type { PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS, FONT_SIZE, SPACE } from "@/theme/constants";

type FormStepProps = PropsWithChildren<{ title: string; hint: string; error: string }>;

export function FormStep({ title, hint, error, children }: FormStepProps) {
  return (
    <View style={styles.step}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
      {children}
      {error !== "" && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: SPACE.medium },
  heading: { gap: SPACE.small / 2 },
  title: { color: COLORS.foreground, fontSize: FONT_SIZE.body, fontWeight: "600" },
  hint: { color: COLORS.mutedForeground, fontSize: FONT_SIZE.small },
  error: { color: COLORS.destructive, fontSize: FONT_SIZE.small },
});
