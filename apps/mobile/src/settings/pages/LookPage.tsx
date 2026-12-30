import { ITEM_SIZES } from "@/buckets/constants";
import { saveItemSize, useItemSize } from "@/buckets/item-size";
import { LOOKS } from "@/looks/constants";
import { useLook } from "@/looks/LookProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { ChoiceRow } from "../ChoiceRow";
import { Rows } from "../Rows";
import { SwitchRow } from "../SwitchRow";
import { ThemePicker } from "../ThemePicker";

export function LookPage() {
  const { look, setLook } = useLook();
  const itemSize = useItemSize();
  const { theme, matchesPhone, setTheme, matchPhone } = useTheme();
  return (
    <>
      <Rows>
        <ChoiceRow label="style" value={look} options={LOOKS} onPick={setLook} />
        <ChoiceRow label="items" value={itemSize} options={ITEM_SIZES} onPick={saveItemSize} />
        <SwitchRow
          label="light or dark, like my phone"
          on={matchesPhone}
          onChange={(on) => (on ? matchPhone() : setTheme(theme))}
        />
      </Rows>
      <ThemePicker />
    </>
  );
}
