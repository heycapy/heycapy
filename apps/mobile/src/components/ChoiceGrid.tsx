import { Pressable, StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { Text } from "./Text";

export type Choice = {
  key: string;
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
};

type ChoiceGridProps = { label: string; many?: boolean; choices: Choice[] };

// Two in a row, so a handful fits without scrolling
export function ChoiceGrid({ label, many = false, choices }: ChoiceGridProps) {
  const styles = useStyles();
  const { radius } = useLookParts();
  return (
    <View accessibilityLabel={label} style={styles.grid}>
      {choices.map(({ key, label: name, selected, disabled = false, onPress }) => (
        <Pressable
          key={key}
          accessibilityRole={many ? "checkbox" : "radio"}
          accessibilityLabel={name}
          accessibilityState={{ checked: selected, disabled }}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => [
            styles.choice,
            { borderRadius: radius },
            selected && styles.selected,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
        >
          <Text
            size="small"
            strong={selected}
            color={selected ? "primaryForeground" : "foreground"}
            numberOfLines={2}
            style={styles.label}
          >
            {name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    grid: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.small },
    choice: {
      flexGrow: 1,
      flexBasis: "45%",
      minHeight: CONTROL_HEIGHT,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: SPACE.small,
      backgroundColor: colors.muted,
    },
    label: { textAlign: "center" },
    selected: { backgroundColor: colors.primary },
    pressed: { opacity: 0.6 },
    disabled: { opacity: 0.4 },
  })
);
