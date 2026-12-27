import { useEffect, useRef } from "react";
import DateTimePicker from "@react-native-community/datetimepicker";
import { COLORS } from "@/theme/constants";

export type PickerMode = "date" | "time";
export type PickerProps = {
  mode: PickerMode;
  // What it opens on
  value: Date;
  // Nothing is picked yet
  empty: boolean;
  onPick: (date: Date) => void;
  onClose: () => void;
};

// The iPhone's own calendar and wheels. They sit in the form and change the value as they turn
export function Picker({ mode, value, empty, onPick }: PickerProps) {
  const opened = useRef({ value, empty, onPick });
  // It only reports changes, so what it opens on would look picked without being it
  useEffect(() => {
    const first = opened.current;
    if (first.empty) first.onPick(first.value);
  }, []);
  return (
    <DateTimePicker
      mode={mode}
      value={value}
      display={mode === "date" ? "inline" : "spinner"}
      themeVariant="dark"
      accentColor={COLORS.primary}
      onValueChange={(_, date) => onPick(date)}
    />
  );
}
