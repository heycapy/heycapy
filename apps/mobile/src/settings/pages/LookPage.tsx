import { LOOKS } from "@/looks/constants";
import { useLook } from "@/looks/LookProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { ChoiceRow } from "../ChoiceRow";
import { Rows } from "../Rows";
import { SwitchRow } from "../SwitchRow";
import { ThemePicker } from "../ThemePicker";

export function LookPage() {
  const { look, setLook } = useLook();
  const { theme, matchesPhone, setTheme, matchPhone } = useTheme();
  return (
    <>
      <Rows>
        <ChoiceRow label="look" value={look} options={LOOKS} onPick={setLook} />
        <SwitchRow
          label="match my phone"
          on={matchesPhone}
          onChange={(on) => (on ? matchPhone() : setTheme(theme))}
        />
      </Rows>
      <ThemePicker />
    </>
  );
}
