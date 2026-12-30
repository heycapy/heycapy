import { useState, type PropsWithChildren } from "react";
import { View } from "react-native";
import { Menu, type MenuChoice } from "./Menu";

type RowMenuProps = PropsWithChildren<{
  // What a screen reader says for the row
  spoken: string;
  choices: MenuChoice[];
}>;

// A menu opened from a row as wide as there is room for
export function RowMenu({ spoken, choices, children }: RowMenuProps) {
  // The phone's menu wraps what is in it, so the row has to be told how wide to be
  const [width, setWidth] = useState<number>();

  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <Menu choices={choices}>
        <View accessible accessibilityRole="button" accessibilityLabel={spoken} style={{ width }}>
          {children}
        </View>
      </Menu>
    </View>
  );
}
