import { View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";

const SIZE = 12;

export function ListDot({ color }: { color: string }) {
  const { radius } = useLookParts();
  return (
    <View
      style={{
        width: SIZE,
        height: SIZE,
        borderRadius: radius > 0 ? SIZE / 2 : 0,
        backgroundColor: color,
      }}
    />
  );
}
