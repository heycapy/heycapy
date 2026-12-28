import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SPACE } from "@/theme/constants";
import { BarButtons, type BarButtonsProps } from "./BarButtons";

export function BottomBar(props: BarButtonsProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottom, SPACE.medium) }]}>
      <BarButtons {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: SPACE.medium, paddingTop: SPACE.small },
});
