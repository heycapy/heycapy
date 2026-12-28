import type { PropsWithChildren } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { MenuView } from "@expo/ui/community/menu";
import { useTheme } from "@/theme/ThemeProvider";

export type MenuChoice = {
  label: string;
  picked: boolean;
  disabled?: boolean;
  onPick: () => void;
};

type MenuProps = PropsWithChildren<{ choices: MenuChoice[]; style?: StyleProp<ViewStyle> }>;

// The phone's own menu, opened by tapping what is in it. That can't be a Pressable, which would
// keep the tap to itself
export function Menu({ choices, style, children }: MenuProps) {
  const { theme } = useTheme();
  return (
    <MenuView
      colorScheme={theme.scheme}
      style={style}
      actions={choices.map(({ label, picked, disabled }, index) => ({
        id: String(index),
        title: label,
        state: picked ? "on" : "off",
        attributes: { disabled },
      }))}
      onPressAction={({ nativeEvent }) => choices[Number(nativeEvent.event)]?.onPick()}
    >
      {children}
    </MenuView>
  );
}
