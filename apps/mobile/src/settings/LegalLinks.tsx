import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { LEGAL_PAGES, sitePage } from "./site";

export function LegalLinks() {
  return (
    <View style={styles.links}>
      {LEGAL_PAGES.map((page) => (
        <Pressable
          key={page}
          accessibilityRole="link"
          accessibilityHint="opens in the browser"
          onPress={() => {
            Linking.openURL(sitePage(page)).catch((problem: unknown) =>
              Alert.alert(`${page} didn't open`, String(problem))
            );
          }}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        >
          <Text size="small" color="mutedForeground">
            {page}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: "row", justifyContent: "center", gap: SPACE.medium },
  link: {
    minWidth: CONTROL_HEIGHT,
    minHeight: CONTROL_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.6 },
});
