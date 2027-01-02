/**
 * A trip's snap points, the trip, its stays and its days: the marks each holds, the
 * view that fits them, and the one a view left nearby settles on.
 *
 * Test: npm test
 */

import type { View } from "../app/view.ts";
import { schedule, type hop } from "../model.js";
import { staysOf, type Stay } from "../trip/days.ts";
import type { Trip } from "../trip/types.ts";

export interface Place {
  lat: number;
  lon: number;
}

export interface ActivityMark extends Place {
  kind: "activity";
  id: string;
  name: string;
  dayIndex: number;
  // -- minutes from midnight
  start: number | null;
  // -- the travel here from the timed activity before it
  hop: ReturnType<typeof hop>;
}

// -- a city returned to later is one mark that names every stay
export interface CityMark extends Place {
  kind: "city";
  id: string;
  name: string;
  stays: Stay[];
}

export interface Bounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface SnapPoint {
  level: View["level"];
  firstDay: number;
  lastDay: number;
  marks: (ActivityMark | CityMark)[];
  // -- the places the line joins, in order
  route: Place[];
  bounds: Bounds;
}

export interface Camera extends Place {
  zoom: number;
}

export interface Size {
  width: number;
  height: number;
}

// -- the map, with the strips along its edges that something over it covers
export interface Pane extends Size {
  insets: { top: number; right: number; bottom: number; left: number };
}

const KM_PER_DEGREE = 111.32;
// -- the least a snap point spans: 1 km either way of a lone place, and less for places that are close or in line
const LONE_SPAN_KM = 2;
const LEAST_SPAN_KM = 0.5;
const SETTLE_ZOOM = 0.5;
// -- a slip of the hand; past either, the person meant to leave
const SLIP_PX = 60;
const SLIP_ZOOM = 0.15;
// -- two places a few steps apart would otherwise fill the map with one street
const CLOSEST_FIT = 16;
const TILE_PX = 512;

// -- the turn of a longitude nearest another, so places on both sides of the date line lie side by side
const turnNear = (lon: number, other: number) => lon - 360 * Math.round((lon - other) / 360);

function spanOf(values: number[], least: number) {
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const short = Math.max(0, least - (high - low)) / 2;
  return [low - short, high + short];
}

function boundsOf(places: Place[], city: Place): Bounds {
  const shown = places.length ? places : [city];
  const [{ lat, lon }] = shown;
  const least = (places.length > 1 ? LEAST_SPAN_KM : LONE_SPAN_KM) / KM_PER_DEGREE;
  const [south, north] = spanOf(shown.map((place) => place.lat), least);
  const [west, east] = spanOf(
    shown.map((place) => turnNear(place.lon, lon)),
    least / Math.cos((lat * Math.PI) / 180),
  );
  return { west, south, east, north };
}

const marksOn = (trip: Trip, dayIndex: number): ActivityMark[] =>
  schedule(trip, trip.days[dayIndex].id)
    .filter(({ item }) => item.lat !== undefined)
    .map(({ item: { id, name, lat, lon }, start, hop }) => {
      return { kind: "activity", id, name, lat, lon, dayIndex, start, hop };
    });

function cityMarks(stays: Stay[]): CityMark[] {
  const cities = new Map(stays.map(({ city }) => [city.id, city]));
  return [...cities.values()].map((city) => ({
    kind: "city",
    ...city,
    stays: stays.filter((stay) => stay.city.id === city.id),
  }));
}

export function snapPointsOf(trip: Trip): SnapPoint[] {
  const stays = staysOf(trip);
  const marksByDay = trip.days.map((_, dayIndex) => marksOn(trip, dayIndex));

  const ofDays = (level: View["level"], { city, firstDay, lastDay }: Stay): SnapPoint => {
    const marks = marksByDay.slice(firstDay, lastDay + 1).flat();
    return { level, firstDay, lastDay, marks, route: level === "day" ? marks : [], bounds: boundsOf(marks, city) };
  };
  const days = stays.flatMap((stay) =>
    marksByDay.slice(stay.firstDay, stay.lastDay + 1).map((_, offset) => {
      const dayIndex = stay.firstDay + offset;
      return ofDays("day", { ...stay, firstDay: dayIndex, lastDay: dayIndex });
    }),
  );
  // -- with one stay a lone city mark would say nothing, so the trip shows what the stay would
  if (stays.length === 1) return [ofDays("trip", stays[0]), ...days];

  const cities = cityMarks(stays);
  const whole: SnapPoint = {
    level: "trip",
    firstDay: 0,
    lastDay: trip.days.length - 1,
    marks: cities,
    route: stays.map(({ city }) => city),
    bounds: boundsOf(cities, cities[0]),
  };
  return [whole, ...stays.map((stay) => ofDays("stay", stay)), ...days];
}

