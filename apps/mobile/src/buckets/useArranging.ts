import { useRef, useState } from "react";
import { arranged, movedTo } from "./arrange";

// `save` gets the whole order and which one was moved, and is done once `ids` has it too
export function useArranging<Id>(
  ids: Id[],
  save: (order: Id[], moved: Id) => Promise<void>
): { order: Id[]; onMove: (id: Id, to: number) => void; onDrop: (id: Id) => void } {
  const [dragged, setDragged] = useState<Id[]>();
  // A drop can come before the last move was drawn
  const latest = useRef<Id[]>(undefined);
  const saving = useRef(Promise.resolve());

  function show(order: Id[] | undefined) {
    latest.current = order;
    setDragged(order);
  }

  return {
    order: arranged(ids, dragged),
    onMove: (id, to) => show(movedTo(arranged(ids, latest.current), id, to)),
    onDrop(id) {
      const dropped = latest.current;
      if (!dropped) return;
      // One at a time, so an older order can't arrive after a newer one
      saving.current = saving.current
        .then(() => save(dropped, id))
        .then(() => {
          if (latest.current === dropped) show(undefined);
        });
    },
  };
}
