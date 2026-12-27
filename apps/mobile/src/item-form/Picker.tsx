import DateTimePicker from "@react-native-community/datetimepicker";
import { COLORS } from "@/theme/constants";

export type PickerMode = "date" | "time";
type PickerProps = {
  mode: PickerMode;
  value: Date;
  onPick: (date: Date) => void;
  onClose: () => void;
};

// Sits in the form and changes the value as it turns
export function Picker({ mode, value, onPick }: PickerProps) {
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
