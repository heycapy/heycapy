import { StyleSheet, TextInput, View } from "react-native";
import { Icon } from "@/components/Icon";
import { useLookParts } from "@/looks/LookProvider";
import { BAR_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useColors } from "@/theme/ThemeProvider";
import { SEARCH_MAX_LENGTH } from "./constants";

type SearchBoxProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  autoFocus?: boolean;
};

export function SearchBox({ label, value, onChange, autoFocus = false }: SearchBoxProps) {
  const colors = useColors();
  const styles = useStyles();
  const { font, barRadius } = useLookParts();
  return (
    <View style={[styles.box, { borderRadius: barRadius }]}>
      <Icon name="search" color="mutedForeground" size={20} />
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={label}
        placeholderTextColor={colors.mutedForeground}
        selectionColor={colors.primary}
        maxLength={SEARCH_MAX_LENGTH}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, font.regular]}
      />
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    box: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.small,
      marginHorizontal: SPACE.medium,
      marginTop: SPACE.small,
      paddingHorizontal: SPACE.medium,
      backgroundColor: colors.muted,
    },
    input: {
      flex: 1,
      minHeight: BAR_HEIGHT,
      padding: 0,
      color: colors.foreground,
      fontSize: FONT_SIZE.body,
    },
  })
);
