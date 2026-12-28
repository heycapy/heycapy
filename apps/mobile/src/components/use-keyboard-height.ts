import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

// How much of an iPhone's screen the keyboard covers. Android moves a drawer above it by itself
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    const listeners = [
      Keyboard.addListener("keyboardWillShow", (event) => {
        Keyboard.scheduleLayoutAnimation(event);
        setHeight(event.endCoordinates.height);
      }),
      Keyboard.addListener("keyboardWillHide", (event) => {
        Keyboard.scheduleLayoutAnimation(event);
        setHeight(0);
      }),
    ];
    return () => listeners.forEach((listener) => listener.remove());
  }, []);
  return height;
}
