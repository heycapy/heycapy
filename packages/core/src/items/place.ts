// The ids with one of them moved to right after another, or to the top for null. As they were when
// either is gone
export function placedAfter(ids: string[], id: string, after: string | null): string[] {
  if (id === after || !ids.includes(id)) return ids;
  const others = ids.filter((each) => each !== id);
  if (after !== null && !others.includes(after)) return ids;
  const at = after === null ? 0 : others.indexOf(after) + 1;
  return [...others.slice(0, at), id, ...others.slice(at)];
}
