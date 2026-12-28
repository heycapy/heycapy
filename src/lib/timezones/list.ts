import { getAllCountries, getAllTimezones, getTimezone } from "countries-and-timezones";
import { UNSET_TIMEZONE } from "@heycapy/core/timezones";

// `also` is what else it can be found by: more countries on this clock, and cities that share it
export type ListedTimezone = { id: string; city: string; country: string; also: string[] };

const cityOf = (timezone: string) => (timezone.split("/").pop() ?? timezone).replaceAll("_", " ");

// Phones can still use an old name, as Asia/Calcutta
const currentName = (timezone: string) => getTimezone(timezone)?.aliasOf ?? timezone;

export function listTimezones(): ListedTimezone[] {
  const countries = getAllCountries();
  const zones = Object.values(getAllTimezones({ deprecated: true }));
  const sharing = Map.groupBy(
    zones.filter((zone) => zone.aliasOf),
    (zone) => zone.aliasOf
  );
  return zones
    .filter((zone) => !zone.aliasOf && !zone.deprecated && zone.countries.length > 0)
    .map(({ name, countries: ids }) => {
      const [country = "", ...others] = ids.map((id) => countries[id].name);
      const cities = (sharing.get(name) ?? []).map((zone) => cityOf(zone.name));
      return { id: name, city: cityOf(name), country, also: [...others, ...cities] };
    })
    .sort((a, b) => a.city.localeCompare(b.city));
}

export function chosenTimezone(timezone: string): { id: string; city: string } | null {
  if (timezone === UNSET_TIMEZONE) return null;
  const id = currentName(timezone);
  return { id, city: cityOf(id) };
}
