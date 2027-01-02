/**
 * The sample trip, open to anyone with no account. Its changes stay in the browser,
 * under keys of their own, so they never mix with a real trip of the same id.
 *
 * Test: npm test
 */

import { createStore } from "../store.js";
import { openTrip, type OpenTrip } from "./open.ts";
import type { Plan } from "./types.ts";

const KEY_PREFIX = "atlas-demo.";

type KeyStorage = Pick<Storage, "getItem" | "setItem">;

const underPrefix = (storage: KeyStorage): KeyStorage => ({
  getItem: (key) => storage.getItem(KEY_PREFIX + key),
  setItem: (key, value) => storage.setItem(KEY_PREFIX + key, value),
});

export function openSample(plan: Plan, storage: KeyStorage): OpenTrip {
  const store = createStore({
    fetchWithToken: () => Promise.reject(new Error("The sample trip has no remote files")),
    storage: underPrefix(storage),
    device: "sample",
    now: Date.now,
  });
  return openTrip(plan, store.openState(plan.id));
}
