import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { COLORS, CONTROL_HEIGHT, FONT_SIZE, RADIUS, SPACE } from "@/theme/constants";

type TextFieldProps = Omit<TextInputProps, "accessibilityLabel"> & { label: string };

export function TextField({ label, style, ...props }: TextFieldProps) {
  return (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={COLORS.mutedForeground}
      selectionColor={COLORS.primary}
      {...props}
      style={[styles.field, style]}
    />
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: CONTROL_HEIGHT,
    paddingHorizontal: SPACE.medium,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS,
    backgroundColor: COLORS.muted,
    color: COLORS.foreground,
    fontSize: FONT_SIZE.body,
  },
});
