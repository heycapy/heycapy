import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { CONTROL_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useColors } from "@/theme/ThemeProvider";

type TextFieldProps = Omit<TextInputProps, "accessibilityLabel"> & { label: string };

export function TextField({ label, style, ...props }: TextFieldProps) {
  const colors = useColors();
  const styles = useStyles();
  const { font, radius } = useLookParts();
  return (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={colors.mutedForeground}
      selectionColor={colors.primary}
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

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    field: {
      minHeight: CONTROL_HEIGHT,
      paddingHorizontal: SPACE.medium,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.muted,
      color: colors.foreground,
      fontSize: FONT_SIZE.body,
    },
    multiline: { minHeight: CONTROL_HEIGHT * 2, paddingVertical: 12, textAlignVertical: "top" },
  })
);
