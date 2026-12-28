import Svg, { Path } from "react-native-svg";
import { useLookParts } from "@/looks/LookProvider";
import type { ColorName } from "@/theme/themes";
import { useColors } from "@/theme/ThemeProvider";
import { ICON_SETS, type IconName } from "./icons";

const SIZE = 24;

type IconProps = { name: IconName; color?: ColorName; size?: number };

export function Icon({ name, color = "foreground", size = SIZE }: IconProps) {
  const colors = useColors();
  const { iconSet } = useLookParts();
  const { drawn, paths } = ICON_SETS[iconSet];
  const paint = colors[color];
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${SIZE} ${SIZE}`}>
      {drawn === "filled" ? (
        <Path d={paths[name]} fill={paint} />
      ) : (
        <Path
          d={paths[name]}
          fill="none"
          stroke={paint}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}
