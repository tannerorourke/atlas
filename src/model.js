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

export function createActivity(state, { id, name, dayId, rank }, device, at) {
  return Object.entries({ created: true, name, slot: { dayId, rank } }).reduce(
    (next, [field, value]) => setEntry(next, `activity:${id}:${field}`, value, device, at),
    state,
  );
}

function changesByActivity(state) {
  const changes = new Map();
  for (const [key, { value }] of Object.entries(state.entries)) {
    const [kind, id, field] = key.split(":");
    if (kind === "activity") changes.set(id, { ...changes.get(id), [field]: value });
  }
  return changes;
}

function standingAfter(standing, { must, decision }) {
  if (must) return "must";
  if (standing === "suggested") return decision === "accepted" ? "accepted" : standing;
  // -- a rewritten plan may hold an accepted suggestion as 'must'; its old acceptance never lowers it
  return must === undefined ? standing : "accepted";
}

function withChanges(activity, changes) {
  const { slot, place, must, decision, created, removed, ...fields } = changes;
  const laid = {
    ...activity,
    ...fields,
    ...(slot === null ? { dayId: null } : slot),
    ...(place === null ? { lat: null, lon: null } : place),
    standing: standingAfter(activity.standing, changes),
  };
  return Object.fromEntries(Object.entries(laid).filter(([, value]) => value !== null));
}

export function applyState(plan, state) {
  const changes = changesByActivity(state);
  const changesTo = ({ id }) => changes.get(id) ?? {};
  const dayIds = new Set(plan.days.map((day) => day.id));
  const planned = new Set(plan.activities.map(({ id }) => id));
  const created = [...changes]
    .filter(([id, change]) => change.created && !planned.has(id))
    .map(([id]) => ({ id, standing: "accepted" }));

  const activities = [...plan.activities, ...created]
    .filter((activity) => !changesTo(activity).removed && changesTo(activity).decision !== "rejected")
    .map((activity) => withChanges(activity, changesTo(activity)))
    // -- an activity on a day the plan no longer has sits in no day, where the user can place it again
    .map((activity) => ({ ...activity, dayId: dayIds.has(activity.dayId) ? activity.dayId : null }));

  const startDate = state.entries["trip:startDate"]?.value ?? plan.startDate;
  const overridden = new Set(
    Object.entries(state.entries)
      .filter(([key, { value }]) => key.startsWith("flag:") && value)
      .map(([key]) => key.slice("flag:".length)),
  );
  return { ...plan, ...(startDate && { startDate }), activities, overridden };
}

export function sequenceOf(trip, dayId) {
  const activities = trip.activities.filter(({ standing }) => standing !== "suggested");
  return [...trip.moves, ...activities].filter((item) => item.dayId === dayId).sort((a, b) => a.rank - b.rank);
}

export const isMove = (item) => "mode" in item;

function distanceKm(a, b) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const halfChord =
    Math.sin(radians(b.lat - a.lat) / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(radians(b.lon - a.lon) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(halfChord));
}

const hasPlace = (item) => item.lat !== undefined;

// -- a move has no place, so nothing is added beside it: its own minutes cover the travel on either side
export function hop(a, b) {
  if (!hasPlace(a) || !hasPlace(b)) return null;
  const km = distanceKm(a, b);
  return km < WALK_LIMIT_KM
    ? { mode: "walk", minutes: Math.round((km / WALK_KMH) * 60) }
    : { mode: "ride", minutes: Math.round((km / RIDE_KMH) * 60 + RIDE_OVERHEAD_MINUTES) };
}

export function clockMinutes(clock) {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * 60 + minutes;
}

// -- 'hop' is the travel from the last timed item, so an untimed one between two others shifts neither
export function schedule(trip, dayId) {
  let now = clockMinutes(trip.dayHours.start);
  let previous;
  return sequenceOf(trip, dayId).map((item) => {
    const travel = previous ? hop(previous, item) : null;
    if (!item.start && !item.minutes) return { item, start: null, end: null, hop: travel };
    const start = item.start ? clockMinutes(item.start) : now + (travel?.minutes ?? 0);
    now = start + (item.minutes ?? 0);
    previous = item;
    return { item, start, end: now, hop: travel };
  });
}

// -- returns -1 for a date outside the trip, and for a trip with no dates
export function dayIndexForDate(trip, date) {
  const index = (Date.parse(date) - Date.parse(trip.startDate)) / DAY_MS;
  return trip.days[index] ? index : -1;
}
