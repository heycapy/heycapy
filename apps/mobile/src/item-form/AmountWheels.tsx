import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { Wheel } from "@/components/Wheel";
import { SPACE } from "@/theme/constants";

type AmountWheelsProps<Unit> = {
  // What the amount is, for a screen reader
  label: string;
  // Around the wheels, so they read as a sentence
  before?: string;
  after?: string;
  amount: number;
  max: number;
  unit: Unit;
  // Named for one, "day"
  units: readonly { value: Unit; label: string }[];
  onAmount: (amount: number) => void;
  onUnit: (unit: Unit) => void;
};

// "every 2 weeks", "30 minutes before"
export function AmountWheels<Unit extends string | number>({
  label,
  before,
  after,
  amount,
  max,
  unit,
  units,
  onAmount,
  onUnit,
}: AmountWheelsProps<Unit>) {
  return (
    <View style={styles.wheels}>
      {before && <Text color="mutedForeground">{before}</Text>}
      <Wheel
        label={label}
        value={amount}
        options={Array.from({ length: max }, (_, i) => ({ value: i + 1, label: String(i + 1) }))}
        onChange={onAmount}
      />
      <Wheel
        label="unit"
        value={unit}
        options={units.map(({ value, label: one }) => ({
          value,
          label: amount === 1 ? one : `${one}s`,
        }))}
        onChange={onUnit}
      />
      {after && <Text color="mutedForeground">{after}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wheels: { flexDirection: "row", alignItems: "center", gap: SPACE.small },
});
