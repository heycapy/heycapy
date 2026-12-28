import { StyleSheet, View } from "react-native";
import { Segments } from "@/components/Segments";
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
      <Segments
        label="look"
        options={LOOKS.map((option) => ({ value: option, label: option }))}
        isSelected={(option) => option === look}
        onPress={setLook}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { alignSelf: "stretch", gap: SPACE.small },
});
