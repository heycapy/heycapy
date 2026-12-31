import { StyleSheet, View } from "react-native";
import { LIST_BACKGROUNDS } from "@/buckets/constants";
import { saveListBackground, useListBackground } from "@/buckets/list-background";
import { PaperSheet } from "@/buckets/PaperSheet";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { PICTURE_EDGE, PictureChoice } from "./PictureChoice";

const CELL = 12;
const LINES = ["62%", "44%", "62%"] as const;

export function BackgroundPicker() {
  const styles = useStyles();
  const background = useListBackground();
  const { radius } = useLookParts();
  return (
    <View style={styles.section}>
      <Text>background</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="background" style={styles.choices}>
        {LIST_BACKGROUNDS.map((each) => (
          <PictureChoice
            key={each}
            label={each}
            picked={each === background}
            onPick={() => saveListBackground(each)}
            style={styles.choice}
          >
            <View style={[styles.picture, { borderRadius: radius }]}>
              {each !== "none" && <PaperSheet pattern={each} cell={CELL} left={CELL} />}
              {LINES.map((width, index) => (
                <View key={index} style={[styles.text, { width }]} />
              ))}
            </View>
          </PictureChoice>
        ))}
      </View>
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    section: { gap: SPACE.small, paddingTop: 12, paddingBottom: SPACE.medium },
    choices: { flexDirection: "row", marginHorizontal: -2 * PICTURE_EDGE },
    choice: { flex: 1 },
    // Text halfway between two lines, the way the list has it
    picture: {
      height: 6 * CELL,
      overflow: "hidden",
      justifyContent: "center",
      gap: 2 * CELL - 4,
      paddingLeft: CELL,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    text: { height: 4, backgroundColor: colors.foreground },
  })
);
