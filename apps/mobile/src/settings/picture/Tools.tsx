import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { useLookParts } from "@/looks/LookProvider";
import { AVATAR_COLORS, CONTROL_HEIGHT } from "@/theme/constants";
import { useColors } from "@/theme/ThemeProvider";
import { COLOUR_NAMES, PICTURE_TOOLS, type PictureTool } from "./constants";
import type { Pen } from "./drawing";

const ICONS: Record<PictureTool, IconName> = { pencil: "edit", fill: "fill", eraser: "eraser" };
const COLOUR_SIZE = 28;
const RING = 3;

type ToolsProps = {
  pen: Pen;
  onPen: (pen: Pen) => void;
  // Left out when there is nothing to undo
  onUndo?: () => void;
};

export function Tools({ pen, onPen, onUndo }: ToolsProps) {
  const colors = useColors();
  const { pillRadius } = useLookParts();

  const button = (
    label: string,
    icon: IconName,
    onPress: (() => void) | undefined,
    picked?: boolean
  ) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: picked, disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tool,
        { borderRadius: pillRadius },
        picked && { backgroundColor: colors.primarySoft },
        pressed && styles.pressed,
        !onPress && styles.off,
      ]}
    >
      <Icon name={icon} color={picked ? "primarySoftForeground" : "mutedForeground"} />
    </Pressable>
  );

  return (
    <View>
      <View style={styles.tools}>
        {PICTURE_TOOLS.map((tool) =>
          button(tool, ICONS[tool], () => onPen({ ...pen, tool }), pen.tool === tool)
        )}
        {button("mirror", "mirror", () => onPen({ ...pen, mirror: !pen.mirror }), pen.mirror)}
        {button("undo", "undo", onUndo)}
      </View>
      <View style={styles.colours}>
        {AVATAR_COLORS.map((color, colour) => {
          const picked = pen.colour === colour && pen.tool !== "eraser";
          return (
            <Pressable
              key={color}
              accessibilityRole="button"
              accessibilityLabel={COLOUR_NAMES[colour]}
              accessibilityState={{ selected: picked }}
              onPress={() =>
                onPen({ ...pen, colour, tool: pen.tool === "eraser" ? "pencil" : pen.tool })
              }
              style={styles.colour}
            >
              <View
                style={[
                  styles.ring,
                  {
                    borderRadius: pillRadius > 0 ? COLOUR_SIZE : 0,
                    borderColor: picked ? colors.primary : "transparent",
                  },
                ]}
              >
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: color,
                      borderColor: colors.border,
                      borderRadius: pillRadius > 0 ? COLOUR_SIZE / 2 : 0,
                    },
                  ]}
                />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: "row", justifyContent: "center", gap: 4 },
  tool: {
    width: CONTROL_HEIGHT,
    height: CONTROL_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  colours: { flexDirection: "row", flexWrap: "wrap", marginTop: 8 },
  colour: {
    width: "12.5%",
    height: CONTROL_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: { padding: RING - 1, borderWidth: 2 },
  dot: { width: COLOUR_SIZE, height: COLOUR_SIZE, borderWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  off: { opacity: 0.35 },
});
