import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { IconButton } from "@/components/IconButton";
import { TextField } from "@/components/TextField";
import { SPACE } from "@/theme/constants";

type StepperProps = { label: string; value: number; max: number; onChange: (n: number) => void };

// From 1 up. The number can be typed too, for one far away
export function Stepper({ label, value, max, onChange }: StepperProps) {
  const [typed, setTyped] = useState<string | null>(null);

  function type(text: string) {
    const digits = text.replace(/\D/g, "");
    setTyped(digits);
    const n = Number(digits);
    if (n >= 1 && n <= max) onChange(n);
  }

  function step(by: number) {
    setTyped(null);
    onChange(value + by);
  }

  return (
    <View style={styles.stepper}>
      <IconButton
        icon="minus"
        label={`${label}, one less`}
        disabled={value <= 1}
        onPress={() => step(-1)}
      />
      <TextField
        label={label}
        value={typed ?? String(value)}
        onChangeText={type}
        onBlur={() => setTyped(null)}
        keyboardType="number-pad"
        maxLength={String(max).length}
        selectTextOnFocus
        style={styles.number}
      />
      <IconButton
        icon="plus"
        label={`${label}, one more`}
        disabled={value >= max}
        onPress={() => step(1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: "row", gap: SPACE.small },
  number: { width: 72, textAlign: "center", paddingHorizontal: SPACE.small },
});
