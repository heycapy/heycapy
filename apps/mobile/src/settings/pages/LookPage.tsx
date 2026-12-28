import { LOOKS } from "@/looks/constants";
import { useLook } from "@/looks/LookProvider";
import { Rows } from "../Rows";
import { ChoiceRow } from "../ChoiceRow";

export function LookPage() {
  const { look, setLook } = useLook();
  return (
    <Rows>
      <ChoiceRow label="look" value={look} options={LOOKS} onPick={setLook} />
    </Rows>
  );
}
