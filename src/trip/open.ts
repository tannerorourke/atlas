/**
 * An open trip: the plan with its state laid over it, rebuilt on every change.
 *
 * Test: npm test
 */

import { applyState } from "../model.js";
import type { createStore } from "../store.js";
import type { Plan, Trip } from "./types.ts";

type TripState = ReturnType<ReturnType<typeof createStore>["openState"]>;

export interface OpenTrip {
  get(): Trip;
  setAll(changes: Record<string, unknown>): void;
  onChange(listener: () => void): () => void;
}

export function openTrip(plan: Plan, state: TripState): OpenTrip {
  const read = (): Trip => applyState(plan, state.get());
  let trip = read();
  // -- listeners run in the order they were added, so later ones read the rebuilt trip
  state.onChange(() => {
    trip = read();
  });
  return { get: () => trip, setAll: state.setAll, onChange: state.onChange };
}
