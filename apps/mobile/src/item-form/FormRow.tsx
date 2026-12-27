import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";

type FormRowProps = PropsWithChildren<{ label?: string; hint?: string }>;

export function FormRow({ label, hint, children }: FormRowProps) {
  const text = [label, hint].filter(Boolean).join(" · ");
  return (
    <View style={styles.row}>
      {text !== "" && (
        <Text size="small" color="mutedForeground">
          {text}
        </Text>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ row: { gap: SPACE.small } });
