/**
 * A trip's days as the page names them: the stays they fall into, and their dates.
 *
 * Test: npm test
 */

import type { City, Plan } from "./types.ts";

// -- days in a row that sleep in one city; a city returned to later is a second stay
export interface Stay {
  city: City;
  firstDay: number;
  lastDay: number;
}

export function staysOf({ cities, days }: Plan): Stay[] {
  const stays: Stay[] = [];
  days.forEach(({ cityId }, index) => {
    const current = stays.at(-1);
    if (current?.city.id === cityId) current.lastDay = index;
    // -- the format gives every day a city of the plan
    else stays.push({ city: cities.find(({ id }) => id === cityId)!, firstDay: index, lastDay: index });
  });
  return stays;
}

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

// -- "Sat 8 May", or undefined while the trip has no dates
export function dateOf({ startDate }: Plan, dayIndex: number): string | undefined {
  if (!startDate) return undefined;
  const date = new Date(startDate);
  date.setUTCDate(date.getUTCDate() + dayIndex);
  return dayFormat.format(date).replace(",", "");
}
