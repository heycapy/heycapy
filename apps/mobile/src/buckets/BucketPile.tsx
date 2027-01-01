import { StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { themedStyles } from "@/theme/themed-styles";

const SIZES = [18, 14, 10];
const STEP = 9;
const EDGE = 2;

// The open bucket in front, the next ones behind it
export function BucketPile({ colors }: { colors: readonly string[] }) {
  const styles = useStyles();
  const { radius } = useLookParts();
  return (
    <View style={styles.pile}>
      {colors.map((color, index) => {
        const size = (SIZES[index] ?? 0) + 2 * EDGE;
        return (
          <View
            key={index}
            style={[
              styles.dot,
              {
                width: size,
                height: size,
                borderRadius: radius > 0 ? size / 2 : 0,
                marginLeft: index === 0 ? 0 : STEP - (SIZES[index - 1] ?? 0) - 2 * EDGE,
                zIndex: colors.length - index,
                backgroundColor: color,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    pile: { flexDirection: "row", alignItems: "center" },
    dot: { borderWidth: EDGE, borderColor: colors.card },
  })
);
