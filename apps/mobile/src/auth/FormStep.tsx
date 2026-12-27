import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";

type FormStepProps = PropsWithChildren<{ title: string; hint: string; error: string }>;

export function FormStep({ title, hint, error, children }: FormStepProps) {
  return (
    <View style={styles.step}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" strong>
          {title}
        </Text>
        <Text size="small" color="mutedForeground">
          {hint}
        </Text>
      </View>
      {children}
      {error !== "" && (
        <Text accessibilityRole="alert" size="small" color="destructive">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: SPACE.medium },
  heading: { gap: SPACE.small / 2 },
});
