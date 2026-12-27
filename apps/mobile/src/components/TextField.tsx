import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";

type TextFieldProps = Omit<TextInputProps, "accessibilityLabel"> & { label: string };

export function TextField({ label, style, ...props }: TextFieldProps) {
  const { font, radius } = useLookParts();
  return (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={COLORS.mutedForeground}
      selectionColor={COLORS.primary}
      {...props}
      style={[
        styles.field,
        font.regular,
        { borderRadius: radius },
        props.multiline && styles.multiline,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: CONTROL_HEIGHT,
    paddingHorizontal: SPACE.medium,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.muted,
    color: COLORS.foreground,
    fontSize: FONT_SIZE.body,
  },
  multiline: { minHeight: CONTROL_HEIGHT * 2, paddingVertical: 12, textAlignVertical: "top" },
});
