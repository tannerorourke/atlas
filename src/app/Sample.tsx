/**
 * The sample trip, from its fetch to the page's frame.
 *
 * Run: npm run dev, then open '?demo'
 */

import { useSample } from "../trip/useTrip.ts";
import { Frame } from "./Frame.tsx";
import { notice } from "./frame.css.ts";

export function Sample() {
  const sample = useSample();
  if (sample === "opening") return null;
  if (sample === "unopened") {
    return (
      <main className={notice}>
        <p>This trip's files could not be opened.</p>
      </main>
    );
  }
  // -- a day in view belongs to one trip, so another trip starts a fresh frame
  return <Frame key={sample.get().id} open={sample} />;
}
