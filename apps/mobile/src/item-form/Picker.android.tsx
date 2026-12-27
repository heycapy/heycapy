import { useEffect, useRef } from "react";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";

type PickerProps = { value: Date; onPick: (time: Date) => void; onClose: () => void };

// Android's clock is a dialog over the form: it opens once and answers once
export function Picker({ value, onPick, onClose }: PickerProps) {
  const latest = useRef({ value, onPick, onClose });
  useEffect(() => {
    latest.current = { value, onPick, onClose };
  });
  useEffect(() => {
    DateTimePickerAndroid.open({
      mode: "time",
      value: latest.current.value,
      onValueChange: (_, time) => {
        latest.current.onPick(time);
        latest.current.onClose();
      },
      onDismiss: () => latest.current.onClose(),
    });
    return () => void DateTimePickerAndroid.dismiss("time");
  }, []);
  return null;
}
