import { TRASH_RETENTION_DAYS } from "@heycapy/core/buckets/old";

export type Removal = "archive" | "delete" | "leave";

type Words = { label: string; busy: string; button: string; ask: (name: string) => string };

export const REMOVALS: Record<Removal, Words> = {
  archive: {
    label: "archive",
    busy: "archiving",
    button: "Archive",
    ask: (name) => `Archive “${name}”?`,
  },
  delete: {
    label: "delete bucket",
    busy: "deleting",
    button: "Delete",
    ask: (name) => `Delete “${name}”?`,
  },
  leave: {
    label: "leave bucket",
    busy: "leaving",
    button: "Leave",
    ask: (name) => `Leave “${name}”?`,
  },
};

export function removalNote(how: Removal, shared: boolean): string {
  if (how === "leave") return "You need a new invite to come back.";
  const gone = shared ? "It disappears for everyone in it. " : "";
  const until = how === "delete" ? ` for ${TRASH_RETENTION_DAYS} days` : "";
  return `${gone}You can bring it back from old buckets${until}.`;
}

export function removalCall(how: Removal, bucketId: number) {
  const path = `buckets/${bucketId}`;
  switch (how) {
    case "archive":
      return { path: `${path}/archive`, method: "POST" } as const;
    case "delete":
      return { path, method: "DELETE" } as const;
    case "leave":
      return { path: `${path}/members/me`, method: "DELETE" } as const;
  }
}
