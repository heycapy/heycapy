import DateTimePicker from "@react-native-community/datetimepicker";

type PickerProps = { value: Date; onPick: (time: Date) => void; onClose: () => void };

// The iPhone's wheel sits in the form and changes the time as it turns
export function Picker({ value, onPick }: PickerProps) {
  return (
    <DateTimePicker
      mode="time"
      value={value}
      display="spinner"
      themeVariant="dark"
      onValueChange={(_, time) => onPick(time)}
    />
  );
}
