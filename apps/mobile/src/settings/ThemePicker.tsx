import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Segments } from "@/components/Segments";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { SCHEMES, SPACE } from "@/theme/constants";
import { useTheme } from "@/theme/ThemeProvider";
import { THEMES } from "@/theme/themes";
import { ThemePicture } from "./ThemePicture";

const SCHEME_OPTIONS = SCHEMES.map((scheme) => ({ value: scheme, label: scheme }));
const EDGE = 2;

export function ThemePicker() {
  const { theme, themeOf, matchesPhone, setTheme } = useTheme();
  const { radius } = useLookParts();
  const [scheme, setScheme] = useState(theme.scheme);
  const current = themeOf(scheme);
  const inUse = scheme === theme.scheme;
  const when = matchesPhone
    ? `${inUse ? "in use now, your phone is" : "used when your phone is"} ${scheme}`
    : `${theme.label} stays, also when your phone changes`;
  return (
    <View style={styles.section}>
      <Segments
        label="dark or light themes"
        options={SCHEME_OPTIONS}
        isSelected={(value) => value === scheme}
        onPress={setScheme}
      />
      <Text size="small" color="mutedForeground">
        {when}
      </Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={`${scheme} themes`}
        style={styles.grid}
      >
        {THEMES.filter((each) => each.scheme === scheme).map((each) => {
          const picked = each.id === current.id;
          return (
            <Pressable
              key={each.id}
              accessibilityRole="radio"
              accessibilityLabel={each.label}
              accessibilityState={{ checked: picked }}
              onPress={() => setTheme(each)}
              style={({ pressed }) => [styles.choice, pressed && styles.pressed]}
            >
              <View
                style={[
                  styles.edge,
                  { borderRadius: radius > 0 ? radius + 2 * EDGE : 0 },
                  picked && { borderColor: theme.colors.primary },
                ]}
              >
                <ThemePicture theme={each} />
              </View>
              <Text size="small" strong={picked} numberOfLines={1} style={styles.name}>
                {each.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: SPACE.small },
  // The edge around a picture is only seen on the picked one, so the pictures line up with the rows
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 12, marginHorizontal: -2 * EDGE },
  choice: { width: "50%", gap: 4 },
  edge: { padding: EDGE, borderWidth: EDGE, borderColor: "transparent" },
  name: { paddingHorizontal: 2 * EDGE },
  pressed: { opacity: 0.6 },
});
