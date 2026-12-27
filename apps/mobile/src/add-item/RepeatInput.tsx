import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CUSTOM_REPEAT, REPEAT_PRESETS } from "@heycapy/core/items/constants";
import { repeatPreset } from "@heycapy/core/items/repeat";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { Chip } from "@/components/Chip";
import { SPACE } from "@/theme/constants";
import { CustomRepeat } from "./CustomRepeat";

type RepeatInputProps = {
  value: RecurringConfig | null;
  onChange: (value: RecurringConfig | null) => void;
};

export function RepeatInput({ value, onChange }: RepeatInputProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const preset = repeatPreset(value);
  const custom = value !== null && (customOpen || preset === null);

  function choose(next: RecurringConfig | null) {
    setCustomOpen(false);
    onChange(next);
  }

  return (
    <View style={styles.input}>
      <View accessibilityRole="radiogroup" accessibilityLabel="repeat" style={styles.chips}>
        <Chip
          role="radio"
          label="no repeat"
          selected={value === null}
          onPress={() => choose(null)}
        />
        {REPEAT_PRESETS.map(({ id, label, config }) => (
          <Chip
            key={id}
            role="radio"
            label={label}
            selected={!custom && preset === id}
            onPress={() => choose(config)}
          />
        ))}
        <Chip
          role="radio"
          label="custom"
          selected={custom}
          onPress={() => {
            setCustomOpen(true);
            if (!value) onChange(CUSTOM_REPEAT);
          }}
        />
      </View>
      {custom && <CustomRepeat value={value} onChange={onChange} />}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { gap: SPACE.small },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.small },
});
