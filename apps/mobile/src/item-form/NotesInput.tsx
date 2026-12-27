import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { ITEM_DESCRIPTION_MAX_LENGTH } from "@heycapy/core/items/constants";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, FONT_SIZE } from "@/theme/constants";

type NotesInputProps = Pick<TextInputProps, "onFocus" | "scrollEnabled" | "style"> & {
  value: string;
  onChange: (notes: string) => void;
};

// Always under the title, and quieter than it
export function NotesInput({ value, onChange, style, ...props }: NotesInputProps) {
  const { font } = useLookParts();
  return (
    <TextInput
      accessibilityLabel="description"
      value={value}
      onChangeText={onChange}
      placeholder="description"
      placeholderTextColor={COLORS.mutedForeground}
      selectionColor={COLORS.primary}
      maxLength={ITEM_DESCRIPTION_MAX_LENGTH}
      multiline
      {...props}
      style={[styles.notes, font.regular, style]}
    />
  );
}

const styles = StyleSheet.create({
  notes: {
    minHeight: 36,
    padding: 0,
    paddingVertical: 6,
    color: COLORS.foreground,
    fontSize: FONT_SIZE.body,
    textAlignVertical: "top",
  },
});
