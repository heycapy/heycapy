import type { PropsWithChildren } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { useLookParts } from "@/looks/LookProvider";
import { themedStyles } from "@/theme/themed-styles";
import { useTheme } from "@/theme/ThemeProvider";

type BarButtonProps = PropsWithChildren<{
  label: string;
  size: number;
  onPress?: () => void;
  // In the theme's own colour, for what matters most
  strong?: boolean;
  // What it opens is open
  open?: boolean;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
}>;

// The iPhone's own glass from iOS 26 on, a bordered button everywhere else
export function BarButton({
  label,
  size,
  onPress,
  strong = false,
  open,
  style,
  faceStyle,
  children,
}: BarButtonProps) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { barRadius, barButton } = useLookParts();
  const glass = barButton === "glass" && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  const face = [
    styles.face,
    { minWidth: size, minHeight: size, borderRadius: barRadius },
    faceStyle,
  ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      // Glass answers a touch itself, and doesn't show when it is see-through
      style={({ pressed }) => [style, pressed && !glass && styles.pressed]}
    >
      {glass ? (
        <GlassView
          isInteractive
          colorScheme={theme.scheme}
          tintColor={strong ? theme.colors.primary : undefined}
          style={face}
        >
          {children}
        </GlassView>
      ) : (
        <View style={[face, styles.bordered, strong && styles.strong]}>{children}</View>
      )}
    </Pressable>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    face: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
    bordered: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
    strong: { borderColor: colors.primary, backgroundColor: colors.primary },
    pressed: { opacity: 0.75 },
  })
);
