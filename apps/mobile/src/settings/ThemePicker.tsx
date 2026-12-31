import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Segments } from "@/components/Segments";
import { Text } from "@/components/Text";
import { SCHEMES, SPACE } from "@/theme/constants";
import { useTheme } from "@/theme/ThemeProvider";
import { THEMES } from "@/theme/themes";
import { PICTURE_EDGE, PictureChoice } from "./PictureChoice";
import { ThemePicture } from "./ThemePicture";

const SCHEME_OPTIONS = SCHEMES.map((scheme) => ({ value: scheme, label: scheme }));

export function ThemePicker() {
  const { theme, themeOf, matchesPhone, setTheme } = useTheme();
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
            <PictureChoice
              key={each.id}
              label={each.label}
              picked={picked}
              onPick={() => setTheme(each)}
              style={styles.choice}
            >
              <ThemePicture theme={each} />
            </PictureChoice>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: SPACE.small },
  // The edge around a picture is only seen on the picked one, so the pictures line up with the rows
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 12, marginHorizontal: -2 * PICTURE_EDGE },
  choice: { width: "50%" },
});
