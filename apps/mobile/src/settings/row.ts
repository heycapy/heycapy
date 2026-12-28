import { StyleSheet } from "react-native";

export const ROW = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  label: { flex: 1 },
  value: { flex: 1, textAlign: "right" },
  // An arrow has room around it in its square, which would keep it off the panel's edge
  arrow: { marginRight: -5 },
  pressed: { opacity: 0.6 },
});
