import { StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";

const SIZES = [18, 14, 10];
const STEP = 9;

// The open bucket in front, the next ones behind it
export function BucketPile({ colors }: { colors: readonly string[] }) {
  const { radius } = useLookParts();
  return (
    <View style={styles.pile}>
      {colors.map((color, index) => {
        const size = SIZES[index] ?? 0;
        return (
          <View
            key={index}
            style={{
              width: size,
              height: size,
              borderRadius: radius > 0 ? size / 2 : 0,
              marginLeft: index === 0 ? 0 : STEP - (SIZES[index - 1] ?? 0),
              zIndex: colors.length - index,
              backgroundColor: color,
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pile: { flexDirection: "row", alignItems: "center" },
});
