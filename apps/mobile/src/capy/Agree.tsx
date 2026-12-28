import { ScrollView, StyleSheet, View } from "react-native";
import { Button } from "@/components/Button";
import { Capy } from "@/components/Capy";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { AGREE_TEXT, AGREE_TITLE } from "./constants";

export function Agree({ onAgree, onClose }: { onAgree: () => void; onClose: () => void }) {
  return (
    <ScrollView nestedScrollEnabled style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.capy}>
        <Capy size={72} />
      </View>
      <Text accessibilityRole="header" size="title" strong style={styles.text}>
        {AGREE_TITLE}
      </Text>
      <Text style={styles.text}>{AGREE_TEXT}</Text>
      <Button label="ok, let's chat" onPress={onAgree} />
      <Button label="not now" variant="plain" onPress={onClose} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    gap: 12,
    padding: SPACE.medium,
  },
  capy: { alignItems: "center" },
  text: { textAlign: "center" },
});
