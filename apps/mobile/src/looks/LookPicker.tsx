import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { LOOKS } from "./constants";
import { useLook, useLookParts } from "./LookProvider";

export function LookPicker() {
  const { look, setLook } = useLook();
  const { radius, selected, sectionCase } = useLookParts();
  const inverted = selected === "inverted";
  return (
    <View style={styles.section}>
      <Text strong size="small" style={{ textTransform: sectionCase }}>
        look
      </Text>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {LOOKS.map((option) => {
          const picked = option === look;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: picked }}
              onPress={() => setLook(option)}
              style={[
                styles.option,
                { borderRadius: radius },
                picked && { backgroundColor: inverted ? COLORS.foreground : COLORS.muted },
              ]}
            >
              <Text color={!picked ? "mutedForeground" : inverted ? "background" : "foreground"}>
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { alignSelf: "stretch", gap: SPACE.small },
  options: { flexDirection: "row", gap: SPACE.small },
  option: {
    flex: 1,
    minHeight: CONTROL_HEIGHT,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
});
