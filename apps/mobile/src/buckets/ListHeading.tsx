import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { SPACE } from "@/theme/constants";

type ListHeadingProps = { title: string; open: number; late: number };

export function ListHeading({ title, open, late }: ListHeadingProps) {
  const { heading } = useLookParts();
  return (
    <View style={styles.heading}>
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
  );
}

const styles = StyleSheet.create({
  heading: {
    gap: 2,
    paddingHorizontal: SPACE.medium + 4,
    paddingTop: SPACE.medium,
    paddingBottom: SPACE.small,
  },
});
