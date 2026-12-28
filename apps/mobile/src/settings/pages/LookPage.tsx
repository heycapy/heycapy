import { Group } from "@/components/Group";
import { LOOKS } from "@/looks/constants";
import { useLook } from "@/looks/LookProvider";
import { ChoiceRow } from "../ChoiceRow";

export function LookPage() {
  const { look, setLook } = useLook();
  return (
    <Group>
      <ChoiceRow label="look" value={look} options={LOOKS} onPick={setLook} />
    </Group>
  );
}
