import { Text as NativeText, type TextProps as NativeTextProps } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, FONT_SIZE } from "@/theme/constants";

type TextProps = NativeTextProps & {
  size?: keyof typeof FONT_SIZE;
  color?: keyof typeof COLORS;
  strong?: boolean;
};

export function Text({
  size = "body",
  color = "foreground",
  strong = false,
  style,
  ...props
}: TextProps) {
  const { font } = useLookParts();
  return (
    <NativeText
      {...props}
      style={[
        strong ? font.strong : font.regular,
        { fontSize: FONT_SIZE[size], color: COLORS[color] },
        style,
      ]}
    />
  );
}
