import { Text as NativeText, type TextProps as NativeTextProps } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { FONT_SIZE } from "@/theme/constants";
import type { ColorName } from "@/theme/themes";
import { useColors } from "@/theme/ThemeProvider";

type TextProps = NativeTextProps & {
  size?: keyof typeof FONT_SIZE;
  color?: ColorName;
  strong?: boolean;
};

export function Text({
  size = "body",
  color = "foreground",
  strong = false,
  style,
  ...props
}: TextProps) {
  const colors = useColors();
  const { font } = useLookParts();
  return (
    <NativeText
      {...props}
      style={[
        strong ? font.strong : font.regular,
        { fontSize: FONT_SIZE[size], color: colors[color] },
        style,
      ]}
    />
  );
}
