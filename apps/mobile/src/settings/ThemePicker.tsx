import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Segments } from "@/components/Segments";
import { Text } from "@/components/Text";
import { SCHEMES, SPACE } from "@/theme/constants";
import { useTheme } from "@/theme/ThemeProvider";
import { THEMES, type Theme } from "@/theme/themes";
import { PICTURE_EDGE, PictureChoice } from "./PictureChoice";
import { ThemePicture } from "./ThemePicture";

const SCHEME_OPTIONS = SCHEMES.map((scheme) => ({ value: scheme, label: scheme }));

export function ThemePicker() {
  const { theme, themeOf, matchesPhone, setTheme, keepTheme } = useTheme();
  const [scheme, setScheme] = useState(theme.scheme);
  const current = themeOf(scheme);
  const inUse = scheme === theme.scheme;
  const when = matchesPhone
    ? `${inUse ? "in use now, your phone is" : "used when your phone is"} ${scheme}`
    : `${theme.label} stays, also when your phone changes`;

  function pick(next: Theme) {
    if (!matchesPhone || next.scheme === theme.scheme) {
      setTheme(next);
      return;
    }
    Alert.alert(
      `your phone is ${theme.scheme} now`,
      `${next.label} is a ${next.scheme} theme. use it now and the app stops changing with your phone, or keep it for when your phone is ${next.scheme}.`,
      [
        { text: "use it now", onPress: () => keepTheme(next) },
        { text: `keep it for ${next.scheme}`, onPress: () => setTheme(next) },
        { text: "cancel", style: "cancel" },
      ]
    );
  }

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
              onPick={() => pick(each)}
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
