import { StyleSheet } from "react-native";
import { SPACE } from "@/theme/constants";

export const ROW = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: SPACE.medium,
  },
  label: { flex: 1 },
  value: { flex: 1, textAlign: "right" },
  pressed: { opacity: 0.6 },
});
