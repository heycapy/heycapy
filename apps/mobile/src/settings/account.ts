import { z } from "zod";
import { daysFromToday } from "@heycapy/core/items/relative-day";
import { request, type Result } from "@/server/request";

const Changes = z.object({ allowed: z.boolean(), note: z.string() });
const Device = z.object({
  id: z.number(),
  name: z.string(),
  lastUsedAt: z.coerce.date(),
  current: z.boolean(),
});
const Account = z.object({
  username: z.string().nullable(),
  changes: Changes,
  devices: z.array(Device),
});
const Renamed = Account.pick({ username: true, changes: true });

export type Account = z.infer<typeof Account>;
export type Device = z.infer<typeof Device>;

export function accountApi(server: string, token: string | undefined) {
  const url = `${server}/api/v1/account`;
  return {
    load: (): Promise<Result<Account>> => request({ url, method: "GET", token, answer: Account }),
    rename: (username: string): Promise<Result<z.infer<typeof Renamed>>> =>
      request({ url, method: "PATCH", token, body: { username }, answer: Renamed }),
    signOut: (id: number): Promise<Result<undefined>> =>
      request({ url: `${url}/devices/${id}`, method: "DELETE", token, answer: z.undefined() }),
  };
}

export function usedText({ current, lastUsedAt }: Device, now: Date): string {
  if (current) return "this phone";
  const days = -daysFromToday(lastUsedAt, now);
  if (days <= 0) return "used today";
  return days === 1 ? "used yesterday" : `used ${days} days ago`;
}
