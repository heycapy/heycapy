import { PixelRatio, StyleSheet, View } from "react-native";
import Svg, { Rect } from "react-native-svg";
import { avatarFor, avatarRuns } from "@heycapy/core/people/avatar";
import { AVATAR_SIZE } from "@heycapy/core/people/constants";
import { useLookParts } from "@/looks/LookProvider";
import { AVATAR_COLORS } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { FACE_SIZE } from "./constants";

type FaceProps = { userId: number; avatar: string | null; size?: number };

// The picture a person drew, or the one made up for them. Every cell is a whole number of the
// screen's pixels, or thin lines show between them
export function Face({ userId, avatar, size: wanted = FACE_SIZE }: FaceProps) {
  const styles = useStyles();
  const { radius } = useLookParts();
  const size = PixelRatio.roundToNearestPixel(wanted / AVATAR_SIZE) * AVATAR_SIZE;
  return (
    <View
      style={[styles.face, { width: size, height: size, borderRadius: radius > 0 ? size / 2 : 0 }]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${AVATAR_SIZE} ${AVATAR_SIZE}`}>
        {avatarRuns(avatarFor(avatar, userId)).map(({ x, y, width, colour }) => (
          <Rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={width}
            height={1}
            fill={AVATAR_COLORS[colour]}
          />
        ))}
      </Svg>
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    face: { overflow: "hidden", backgroundColor: colors.muted },
  })
);
