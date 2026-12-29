import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// How much of the screen the keyboard covers, from its bottom edge
export function useKeyboardHeight(): number {
  const { bottom } = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const listeners =
      Platform.OS === "ios"
        ? [
            Keyboard.addListener("keyboardWillShow", (event) => {
              Keyboard.scheduleLayoutAnimation(event);
              setHeight(event.endCoordinates.height);
            }),
            Keyboard.addListener("keyboardWillHide", (event) => {
              Keyboard.scheduleLayoutAnimation(event);
              setHeight(0);
            }),
          ]
        : [
            Keyboard.addListener("keyboardDidShow", (event) =>
              setHeight(event.endCoordinates.height)
            ),
            Keyboard.addListener("keyboardDidHide", () => setHeight(0)),
          ];
    return () => listeners.forEach((listener) => listener.remove());
  }, []);
  // Android leaves its own buttons at the bottom out of the height
  return height > 0 && Platform.OS === "android" ? height + bottom : height;
}
