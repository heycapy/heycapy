import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { CONTROL_HEIGHT, SPACE } from "@/theme/constants";

type ListHeadingProps = { title: string; open: number; late: number; onSettings?: () => void };

export function ListHeading({ title, open, late, onSettings }: ListHeadingProps) {
  const { heading } = useLookParts();
  return (
    <View style={styles.heading}>
      <View style={styles.text}>
        <Text accessibilityRole="header" numberOfLines={1} style={heading}>
          {title}
        </Text>
        <Text size="small" color="mutedForeground">
          {open} open
          {late > 0 && (
            <Text size="small" color="destructive">
              {` · ${late} late`}
            </Text>
          )}
        </Text>
      </View>
      {onSettings && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`settings of ${title}`}
          onPress={onSettings}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}
        >
          <Icon name="more" color="mutedForeground" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: "row",
    gap: SPACE.small,
    paddingHorizontal: SPACE.medium + 4,
    paddingTop: SPACE.medium,
    paddingBottom: SPACE.small,
  },
  text: { flex: 1, gap: 2 },
  // Its icon has room around it, this lines it up with the list's edge
  more: {
    width: CONTROL_HEIGHT,
    height: CONTROL_HEIGHT,
    marginRight: -12,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.6 },
});
