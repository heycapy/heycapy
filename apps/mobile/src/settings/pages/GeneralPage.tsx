import { useState } from "react";
import { TICK_SOUNDS, type TickSound } from "@/buckets/constants";
import { playTickSound, savedTickSound, saveTickSound } from "@/buckets/tick-sound";
import { ChoiceRow } from "../ChoiceRow";
import { START_LISTS, type StartList } from "../constants";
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
      <ChoiceRow
        label="open the app on"
        value={startList}
        options={START_LISTS}
        onPick={pickList}
      />
      <ChoiceRow label="tick sound" value={tickSound} options={TICK_SOUNDS} onPick={pickSound} />
    </Rows>
  );
}
