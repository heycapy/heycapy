import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

// Only an iPhone says so before the keyboard moves
const [SHOWS, HIDES] =
  Platform.OS === "ios"
    ? (["keyboardWillShow", "keyboardWillHide"] as const)
    : (["keyboardDidShow", "keyboardDidHide"] as const);

export function useKeyboardShown(first: boolean): boolean {
  const [shown, setShown] = useState(first);
  useEffect(() => {
    const listeners = [
      Keyboard.addListener(SHOWS, () => setShown(true)),
      Keyboard.addListener(HIDES, () => setShown(false)),
    ];
    return () => listeners.forEach((listener) => listener.remove());
  }, []);
  return shown;
}
