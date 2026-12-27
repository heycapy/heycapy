import { StyleSheet, View } from "react-native";
import { Chip } from "@/components/Chip";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { LOOKS } from "./constants";
import { useLook, useLookParts } from "./LookProvider";

export function LookPicker() {
  const { look, setLook } = useLook();
  const { sectionCase } = useLookParts();
  return (
    <View style={styles.section}>
      <Text strong size="small" style={{ textTransform: sectionCase }}>
        look
      </Text>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {LOOKS.map((option) => (
          <Chip
            key={option}
            role="radio"
            label={option}
            selected={option === look}
            onPress={() => setLook(option)}
            style={styles.option}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { alignSelf: "stretch", gap: SPACE.small },
  options: { flexDirection: "row", gap: SPACE.small },
  option: { flex: 1 },
});
