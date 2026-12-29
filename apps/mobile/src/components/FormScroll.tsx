import { ScrollView, type ScrollViewProps } from "react-native";

// Keeps what is typed in above the keyboard
export function FormScroll(props: ScrollViewProps) {
  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" {...props} />
  );
}
