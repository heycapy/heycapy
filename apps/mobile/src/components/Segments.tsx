import { Pressable, StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { CONTROL_HEIGHT } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useColors } from "@/theme/ThemeProvider";
import { Text } from "./Text";

type SegmentsProps<Value> = {
  label: string;
  options: readonly { value: Value; label: string }[];
  isSelected: (value: Value) => boolean;
  onPress: (value: Value) => void;
};

const TRACK_PADDING = 3;

// A few short choices side by side, all the same width
export function Segments<Value extends string | number | boolean>({
  label,
  options,
  isSelected,
  onPress,
}: SegmentsProps<Value>) {
  const colors = useColors();
  const styles = useStyles();
  const { radius, selected: selectedPart } = useLookParts();
  const inverted = selectedPart === "inverted";
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.track, { borderRadius: radius }]}
    >
      {options.map((option) => {
        const selected = isSelected(option.value);
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onPress(option.value)}
            style={({ pressed }) => [
              styles.segment,
              { borderRadius: Math.max(0, radius - TRACK_PADDING) },
              selected && { backgroundColor: inverted ? colors.foreground : colors.raised },
              pressed && styles.pressed,
            ]}
          >
            <Text
              size="small"
              strong={selected}
              color={!selected ? "mutedForeground" : inverted ? "background" : "foreground"}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    track: {
      flexDirection: "row",
      gap: TRACK_PADDING,
      padding: TRACK_PADDING,
      backgroundColor: colors.muted,
    },
    segment: {
      flex: 1,
      minHeight: CONTROL_HEIGHT - 2 * TRACK_PADDING,
      alignItems: "center",
      justifyContent: "center",
    },
    pressed: { opacity: 0.6 },
  })
);
