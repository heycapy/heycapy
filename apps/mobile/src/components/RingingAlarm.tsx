import Svg, { G, Path } from "react-native-svg";
import { useLookParts } from "@/looks/LookProvider";
import type { ColorName } from "@/theme/themes";
import { useColors } from "@/theme/ThemeProvider";
import { RINGING_ALARM } from "./icons";

// The drawing without the empty edges of its grid
const LEFT = 2;
const WIDTH = 32;
const HEIGHT = 24;

type RingingAlarmProps = { color: ColorName; height: number };

export function RingingAlarm({ color, height }: RingingAlarmProps) {
  const colors = useColors();
  const { iconSet } = useLookParts();
  const { strokes, fills } = RINGING_ALARM[iconSet];
  const paint = colors[color];
  return (
    <Svg width={(height * WIDTH) / HEIGHT} height={height} viewBox={`${LEFT} 0 ${WIDTH} ${HEIGHT}`}>
      {strokes ? (
        <G stroke={paint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d={strokes} fill="none" />
          <Path d={fills} fill={paint} />
        </G>
      ) : (
        <Path d={fills} fill={paint} />
      )}
    </Svg>
  );
}
