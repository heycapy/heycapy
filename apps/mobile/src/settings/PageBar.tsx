import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { CONTROL_HEIGHT, SPACE } from "@/theme/constants";

type PageBarProps = {
  // Where back leads, left out on the first page
  from?: string;
  onBack: () => void;
  onClose: () => void;
  // For a page whose button does something else than close
  action?: string;
};

export function PageBar({ from, onBack, onClose, action = "done" }: PageBarProps) {
  return (
    <View style={styles.bar}>
      {from !== undefined && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`back to ${from}`}
          onPress={onBack}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Icon name="left" color="primarySoftForeground" />
          <Text color="primarySoftForeground" numberOfLines={1} style={styles.from}>
            {from}
          </Text>
        </Pressable>
      )}
      <View style={styles.done}>
        <TextButton label={action} onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: CONTROL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.medium,
    paddingHorizontal: SPACE.medium,
  },
  // Its arrow has room around it, this lines it up with the title
  back: {
    flexShrink: 1,
    marginLeft: -8,
    minHeight: CONTROL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  from: { flexShrink: 1 },
  done: { marginLeft: "auto" },
  pressed: { opacity: 0.6 },
});