export const pointAt = (points: SnapPoint[], { level, dayIndex }: View) =>
  points.find((point) => point.level === level && point.firstDay <= dayIndex && dayIndex <= point.lastDay);

// -- the day in view stays in view wherever the snap point holds it
export const viewOf = ({ level, firstDay, lastDay }: SnapPoint, dayIndex: number): View => ({
  level,
  dayIndex: firstDay <= dayIndex && dayIndex <= lastDay ? dayIndex : firstDay,
});

// -- Web Mercator, with the world 1 wide and 1 tall
const worldX = (lon: number) => (lon + 180) / 360;
const worldY = (lat: number) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI);
const latAt = (y: number) => (360 / Math.PI) * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - 90;
const worldPx = (zoom: number) => TILE_PX * 2 ** zoom;

export function screenAt({ lat, lon }: Place, camera: Camera, { width, height }: Size) {
  const across = worldX(lon) - worldX(camera.lon);
  return {
    // -- the nearer way around the world, for a trip on both sides of the date line
    x: width / 2 + (across - Math.round(across)) * worldPx(camera.zoom),
    y: height / 2 + (worldY(lat) - worldY(camera.lat)) * worldPx(camera.zoom),
  };
}

const moved = ({ lat, lon }: Place, { x, y }: { x: number; y: number }, zoom: number): Place => ({
  lat: latAt(worldY(lat) + y / worldPx(zoom)),
  lon: turnNear(lon + (360 * x) / worldPx(zoom), 0),
});

// -- from the middle of what is uncovered to the middle of the map
const offCentre = ({ insets }: Pane) => ({
  x: (insets.right - insets.left) / 2,
  y: (insets.bottom - insets.top) / 2,
});

export const clearWidth = ({ width, insets }: Pane) => width - insets.left - insets.right;

export function fit({ west, south, east, north }: Bounds, pane: Pane): Camera {
  const width = clearWidth(pane);
  const height = pane.height - pane.insets.top - pane.insets.bottom;
  // -- room at the edges for a mark's label, less of it on a small map
  const innerWidth = width - 2 * Math.min(96, width / 4);
  const innerHeight = height - 2 * Math.min(64, height / 5);
  const [top, bottom] = [worldY(north), worldY(south)];
  const scale = Math.min(innerWidth / (worldX(east) - worldX(west)), innerHeight / (bottom - top));
  const zoom = Math.min(Math.log2(scale / TILE_PX), CLOSEST_FIT);
  const middle = { lat: latAt((top + bottom) / 2), lon: (west + east) / 2 };
  return { ...moved(middle, offCentre(pane), zoom), zoom };
}

function holds({ west, south, east, north }: Bounds, { lat, lon }: Place) {
  const near = turnNear(lon, (west + east) / 2);
  return west <= near && near <= east && south <= lat && lat <= north;
}

const isSame = (a: Bounds, b: Bounds) =>
  a.west === b.west && a.south === b.south && a.east === b.east && a.north === b.north;

// -- Where a gesture that began at 'current' comes to rest: back there after a slip, else at the nearest other snap
// point. One with the same bounds as 'current' is no other place, and would undo every pan.
export function settle(points: SnapPoint[], camera: Camera, pane: Pane, current: SnapPoint): SnapPoint | undefined {
  const began = fit(current.bounds, pane);
  const { x, y } = screenAt(began, camera, pane);
  const slip = Math.hypot(x - pane.width / 2, y - pane.height / 2);
  if (slip <= SLIP_PX && Math.abs(camera.zoom - began.zoom) <= SLIP_ZOOM) return current;

  const { x: right, y: down } = offCentre(pane);
  const centre = moved(camera, { x: -right, y: -down }, camera.zoom);
  const zoomOff = ({ bounds }: SnapPoint) => Math.abs(camera.zoom - fit(bounds, pane).zoom);
  return points
    .filter(({ bounds }) => !isSame(bounds, current.bounds) && holds(bounds, centre))
    .filter((point) => zoomOff(point) <= SETTLE_ZOOM)
    .sort((a, b) => zoomOff(a) - zoomOff(b))
    .at(0);
}
