import { StyleSheet, View } from "react-native";
import { Face } from "@/components/Face";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS } from "@/theme/constants";
import { FACES_MAX } from "./constants";
import type { Other } from "./others";

export function Faces({ people }: { people: Other[] }) {
  const { radius } = useLookParts();
  const more = people.length - FACES_MAX;
  return (
    <View
      accessibilityLabel={`for ${people.map(({ name }) => name).join(", ")}`}
      style={styles.faces}
    >
      {people.slice(0, FACES_MAX).map(({ userId, avatar }, index) => (
        <View
          key={userId}
          style={[styles.edge, radius > 0 && styles.round, index > 0 && styles.over]}
        >
          <Face userId={userId} avatar={avatar} />
        </View>
      ))}
      {more > 0 && (
        <Text size="small" color="mutedForeground">
          +{more}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  faces: { flexDirection: "row", alignItems: "center" },
  // Keeps one face apart from the one it lies on
  edge: { padding: 2, backgroundColor: COLORS.background },
  round: { borderRadius: 999 },
  over: { marginLeft: -8 },
});
