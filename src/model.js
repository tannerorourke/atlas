/**
 * The trip model: merges what two devices changed, lays the result over the
 * generated plan, and turns a day into a timed sequence. Pure functions over the
 * two formats in 'schema/', shared by the page and the check.
 *
 * Test: node --test
 */

const EARTH_RADIUS_KM = 6371;
const WALK_LIMIT_KM = 1.5;
const WALK_KMH = 5;
const RIDE_KMH = 25;
const RIDE_OVERHEAD_MINUTES = 10;
const DAY_MS = 86_400_000;

const isLater = (a, b) => {
  const gap = Date.parse(a.at) - Date.parse(b.at);
  return gap > 0 || (gap === 0 && a.device > b.device);
};

export function mergeStates(a, b) {
  const entries = { ...a.entries };
  for (const [key, entry] of Object.entries(b.entries)) {
    if (!entries[key] || isLater(entry, entries[key])) entries[key] = entry;
  }
  return { ...a, entries };
}

export function setEntry(state, key, value, device, at) {
  return { ...state, entries: { ...state.entries, [key]: { value, at, device } } };
}

export function applyState(plan, state) {
  const changed = (key) => state.entries[key]?.value;
  const dayIds = new Set(plan.days.map((day) => day.id));
  const stops = plan.stops
    .filter(({ id }) => !changed(`stop:${id}`)?.removed && changed(`suggestion:${id}`)?.decision !== "rejected")
    .map((stop) => {
      // -- a rewritten plan may already hold the stop as 'must', which an old acceptance never lowers
      const accepted = stop.standing === "suggested" && changed(`suggestion:${stop.id}`)?.decision === "accepted";
      const placed = { ...stop, ...changed(`stop:${stop.id}`), standing: accepted ? "accepted" : stop.standing };
      // -- a stop moved to a day the plan no longer has sits in no day, where the user can place it again
      return dayIds.has(placed.dayId) ? placed : { ...placed, dayId: null };
    });
  const startDate = changed("trip:startDate")?.date ?? plan.startDate;
  const overridden = new Set(
    Object.entries(state.entries)
      .filter(([key, { value }]) => key.startsWith("flag:") && value.overridden)
      .map(([key]) => key.slice("flag:".length)),
  );
  return { ...plan, ...(startDate && { startDate }), stops, overridden };
}

export function sequenceOf(trip, dayId) {
  const stops = trip.stops.filter((stop) => stop.standing !== "suggested");
  return [...trip.moves, ...stops].filter((item) => item.dayId === dayId).sort((a, b) => a.rank - b.rank);
}

export const isMove = (item) => "mode" in item;

function distanceKm(a, b) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const halfChord =
    Math.sin(radians(b.lat - a.lat) / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(radians(b.lon - a.lon) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(halfChord));
}

export function hopMinutes(a, b) {
  const km = distanceKm(a, b);
  return Math.round(km < WALK_LIMIT_KM ? (km / WALK_KMH) * 60 : (km / RIDE_KMH) * 60 + RIDE_OVERHEAD_MINUTES);
}

export function clockMinutes(clock) {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * 60 + minutes;
}

export function schedule(trip, dayId) {
  let now = clockMinutes(trip.dayHours.start);
  let previous;
  return sequenceOf(trip, dayId).map((item) => {
    // -- a move's own minutes cover the travel on either side of it
    if (previous && !isMove(previous) && !isMove(item)) now += hopMinutes(previous, item);
    const start = item.window ? Math.max(now, clockMinutes(item.window.open)) : now;
    now = start + item.minutes;
    previous = item;
    return { item, start, end: now };
  });
}

// -- returns -1 for a date outside the trip, and for a trip with no dates
export function dayIndexForDate(trip, date) {
  const index = (Date.parse(date) - Date.parse(trip.startDate)) / DAY_MS;
  return trip.days[index] ? index : -1;
}
