/**
 * The check: reads a trip and names what cannot work as planned, each with a fix.
 * Arithmetic over the trip alone, so the same trip always gets the same flags.
 *
 * Test: node --test
 */

import { clockMinutes, isMove, schedule, sequenceOf } from "./model.js";

const MINUTES_PER_DAY = 1440;

// -- a closing time at or before its opening time falls after midnight
function closingMinutes(open, close) {
  const minutes = clockMinutes(close);
  return minutes > clockMinutes(open) ? minutes : minutes + MINUTES_PER_DAY;
}

function clockText(minutes) {
  const pad = (number) => String(number).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
}

function durationText(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(" ");
}

function windowFlag({ item, start, end }, day, number) {
  const { open, close } = item.window;
  const early = start < clockMinutes(open);
  if (!early && end <= closingMinutes(open, close)) return [];
  const problem = early
    ? `start at ${clockText(start)} on day ${number}, before it opens at ${open}`
    : `end at ${clockText(end)} on day ${number}, after it closes at ${close}`;
  return [
    {
      key: `activity-outside-window:${item.id}`,
      kind: "activity-outside-window",
      dayId: day.id,
      itemId: item.id,
      message: `${item.name} would ${problem}.`,
      fix: `Visit ${item.name} ${early ? "later" : "earlier"} on day ${number}, or move it to another day.`,
    },
  ];
}

function checkHours(trip, day, number) {
  const timed = schedule(trip, day.id).filter(({ start }) => start !== null);
  const flags = timed.filter(({ item }) => item.window).flatMap((visit) => windowFlag(visit, day, number));

  const over = (timed.at(-1)?.end ?? 0) - closingMinutes(trip.dayHours.start, trip.dayHours.end);
  if (over > 0) {
    flags.push({
      key: `day-overfull:${day.id}`,
      kind: "day-overfull",
      dayId: day.id,
      itemId: null,
      message: `Day ${number} runs until ${clockText(timed.at(-1).end)}, ${durationText(over)} past ${trip.dayHours.end}.`,
      fix: `Move an activity to another day, or remove one, to free ${durationText(over)}.`,
    });
  }
  return flags;
}

function checkMoves(trip) {
  const cityName = (id) => trip.cities.find((city) => city.id === id).name;
  const pairOf = ({ from, to }) => `${from}:${to}`;
  const made = new Set();
  let here = trip.days[0].startCityId ?? trip.days[0].cityId;

  return trip.days.map((day, index) => {
    const flags = [];
    const missing = (to) =>
      flags.push({
        key: `move-missing:${day.id}:${here}:${to}`,
        kind: "move-missing",
        dayId: day.id,
        itemId: null,
        message: `Day ${index + 1} has no travel from ${cityName(here)} to ${cityName(to)}.`,
        fix: `Add the move from ${cityName(here)} to ${cityName(to)} on day ${index + 1}.`,
      });

    for (const move of sequenceOf(trip, day.id).filter(isMove)) {
      // -- a second A to B is a repeat only when the traveler is not back in A to make it
      if (move.from !== here && made.has(pairOf(move))) {
        flags.push({
          key: `move-repeated:${move.id}`,
          kind: "move-repeated",
          dayId: day.id,
          itemId: move.id,
          message: `Day ${index + 1} repeats the move from ${cityName(move.from)} to ${cityName(move.to)}.`,
          fix: `Remove the second move from ${cityName(move.from)} to ${cityName(move.to)}.`,
        });
        continue;
      }
      if (move.from !== here) missing(move.from);
      made.add(pairOf(move));
      here = move.to;
    }
    if (here !== day.cityId) missing(day.cityId);
    here = day.cityId;
    return flags;
  });
}

export function check(trip) {
  const moveFlags = checkMoves(trip);
  return trip.days
    .flatMap((day, index) => [...moveFlags[index], ...checkHours(trip, day, index + 1)])
    .map((flag) => ({ ...flag, overridden: trip.overridden.has(flag.key) }));
}
