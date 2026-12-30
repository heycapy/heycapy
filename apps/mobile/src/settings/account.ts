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
const ChosenTimezone = z.object({ id: z.string(), city: z.string() }).nullable();
const Account = z.object({
  username: z.string().nullable(),
  avatar: z.string().nullable(),
  timezone: ChosenTimezone,
  sharedBuckets: z.array(z.object({ id: z.number(), name: z.string() })),
  changes: Changes,
  devices: z.array(Device),
});
const Renamed = Account.pick({ username: true, changes: true });
const Drawn = Account.pick({ avatar: true });
const Moved = Account.pick({ timezone: true });
// Only a server with no email set up sends the code back
const CodeSent = z.object({ devCode: z.string().optional() });
const Timezone = z.object({
  id: z.string(),
  city: z.string(),
  country: z.string(),
  also: z.array(z.string()),
});
const AllData = z.record(z.string(), z.unknown());
const Timezones = z.object({ timezones: z.array(Timezone), here: z.string().nullable() });

export type Account = z.infer<typeof Account>;
export type Device = z.infer<typeof Device>;
export type Timezone = z.infer<typeof Timezone>;

export function accountApi(server: string, token: string | undefined) {
  const url = `${server}/api/v1/account`;
  return {
    load: (): Promise<Result<Account>> => request({ url, method: "GET", token, answer: Account }),
    rename: (username: string): Promise<Result<z.infer<typeof Renamed>>> =>
      request({ url, method: "PATCH", token, body: { username }, answer: Renamed }),
    draw: (avatar: string | null): Promise<Result<z.infer<typeof Drawn>>> =>
      request({ url, method: "PATCH", token, body: { avatar }, answer: Drawn }),
    timezones: (here: string): Promise<Result<z.infer<typeof Timezones>>> =>
      request({
        url: `${server}/api/v1/timezones?here=${encodeURIComponent(here)}`,
        method: "GET",
        token,
        answer: Timezones,
      }),
    moveTo: (timezone: string): Promise<Result<z.infer<typeof Moved>>> =>
      request({ url, method: "PATCH", token, body: { timezone }, answer: Moved }),
    download: (): Promise<Result<z.infer<typeof AllData>>> =>
      request({ url: `${url}/export`, method: "GET", token, answer: AllData }),
    sendDeletionCode: (): Promise<Result<{ devCode?: string }>> =>
      request({ url: `${url}/deletion`, method: "POST", token, body: {}, answer: CodeSent }),
    deleteForever: (code: string): Promise<Result<undefined>> =>
      request({
        url: `${url}/deletion`,
        method: "POST",
        token,
        body: { code },
        answer: z.undefined(),
      }),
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

// What matches a city, a country, or another city on the same clock. Without anything typed all of
// them, first the one the phone is on and the one in use
export function foundTimezones(
  timezones: Timezone[],
  query: string,
  first: (string | null | undefined)[]
): Timezone[] {
  const term = query.trim().toLowerCase();
  if (term === "") {
    const place = ({ id }: Timezone) => (first.includes(id) ? first.indexOf(id) : first.length);
    return [...timezones].sort((a, b) => place(a) - place(b));
  }
  const starts = ({ city }: Timezone) => city.toLowerCase().startsWith(term);
  return timezones
    .filter(({ city, country, also }) =>
      [city, country, ...also].some((name) => name.toLowerCase().includes(term))
    )
    .sort((a, b) => Number(starts(b)) - Number(starts(a)));
}

// The country, or what else was found: Brussels comes up for Amsterdam
export function placeLine({ city, country, also }: Timezone, query: string): string {
  const term = query.trim().toLowerCase();
  const has = (name: string) => name.toLowerCase().includes(term);
  if (term === "" || has(city) || has(country)) return country;
  const match = also.find(has);
  return match ? `also ${match}` : country;
}
