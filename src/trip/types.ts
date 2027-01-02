/**
 * The shapes of a trip's files, as 'schema/' describes them, and of the trip the
 * page reads once the state is laid over the plan.
 *
 * Check: npm run check
 */

export interface City {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export interface Day {
  id: string;
  cityId: string;
  startCityId?: string;
}

export interface Activity {
  id: string;
  name: string;
  dayId: string | null;
  rank: number;
  standing: "must" | "accepted" | "suggested";
  cityId?: string;
  lat?: number;
  lon?: number;
  start?: string;
  minutes?: number;
  window?: { open: string; close: string };
  note?: string;
  links?: { url: string; label?: string }[];
  reason?: string;
  near?: string;
}

export interface Move {
  id: string;
  dayId: string;
  rank: number;
  from: string;
  to: string;
  minutes: number;
  mode: "train" | "bus" | "ferry" | "car" | "flight" | "walk";
  source: "lookup" | "typed" | "estimate";
  note?: string;
}

export interface Plan {
  format: 1;
  id: string;
  title: string;
  destination: string;
  version: number;
  generatedAt: string;
  startDate?: string;
  dayHours: { start: string; end: string };
  cities: City[];
  days: Day[];
  activities: Activity[];
  moves: Move[];
  assumptions?: string[];
}

export interface Trip extends Plan {
  overridden: Set<string>;
}
