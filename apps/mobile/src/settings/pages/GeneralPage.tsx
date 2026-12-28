import { useState } from "react";
import { ChoiceRow } from "../ChoiceRow";
import { START_LISTS, type StartList } from "../constants";
import { Rows } from "../Rows";
import { savedStartList, saveStartList } from "../start-list";

export function GeneralPage() {
  const [startList, setStartList] = useState(savedStartList);

  function pick(next: StartList) {
    setStartList(next);
    saveStartList(next);
  }

  return (
    <Rows>
      <ChoiceRow label="open the app on" value={startList} options={START_LISTS} onPick={pick} />
    </Rows>
  );
}
