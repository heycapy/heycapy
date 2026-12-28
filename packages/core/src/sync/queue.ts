import { PUSH_MAX_BYTES, PUSH_MAX_MUTATIONS } from "./constants";
import type { NewMutation, QueueEntry } from "./types";

export type EnqueuePlan = { put: QueueEntry[]; remove: number[]; add: NewMutation | null };

type Patch = Extract<NewMutation, { type: "item.patch" }>["patch"];
type Create = Extract<NewMutation, { type: "item.create" }>;

function foldIntoCreate(create: Create, patch: Patch): Create {
  const { description, ...rest } = patch;
  const folded: Create = { ...create, ...rest };
  if (description !== undefined) {
    if (description === null) delete folded.description;
    else folded.description = description;
  }
  return folded;
}

// Edits to one item before sending merge, and a create followed by a delete cancels out. Only
// entries never sent are touched: the server may already have applied a sent one, and a change
// folded into it would be skipped as a duplicate
export function planEnqueue(entries: QueueEntry[], mutation: NewMutation): EnqueuePlan {
  const unsent = entries.filter((e) => !e.sent && e.mutation.id === mutation.id);
  const last = unsent.at(-1);

  if (mutation.type === "item.create") return { put: [], remove: [], add: mutation };

  if (mutation.type === "item.patch") {
    if (last?.mutation.type === "item.create") {
      return {
        put: [{ ...last, mutation: foldIntoCreate(last.mutation, mutation.patch) }],
        remove: [],
        add: null,
      };
    }
    if (last?.mutation.type === "item.patch") {
      return {
        put: [
          {
            ...last,
            mutation: { ...last.mutation, patch: { ...last.mutation.patch, ...mutation.patch } },
          },
        ],
        remove: [],
        add: null,
      };
    }
    return { put: [], remove: [], add: mutation };
  }

  // Each one counts from where the others were by then, only the very last can be replaced
  if (mutation.type === "item.place") {
    const newest = entries.at(-1);
    return newest && newest === last && newest.mutation.type === "item.place"
      ? { put: [{ ...newest, mutation }], remove: [], add: null }
      : { put: [], remove: [], add: mutation };
  }

  if (mutation.type === "item.remind" || mutation.type === "item.move") {
    return last?.mutation.type === mutation.type
      ? { put: [{ ...last, mutation }], remove: [], add: null }
      : { put: [], remove: [], add: mutation };
  }

  const created = unsent.some((e) => e.mutation.type === "item.create");
  // Others may have been put after where it was moved to
  const pointless = created ? unsent : unsent.filter((e) => e.mutation.type !== "item.place");
  return {
    put: [],
    remove: pointless.map((e) => e.seq),
    add: created ? null : mutation,
  };
}

export function nextBatch(queue: QueueEntry[]): QueueEntry[] {
  const batch: QueueEntry[] = [];
  let bytes = 0;
  for (const entry of queue) {
    bytes += JSON.stringify(entry).length;
    if (batch.length > 0 && (batch.length >= PUSH_MAX_MUTATIONS || bytes > PUSH_MAX_BYTES / 2)) {
      break;
    }
    batch.push(entry);
  }
  return batch;
}
