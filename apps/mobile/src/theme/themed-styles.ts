import type { Colors } from "./themes";
import { useColors } from "./ThemeProvider";

// A stylesheet that needs colours, made once for each theme that is shown
export function themedStyles<Styles>(make: (colors: Colors) => Styles): () => Styles {
  const made = new Map<Colors, Styles>();
  return function useStyles() {
    const colors = useColors();
    const styles = made.get(colors) ?? make(colors);
    made.set(colors, styles);
    return styles;
  };
}
