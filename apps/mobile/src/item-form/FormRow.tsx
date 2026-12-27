import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";

type FormRowProps = PropsWithChildren<{ label: string; hint?: string }>;

export function FormRow({ label, hint, children }: FormRowProps) {
  return (
    <View style={styles.row}>
      <Text size="small" color="mutedForeground">
        {hint ? `${label} · ${hint}` : label}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ row: { gap: SPACE.small } });
