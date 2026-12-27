import type { BucketMember } from "@/lib/buckets/members";
import { UNSET_TIMEZONE } from "@heycapy/core/timezones";
import type { ItemId } from "@/types/ids";
import type { ListItem, ReminderBadge } from "@/lib/reminders/status";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { isClosedStatus } from "@heycapy/core/items/status";

// What can be known on the device: whether a reminder is coming. A failed delivery and a missing
// channel live on the server and are added when it can be reached
export function localBadges(list: ListItem[]): Record<ItemId, ReminderBadge> {
  const badges: Record<ItemId, ReminderBadge> = {};
  for (const item of list) {
    if (!item.deadline) continue;
    badges[item.id] = !isClosedStatus(item.status) && item.nextReminderAt ? "upcoming" : "history";
  }
  return badges;
}

const SERVER_ONLY: ReminderBadge[] = ["failed", "noChannel"];

// The server's word on delivery wins for an open item, whatever the device worked out. It was
// read earlier, so it never speaks for an item that has since been closed or lost its date
export function withServerBadges(
  list: ListItem[],
  local: Record<ItemId, ReminderBadge>,
  server: Record<ItemId, ReminderBadge>
): Record<ItemId, ReminderBadge> {
  const badges = { ...local };
  for (const item of list) {
    const said = server[item.id];
    if (said && SERVER_ONLY.includes(said) && item.deadline && !isClosedStatus(item.status)) {
      badges[item.id] = said;
    }
  }
  return badges;
}

// Who is in a bucket as far as the device knows. Whether someone can be reminded and the name of
// their place come from the server, and their clock is only used along with that name, so all
// three read as unknown until it can be asked
export function membersOf(records: StoredRecord[], bucketId: number, me: number): BucketMember[] {
  const members: BucketMember[] = [];
  for (const r of records) {
    if (r.entity !== "bucket_member" || r.data.bucketId !== bucketId) continue;
    members.push({
      userId: r.data.userId,
      username: r.data.username,
      avatar: r.data.avatar,
      role: r.data.role,
      joinedAt: new Date(0),
      isYou: r.data.userId === me,
      timezone: UNSET_TIMEZONE,
      place: null,
      remindable: true,
    });
  }
  return members.sort(
    (a, b) => Number(b.role === "owner") - Number(a.role === "owner") || a.userId - b.userId
  );
}
