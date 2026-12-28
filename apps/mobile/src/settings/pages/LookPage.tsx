import { LOOKS } from "@/looks/constants";
import { useLook } from "@/looks/LookProvider";
import { ChoiceRow } from "../ChoiceRow";
import { Rows } from "../Rows";
import { ThemePicker } from "../ThemePicker";

export function LookPage() {
  const { look, setLook } = useLook();
  return (
    <>
      <Rows>
        <ChoiceRow label="look" value={look} options={LOOKS} onPick={setLook} />
      </Rows>
      <ThemePicker />
    </>
  );
}
