import { useState } from "react";
import { TICK_SOUNDS, type TickSound } from "@/buckets/constants";
import { playTickSound, savedTickSound, saveTickSound } from "@/buckets/tick-sound";
import { ChoiceRow } from "../ChoiceRow";
import { START_LIST_NAMES, type StartList } from "../constants";
import { MenuRow } from "../MenuRow";
import { namedChoices } from "../named-choices";
import { Rows } from "../Rows";
import { savedStartList, saveStartList } from "../start-list";

export function GeneralPage() {
  const [startList, setStartList] = useState(savedStartList);
  const [tickSound, setTickSound] = useState(savedTickSound);

  function pickList(next: StartList) {
    setStartList(next);
    saveStartList(next);
  }

  function pickSound(next: TickSound) {
    setTickSound(next);
    saveTickSound(next);
    playTickSound();
  }

  return (
    <Rows>
      <MenuRow
        label="when the app opens, show"
        value={START_LIST_NAMES[startList]}
        choices={namedChoices(START_LIST_NAMES, startList, pickList)}
      />
      <ChoiceRow
        label="sound when you tick"
        value={tickSound}
        options={TICK_SOUNDS}
        onPick={pickSound}
      />
    </Rows>
  );
}
