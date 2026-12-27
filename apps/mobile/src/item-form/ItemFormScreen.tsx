import type { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { SPACE } from "@/theme/constants";

type ItemFormScreenProps = PropsWithChildren<{
  heading: string;
  submitLabel: string;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: () => void;
}>;

export function ItemFormScreen({
  heading,
  submitLabel,
  busy,
  error,
  onCancel,
  onSubmit,
  children,
}: ItemFormScreenProps) {
  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior="padding"
      // On an iPhone the scroll view makes room for the keyboard itself
      enabled={Platform.OS === "android"}
    >
      <View style={styles.header}>
        <TextButton label="cancel" onPress={onCancel} />
        <Text accessibilityRole="header" strong numberOfLines={1} style={styles.heading}>
          {heading}
        </Text>
        <Button label={submitLabel} loading={busy} onPress={onSubmit} />
      </View>
      {error !== "" && (
        <Text accessibilityRole="alert" size="small" color="destructive" style={styles.error}>
          {error}
        </Text>
      )}
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.medium,
    padding: SPACE.medium,
  },
  heading: { flex: 1, textAlign: "center" },
  error: { paddingHorizontal: SPACE.medium, paddingBottom: SPACE.small },
  content: { gap: SPACE.large, padding: SPACE.medium, paddingBottom: SPACE.large * 2 },
});
