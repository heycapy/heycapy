import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { SPACE } from "@/theme/constants";

export function GoneNotice({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <View style={styles.notice}>
      <Text color="mutedForeground">{text}</Text>
      <TextButton label="close" onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { gap: SPACE.medium, padding: SPACE.medium },
});
