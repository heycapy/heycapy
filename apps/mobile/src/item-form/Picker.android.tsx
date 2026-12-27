import { useEffect, useRef } from "react";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import type { PickerProps } from "./Picker";

// Android's picker is a dialog over the form: it opens once and answers once
export function Picker({ mode, value, onPick, onClose }: PickerProps) {
  const latest = useRef({ value, onPick, onClose });
  useEffect(() => {
    latest.current = { value, onPick, onClose };
  });
  useEffect(() => {
    DateTimePickerAndroid.open({
      mode,
      value: latest.current.value,
      onValueChange: (_, date) => {
        latest.current.onPick(date);
        latest.current.onClose();
      },
      onDismiss: () => latest.current.onClose(),
    });
    return () => void DateTimePickerAndroid.dismiss(mode);
  }, [mode]);
  return null;
}
