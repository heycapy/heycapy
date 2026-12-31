import type { PropsWithChildren } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { useColors } from "@/theme/ThemeProvider";

export const PICTURE_EDGE = 2;

type PictureChoiceProps = PropsWithChildren<{
  label: string;
  picked: boolean;
  onPick: () => void;
  style?: StyleProp<ViewStyle>;
}>;

export function PictureChoice({ label, picked, onPick, style, children }: PictureChoiceProps) {
  const { primary } = useColors();
  const { radius } = useLookParts();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: picked }}
      onPress={onPick}
      style={({ pressed }) => [styles.choice, style, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.edge,
          { borderRadius: radius > 0 ? radius + 2 * PICTURE_EDGE : 0 },
          picked && { borderColor: primary },
        ]}
      >
        {children}
      </View>
      <Text size="small" strong={picked} numberOfLines={1} style={styles.name}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: { gap: 4 },
  edge: { padding: PICTURE_EDGE, borderWidth: PICTURE_EDGE, borderColor: "transparent" },
  name: { paddingHorizontal: 2 * PICTURE_EDGE },
  pressed: { opacity: 0.6 },
});
