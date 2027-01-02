/**
 * What the page's components read a trip through.
 *
 * Run: npm run dev
 */

import { useEffect, useState, useSyncExternalStore } from "react";
import samplePlanUrl from "../../demo/portugal.plan.json?url";
import type { OpenTrip } from "./open.ts";
import { openSample } from "./sample.ts";

export const useTrip = (open: OpenTrip) => useSyncExternalStore(open.onChange, open.get);

async function fetchSample() {
  const response = await fetch(samplePlanUrl).catch(() => undefined);
  if (!response?.ok) return "unopened";
  return openSample(await response.json(), localStorage);
}

export function useSample(): OpenTrip | "opening" | "unopened" {
  const [sample, setSample] = useState<OpenTrip | "opening" | "unopened">("opening");
  useEffect(() => {
    fetchSample().then(setSample, (error) => {
      // -- the browser logs a failed fetch itself; a broken plan or a refusing storage is known only here
      console.error(error);
      setSample("unopened");
    });
  }, []);
  return sample;
}
