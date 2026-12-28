import { Platform, StyleSheet, View } from "react-native";
import { TextButton } from "@/components/TextButton";
import { SPACE } from "@/theme/constants";
import { WhenPicker, type WhenPickerProps } from "./WhenPicker";

type WhenPanelProps = WhenPickerProps & {
  // Takes off what was picked, "no time"
  clear?: { label: string; onPress: () => void };
};

// The iPhone's calendar and wheels stay in the form and turn when a scroll starts on them, so they
// are put away once done. Android's are dialogs that close themselves
export function WhenPanel({ clear, ...picker }: WhenPanelProps) {
  return (
    <View>
      <WhenPicker {...picker} />
      {Platform.OS === "ios" && (
        <View style={styles.actions}>
          {clear && (
            <TextButton
              label={clear.label}
              tone="quiet"
              onPress={() => {
                clear.onPress();
                picker.onClose();
              }}
            />
          )}
          <View style={styles.done}>
            <TextButton label="done" onPress={picker.onClose} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: SPACE.medium },
  done: { marginLeft: "auto" },
});
