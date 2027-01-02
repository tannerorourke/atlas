/**
 * The view as the page's address holds it: '#day/3' is day 3, and '#stay/3' is the
 * stay that day 3 is in.
 *
 * Test: npm test
 */

import { pointAt, type SnapPoint } from "../map/snap.ts";
import type { View } from "./view.ts";

const START: View = { level: "trip", dayIndex: 0 };

export const addressOf = ({ level, dayIndex }: View) => `#${level}/${dayIndex + 1}`;

// -- an address can outlive the day it names, and then opens the trip
export function viewFrom(hash: string, points: SnapPoint[]): View {
  const [level, day] = hash.slice(1).split("/");
  const dayIndex = Number(day) - 1;
  // -- any text can stand where the level does, and one that is no level finds no snap point
  const view = { level, dayIndex } as View;
  return Number.isInteger(dayIndex) && pointAt(points, view) ? view : START;
}
