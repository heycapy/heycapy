import { ScrollView, type ScrollViewProps } from "react-native";
import { useKeyboardHeight } from "./use-keyboard-height";

export function FormScroll({ style, ...props }: ScrollViewProps) {
  const keyboard = useKeyboardHeight();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={[style, { marginBottom: keyboard }]}
      {...props}
    />
  );
}
